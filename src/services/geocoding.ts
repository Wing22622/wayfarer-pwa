import type { PlaceSearchResult } from '../types/trip';

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    name?: string;
    street?: string;
    housenumber?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
    district?: string;
  };
}

export async function searchPlaces(
  query: string,
  bias?: { lat: number; lng: number },
  signal?: AbortSignal
): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  try {
    const params = new URLSearchParams({
      q: trimmed,
      limit: '6',
    });
    if (bias) {
      params.set('lat', bias.lat.toFixed(4));
      params.set('lon', bias.lng.toFixed(4));
    }

    const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
      signal,
    });
    if (res.ok) {
      const data = (await res.json()) as { features?: PhotonFeature[] };
      const results = (data.features ?? [])
        .filter((f) => f.geometry?.coordinates && f.properties)
        .map((f, idx): PlaceSearchResult => {
          const [lng, lat] = f.geometry!.coordinates!;
          const p = f.properties!;
          const city = p.city || p.town || p.village || p.district || p.state || '';
          const country = p.country || '';
          const streetPart = [p.housenumber, p.street].filter(Boolean).join(' ');
          const name = p.name || streetPart || city || trimmed;
          const addressParts = [streetPart, city, p.state !== city ? p.state : '', country]
            .filter(Boolean);
          const address = addressParts.join(', ') || name;

          return {
            id: `photon_${p.osm_id ?? idx}_${lat.toFixed(4)}`,
            name,
            address,
            city,
            country,
            lat,
            lng,
          };
        });

      if (results.length > 0) return results;
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
  }

  // Fallback to Nominatim if Photon returns empty or fails
  try {
    const params = new URLSearchParams({
      q: trimmed,
      format: 'jsonv2',
      addressdetails: '1',
      limit: '5',
    });
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?${params.toString()}`,
      { signal }
    );
    if (!res.ok) return [];
    const items = (await res.json()) as Array<{
      place_id: number;
      display_name: string;
      name?: string;
      lat: string;
      lon: string;
      address?: {
        city?: string;
        town?: string;
        village?: string;
        state?: string;
        country?: string;
      };
    }>;

    return items.map((item) => {
      const city =
        item.address?.city ||
        item.address?.town ||
        item.address?.village ||
        item.address?.state ||
        '';
      const country = item.address?.country || '';
      const name = item.name || item.display_name.split(',')[0] || trimmed;
      return {
        id: `nom_${item.place_id}`,
        name,
        address: item.display_name,
        city,
        country,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
      };
    });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    return [];
  }
}
