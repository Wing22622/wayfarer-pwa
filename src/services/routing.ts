import { db } from '../db/database';
import type {
  CachedRoute,
  ComputedLeg,
  LegOverride,
  RoutePoint,
  TransportMode,
} from '../types/trip';
import { parseTimeToMinutes } from '../utils/format';

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function routeCacheKey(
  profile: 'foot' | 'car',
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): string {
  return `${profile}:${lat1.toFixed(4)},${lng1.toFixed(4)}:${lat2.toFixed(4)},${lng2.toFixed(4)}`;
}

const inflightRoutes = new Map<string, Promise<CachedRoute | null>>();

async function fetchOsrmRoute(
  profile: 'foot' | 'car',
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): Promise<CachedRoute | null> {
  const key = routeCacheKey(profile, from.lat, from.lng, to.lat, to.lng);
  const cached = await db.routeCache.get(key);
  if (cached) return cached;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }

  if (inflightRoutes.has(key)) {
    return inflightRoutes.get(key)!;
  }

  const osrmProfile = profile === 'foot' ? 'foot' : 'driving';
  const url = `https://router.project-osrm.org/route/v1/${osrmProfile}/${from.lng.toFixed(5)},${from.lat.toFixed(5)};${to.lng.toFixed(5)},${to.lat.toFixed(5)}?overview=simplified&geometries=geojson`;

  const task = (async (): Promise<CachedRoute | null> => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) return null;
      const data = (await res.json()) as {
        routes?: Array<{
          distance: number;
          duration: number;
          geometry?: { coordinates?: [number, number][] };
        }>;
      };
      const route = data.routes?.[0];
      if (!route || !route.geometry?.coordinates?.length) return null;

      const record: CachedRoute = {
        key,
        profile,
        distanceMeters: route.distance,
        durationSeconds: route.duration,
        geometry: route.geometry.coordinates,
        fetchedAt: Date.now(),
      };
      await db.routeCache.put(record);
      return record;
    } catch {
      return null;
    } finally {
      inflightRoutes.delete(key);
    }
  })();

  inflightRoutes.set(key, task);
  return task;
}

export function recommendMode(distanceMeters: number): {
  mode: TransportMode;
  reasonKey: 'walk' | 'urbanTransit' | 'intercityRail' | 'flight';
} {
  if (distanceMeters <= 1400) {
    return { mode: 'walk', reasonKey: 'walk' };
  }
  if (distanceMeters <= 25000) {
    return { mode: 'transit', reasonKey: 'urbanTransit' };
  }
  if (distanceMeters <= 350000) {
    return { mode: 'transit', reasonKey: 'intercityRail' };
  }
  return { mode: 'flight', reasonKey: 'flight' };
}

function estimateDurationMinutes(
  mode: TransportMode,
  distanceMeters: number,
  osrmRoute: CachedRoute | null
): number {
  if (mode === 'walk') {
    if (osrmRoute && osrmRoute.profile === 'foot') {
      return Math.max(1, Math.round(osrmRoute.durationSeconds / 60));
    }
    return Math.max(2, Math.round(((distanceMeters * 1.25) / 1000 / 4.5) * 60));
  }
  if (mode === 'drive') {
    if (osrmRoute && osrmRoute.profile === 'car') {
      return Math.max(2, Math.round(osrmRoute.durationSeconds / 60));
    }
    const avgKmh = distanceMeters < 15000 ? 28 : 65;
    return Math.max(4, Math.round(((distanceMeters * 1.25) / 1000 / avgKmh) * 60));
  }
  if (mode === 'transit') {
    if (distanceMeters > 40000) {
      return Math.round((distanceMeters / 1000 / 140) * 60 + 20);
    }
    return Math.max(8, Math.round(((distanceMeters * 1.2) / 1000 / 22) * 60 + 8));
  }
  return Math.round((distanceMeters / 1000 / 700) * 60 + 90);
}

export function computeConflictMinutes(
  from: RoutePoint,
  to: RoutePoint,
  travelMinutes: number
): number {
  if (from.kind !== 'stop' || to.kind !== 'stop') return 0;
  const fromStart = parseTimeToMinutes(from.startTime);
  const toStart = parseTimeToMinutes(to.startTime);
  if (fromStart === null || toStart === null) return 0;
  const fromEnd = fromStart + (from.durationMinutes ?? 60);
  const arrival = fromEnd + travelMinutes;
  return arrival > toStart ? Math.round(arrival - toStart) : 0;
}

export async function computeLeg(
  tripId: string,
  from: RoutePoint,
  to: RoutePoint,
  override?: LegOverride
): Promise<ComputedLeg> {
  const straightMeters = haversineMeters(from.lat, from.lng, to.lat, to.lng);
  const rec = recommendMode(straightMeters);
  const activeMode: TransportMode = override?.mode ?? rec.mode;

  let osrmRoute: CachedRoute | null = null;
  if (straightMeters > 30 && straightMeters < 200000 && activeMode !== 'flight') {
    const profile: 'foot' | 'car' = activeMode === 'walk' ? 'foot' : 'car';
    osrmRoute = await fetchOsrmRoute(profile, from, to);
  }

  const distanceMeters = osrmRoute?.distanceMeters ?? straightMeters;
  const durationMinutes =
    override?.customDurationMinutes ??
    estimateDurationMinutes(activeMode, distanceMeters, osrmRoute);

  const geometry: [number, number][] =
    osrmRoute?.geometry ?? [
      [from.lng, from.lat],
      [to.lng, to.lat],
    ];

  const conflictMinutes = computeConflictMinutes(from, to, durationMinutes);

  return {
    id: `${tripId}:${from.id}:${to.id}`,
    from,
    to,
    recommendedMode: rec.mode,
    activeMode,
    reasonKey: rec.reasonKey,
    distanceMeters,
    durationMinutes,
    geometry,
    isEstimated: !osrmRoute || activeMode === 'transit' || activeMode === 'flight',
    override,
    conflictMinutes,
  };
}

export function buildGoogleMapsUrl(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  mode: TransportMode
): string {
  const travelmode =
    mode === 'walk' ? 'walking' : mode === 'drive' ? 'driving' : 'transit';
  return `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}&travelmode=${travelmode}`;
}

export function buildAppleMapsUrl(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  mode: TransportMode
): string {
  const dirflg = mode === 'walk' ? 'w' : mode === 'drive' ? 'd' : 'r';
  return `https://maps.apple.com/?saddr=${from.lat},${from.lng}&daddr=${to.lat},${to.lng}&dirflg=${dirflg}`;
}
