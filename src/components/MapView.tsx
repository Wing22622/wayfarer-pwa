import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Heart, Layers, LocateFixed, Utensils } from 'lucide-react';
import type { Language, Translations } from '../i18n/translations';
import {
  buildGoogleMapsUrl,
  formatFullAddress,
} from '../services/restaurantLookup';
import type { ComputedLeg, SavedRestaurant, Stay, Stop } from '../types/trip';
import {
  formatDistance,
  formatDuration,
  getDayColor,
  getLegColor,
} from '../utils/format';

interface MapViewProps {
  days: string[];
  selectedDay: string;
  selectedDayNumber: number;
  dayCityMap: Map<string, string>;
  onSelectDay: (day: string) => void;
  showAllDays: boolean;
  onToggleShowAllDays: (all: boolean) => void;
  stops: Stop[];
  stays: Stay[];
  restaurants: SavedRestaurant[];
  legs: ComputedLeg[];
  selectedStopId: string | null;
  focusedRestaurantId: string | null;
  onSelectStop: (stopId: string, dayDate: string) => void;
  onAddRestaurantToDay: (restaurant: SavedRestaurant) => void;
  onToggleFavoriteRestaurant: (restaurant: SavedRestaurant) => void;
  onDeleteRestaurant: (id: string) => void;
  distUnit: 'km' | 'mi';
  lang: Language;
  t: Translations;
}

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

function getMidpointAndBearing(latLngs: [number, number][]): {
  point: [number, number];
  angleDeg: number;
} {
  if (latLngs.length < 2) {
    return { point: latLngs[0] ?? [0, 0], angleDeg: 0 };
  }

  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < latLngs.length - 1; i++) {
    const dLat = latLngs[i + 1][0] - latLngs[i][0];
    const dLng = latLngs[i + 1][1] - latLngs[i][1];
    const len = Math.hypot(dLat, dLng);
    segLens.push(len);
    totalLen += len;
  }

  const half = totalLen / 2;
  let acc = 0;
  for (let i = 0; i < segLens.length; i++) {
    const seg = segLens[i];
    if (acc + seg >= half && seg > 0) {
      const ratio = (half - acc) / seg;
      const a = latLngs[i];
      const b = latLngs[i + 1];
      const lat = a[0] + (b[0] - a[0]) * ratio;
      const lng = a[1] + (b[1] - a[1]) * ratio;
      const dx = (b[1] - a[1]) * Math.cos((lat * Math.PI) / 180);
      const dy = -(b[0] - a[0]);
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      return { point: [lat, lng], angleDeg };
    }
    acc += seg;
  }

  const last = latLngs[latLngs.length - 1];
  const prev = latLngs[latLngs.length - 2];
  const dx = (last[1] - prev[1]) * Math.cos((last[0] * Math.PI) / 180);
  const dy = -(last[0] - prev[0]);
  return {
    point: last,
    angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}

export const MapView = memo(function MapView({
  days,
  selectedDay,
  selectedDayNumber,
  dayCityMap,
  onSelectDay,
  showAllDays,
  onToggleShowAllDays,
  stops,
  stays,
  restaurants,
  legs,
  selectedStopId,
  focusedRestaurantId,
  onSelectStop,
  onAddRestaurantToDay,
  onToggleFavoriteRestaurant,
  onDeleteRestaurant,
  distUnit,
  lang,
  t,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routesGroupRef = useRef<L.LayerGroup | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const foodGroupRef = useRef<L.LayerGroup | null>(null);
  const restaurantMarkersMapRef = useRef<Map<string, L.Marker>>(new Map());
  const onSelectStopRef = useRef(onSelectStop);
  onSelectStopRef.current = onSelectStop;
  const onAddRestaurantToDayRef = useRef(onAddRestaurantToDay);
  onAddRestaurantToDayRef.current = onAddRestaurantToDay;
  const onToggleFavoriteRestaurantRef = useRef(onToggleFavoriteRestaurant);
  onToggleFavoriteRestaurantRef.current = onToggleFavoriteRestaurant;
  const onDeleteRestaurantRef = useRef(onDeleteRestaurant);
  onDeleteRestaurantRef.current = onDeleteRestaurant;
  const fitToVisibleRef = useRef<() => void>(() => {});

  const [showFoodPins, setShowFoodPins] = useState(true);
  const [onlyFavoriteFood, setOnlyFavoriteFood] = useState(false);
  const [activeLegId, setActiveLegId] = useState<string | null>(null);

  const isRestaurantFavorited = useCallback(
    (r: SavedRestaurant) =>
      Boolean(r.favorite) || (r.likedByUids?.length ?? 0) > 0,
    []
  );

  const favoriteRestaurantsCount = useMemo(
    () => restaurants.filter(isRestaurantFavorited).length,
    [restaurants, isRestaurantFavorited]
  );

  const visibleRestaurants = useMemo(
    () =>
      onlyFavoriteFood
        ? restaurants.filter(isRestaurantFavorited)
        : restaurants,
    [restaurants, onlyFavoriteFood, isRestaurantFavorited]
  );

  useEffect(() => {
    setActiveLegId(null);
  }, [selectedDay, showAllDays]);

  const dayIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    days.forEach((d, i) => map.set(d, i));
    return map;
  }, [days]);

  const visibleStops = useMemo(() => {
    if (showAllDays) return stops;
    return stops.filter((s) => s.dayDate === selectedDay);
  }, [stops, selectedDay, showAllDays]);

  const visibleStays = useMemo(() => {
    if (showAllDays) return stays;
    return stays.filter(
      (st) => st.checkInDate <= selectedDay && st.checkOutDate >= selectedDay
    );
  }, [stays, selectedDay, showAllDays]);

  const visibleLegs = useMemo(() => {
    if (showAllDays) return legs;
    return legs.filter((l) => l.from.dayDate === selectedDay);
  }, [legs, selectedDay, showAllDays]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [35.68, 139.75],
      zoom: 11,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer(OSM_TILE_URL, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const routesGroup = L.layerGroup().addTo(map);
    const markersGroup = L.layerGroup().addTo(map);
    const foodGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    routesGroupRef.current = routesGroup;
    markersGroupRef.current = markersGroup;
    foodGroupRef.current = foodGroup;

    const wasZeroRef = { current: true };
    const resizeObserver = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width === 0 || rect.height === 0) {
        wasZeroRef.current = true;
        return;
      }
      map.invalidateSize();
      if (wasZeroRef.current) {
        wasZeroRef.current = false;
        setTimeout(() => fitToVisibleRef.current(), 60);
      }
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      routesGroupRef.current = null;
      markersGroupRef.current = null;
      foodGroupRef.current = null;
    };
  }, []);

  // Draw solid GPS-style route polylines with numbered directional midpoint badges
  useEffect(() => {
    const group = routesGroupRef.current;
    if (!group) return;
    group.clearLayers();

    const perDayLegIdx = new Map<string, number>();

    visibleLegs.forEach((leg) => {
      const legIdx = perDayLegIdx.get(leg.from.dayDate) ?? 0;
      perDayLegIdx.set(leg.from.dayDate, legIdx + 1);
      if (activeLegId && leg.id !== activeLegId) return;
      const legNum = legIdx + 1;
      const color = getLegColor(legIdx);
      const latLngs: [number, number][] = leg.geometry.map(([lng, lat]) => [lat, lng]);

      L.polyline(latLngs, {
        color: '#ffffff',
        weight: 8,
        opacity: 0.92,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(group);

      L.polyline(latLngs, {
        color,
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      })
        .bindTooltip(
          `#${legNum}: ${leg.from.title} → ${leg.to.title} (${formatDuration(leg.durationMinutes, lang)})`,
          { sticky: true }
        )
        .addTo(group);

      const { point, angleDeg } = getMidpointAndBearing(latLngs);
      const badgeIcon = L.divIcon({
        className: 'wayfarer-div-icon',
        iconSize: [42, 24],
        iconAnchor: [21, 12],
        html: `<div style="background-color:${color};border:2px solid #ffffff" class="flex h-6 items-center justify-center gap-0.5 rounded-full px-1.5 text-[11px] font-extrabold text-white shadow-md">
          <span>${legNum}</span>
          <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="currentColor" style="transform:rotate(${Math.round(angleDeg)}deg)"><path d="M5 12h11M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>`,
      });

      L.marker(point, { icon: badgeIcon, interactive: true, zIndexOffset: 250 })
        .bindTooltip(
          `#${legNum}: ${leg.from.title} → ${leg.to.title} · ${formatDuration(leg.durationMinutes, lang)}`,
          { direction: 'top', offset: [0, -10] }
        )
        .addTo(group);
    });
  }, [visibleLegs, activeLegId, lang]);

  // Draw stays + numbered stop markers
  useEffect(() => {
    const group = markersGroupRef.current;
    if (!group) return;
    group.clearLayers();

    visibleStays.forEach((stay) => {
      const icon = L.divIcon({
        className: 'wayfarer-div-icon',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        html: `<div class="flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-white bg-emerald-600 text-white shadow-md" title="${escapeHtml(t.stayPopupLabel)}: ${escapeHtml(stay.name)}">
          <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>
        </div>`,
      });

      const fullAddress = formatFullAddress(
        stay.address,
        stay.city,
        stay.country
      );
      const gmapsUrl = buildGoogleMapsUrl(
        stay.name,
        fullAddress,
        stay.lat,
        stay.lng
      );

      L.marker([stay.lat, stay.lng], { icon, zIndexOffset: 300 })
        .bindPopup(
          `<div style="min-width:210px;max-width:265px;font-size:12px;line-height:1.45">
            <div style="display:inline-block;padding:2px 8px;border-radius:999px;background:rgba(16,185,129,0.14);color:#047857;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:4px">${escapeHtml(t.stayPopupLabel)}</div>
            <div style="font-weight:700;font-size:13px">${escapeHtml(stay.name)}</div>
            <div style="opacity:0.75;font-size:11px;margin-top:2px">📅 ${escapeHtml(stay.checkInDate)} → ${escapeHtml(stay.checkOutDate)}</div>
            ${
              fullAddress
                ? `<div style="font-size:11px;margin-top:4px;opacity:0.78;word-break:break-word;white-space:normal">📍 ${escapeHtml(fullAddress)}</div>`
                : ''
            }
            ${
              stay.notes
                ? `<div style="font-size:11px;margin-top:5px;padding:5px 8px;border-radius:8px;background:rgba(16,185,129,0.1)">${escapeHtml(stay.notes)}</div>`
                : ''
            }
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
              <a href="${gmapsUrl}" target="_blank" rel="noreferrer" style="display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:10px;background:#0ea5e9;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none">
                ${escapeHtml(t.openInGoogleMaps)} ↗
              </a>
            </div>
          </div>`,
          { maxWidth: 280 }
        )
        .addTo(group);
    });

    const perDayCounter = new Map<string, number>();
    const sorted = [...visibleStops].sort((a, b) => {
      if (a.dayDate !== b.dayDate) return a.dayDate.localeCompare(b.dayDate);
      return a.order - b.order;
    });

    sorted.forEach((stop) => {
      const num = (perDayCounter.get(stop.dayDate) ?? 0) + 1;
      perDayCounter.set(stop.dayDate, num);
      const color = getDayColor(dayIndexMap.get(stop.dayDate) ?? 0);
      const isSelected = stop.id === selectedStopId;
      const size = isSelected ? 38 : 30;

      const icon = L.divIcon({
        className: 'wayfarer-div-icon',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        html: `<div style="background-color:${color};width:${size}px;height:${size}px" class="flex items-center justify-center rounded-full border-[2.5px] border-white font-bold text-white shadow-md ${
          isSelected ? 'text-sm ring-4 ring-sky-300/90' : 'text-xs'
        }">${num}</div>`,
      });

      const fullAddress = formatFullAddress(
        stop.address,
        stop.city,
        stop.country
      );
      const gmapsUrl = buildGoogleMapsUrl(
        stop.title,
        fullAddress,
        stop.lat,
        stop.lng
      );
      const catLabel = t.categories[stop.category] ?? t.categories.other;

      const marker = L.marker([stop.lat, stop.lng], {
        icon,
        zIndexOffset: isSelected ? 500 : 150,
      })
        .bindPopup(
          `<div style="min-width:210px;max-width:265px;font-size:12px;line-height:1.45">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin-bottom:4px">
              <span style="display:inline-block;padding:2px 8px;border-radius:999px;background:rgba(14,165,233,0.14);color:#0369a1;font-size:10px;font-weight:700">${escapeHtml(catLabel)}</span>
              ${
                stop.startTime
                  ? `<span style="opacity:0.75;font-size:11px;font-weight:600">🕒 ${escapeHtml(stop.startTime)}${
                      stop.durationMinutes
                        ? ` (${escapeHtml(formatDuration(stop.durationMinutes, lang))})`
                        : ''
                    }</span>`
                  : ''
              }
            </div>
            <div style="font-weight:700;font-size:13px">${num}. ${escapeHtml(stop.title)}</div>
            ${
              fullAddress
                ? `<div style="font-size:11px;margin-top:4px;opacity:0.78;word-break:break-word;white-space:normal">📍 ${escapeHtml(fullAddress)}</div>`
                : ''
            }
            ${
              stop.notes
                ? `<div style="font-size:11px;margin-top:5px;padding:5px 8px;border-radius:8px;background:rgba(14,165,233,0.1)">${escapeHtml(stop.notes)}</div>`
                : ''
            }
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
              <a href="${gmapsUrl}" target="_blank" rel="noreferrer" style="display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:10px;background:#0ea5e9;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none">
                ${escapeHtml(t.openInGoogleMaps)} ↗
              </a>
            </div>
          </div>`,
          { maxWidth: 280 }
        )
        .on('click', () => {
          onSelectStopRef.current(stop.id, stop.dayDate);
        })
        .addTo(group);

      const mapSize = mapRef.current?.getSize();
      if (isSelected && mapSize && mapSize.x > 0 && mapSize.y > 0) {
        try {
          marker.openPopup();
        } catch {
          // ignore if map is hidden
        }
      }
    });
  }, [visibleStops, visibleStays, selectedStopId, dayIndexMap, lang, t]);

  // Draw Want-to-Try Restaurant Emoji Pins + Speech Bubble Popups
  useEffect(() => {
    const group = foodGroupRef.current;
    if (!group) return;
    group.clearLayers();
    restaurantMarkersMapRef.current.clear();

    if (!showFoodPins) return;

    visibleRestaurants.forEach((r) => {
      const borderColor = r.tried ? '#10b981' : '#f43f5e';
      const icon = L.divIcon({
        className: 'wayfarer-div-icon',
        iconSize: [40, 46],
        iconAnchor: [20, 44],
        popupAnchor: [0, -40],
        html: `<div class="relative flex flex-col items-center">
          <div style="border-color:${borderColor}" class="flex h-10 w-10 items-center justify-center rounded-full border-[3px] bg-white text-xl shadow-lg">
            <span>${escapeHtml(r.emoji)}</span>
          </div>
          ${r.favorite ? '<span class="absolute -left-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-rose-500 text-[9px] font-extrabold text-white">♥</span>' : ''}
          ${r.tried ? '<span class="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-emerald-500 text-[9px] font-extrabold text-white">✓</span>' : ''}
          <div style="border-top-color:${borderColor}" class="-mt-0.5 h-0 w-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent"></div>
        </div>`,
      });

      // Build interactive DOM content for the speech-bubble popup
      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '215px';
      popupEl.style.maxWidth = '265px';
      popupEl.style.fontSize = '12px';
      popupEl.style.lineHeight = '1.45';

      const fullAddress = formatFullAddress(r.address, r.city, r.country);
      const gmapsUrl = buildGoogleMapsUrl(r.name, fullAddress, r.lat, r.lng);

      popupEl.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px">
          <div style="display:flex;align-items:center;gap:6px;min-width:0">
            <span style="font-size:18px;line-height:1">${escapeHtml(r.emoji)}</span>
            <div style="font-weight:700;font-size:13px">${escapeHtml(r.name)}</div>
          </div>
          <button type="button" data-fav-food="1" title="${escapeHtml(r.favorite ? t.unfavorite : t.favorite)}" style="flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:999px;border:1.5px solid ${r.favorite ? '#f43f5e' : '#cbd5e1'};background:${r.favorite ? '#f43f5e' : '#ffffff'};color:${r.favorite ? '#ffffff' : '#94a3b8'};font-size:12px;cursor:pointer">
            ♥
          </button>
        </div>
        ${
          r.cuisine
            ? `<div style="display:inline-block;padding:2px 8px;border-radius:999px;background:rgba(244,63,94,0.12);color:#e11d48;font-size:10px;font-weight:700;margin-bottom:5px">${escapeHtml(r.cuisine)}</div>`
            : ''
        }
        ${
          r.openingHours
            ? `<div style="font-size:11px;margin-bottom:3px;opacity:0.85">🕒 ${escapeHtml(r.openingHours)}</div>`
            : ''
        }
        ${
          fullAddress
            ? `<div style="font-size:11px;margin-bottom:4px;opacity:0.78;word-break:break-word;white-space:normal">📍 ${escapeHtml(fullAddress)}</div>`
            : ''
        }
        ${
          r.phone
            ? `<div style="font-size:11px;margin-bottom:4px;opacity:0.8">📞 ${escapeHtml(r.phone)}</div>`
            : ''
        }
        ${
          r.note
            ? `<div style="font-size:11px;margin:5px 0;padding:5px 8px;border-radius:8px;background:rgba(14,165,233,0.1)">${escapeHtml(r.note)}</div>`
            : ''
        }
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
          <a href="${gmapsUrl}" target="_blank" rel="noreferrer" style="display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:10px;background:#0ea5e9;color:#ffffff;font-size:11px;font-weight:700;text-decoration:none">
            ${escapeHtml(t.openInGoogleMaps)} ↗
          </a>
          <button type="button" data-add-day="1" style="display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:10px;background:#6366f1;color:#ffffff;font-size:11px;font-weight:700;border:none;cursor:pointer">
            ${escapeHtml(t.addToDaySchedule(selectedDayNumber))}
          </button>
          <button type="button" data-delete-food="1" style="display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:10px;background:#f43f5e;color:#ffffff;font-size:11px;font-weight:700;border:none;cursor:pointer">
            🗑 ${escapeHtml(t.swipeToDelete)}
          </button>
        </div>
      `;

      const favBtn = popupEl.querySelector('[data-fav-food="1"]');
      if (favBtn) {
        favBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          onToggleFavoriteRestaurantRef.current(r);
        });
      }

      const addBtn = popupEl.querySelector('[data-add-day="1"]');
      if (addBtn) {
        addBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          onAddRestaurantToDayRef.current(r);
        });
      }

      const deleteBtn = popupEl.querySelector('[data-delete-food="1"]');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          onDeleteRestaurantRef.current(r.id);
        });
      }

      const marker = L.marker([r.lat, r.lng], { icon, zIndexOffset: 220 })
        .bindPopup(popupEl, { maxWidth: 280 })
        .addTo(group);

      restaurantMarkersMapRef.current.set(r.id, marker);
    });
  }, [visibleRestaurants, showFoodPins, selectedDayNumber, t]);

  // Fit bounds to visible markers
  const fitToVisible = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const size = map.getSize();
    if (size.x === 0 || size.y === 0) return;

    const points: [number, number][] = [
      ...visibleStops.map((s): [number, number] => [s.lat, s.lng]),
      ...visibleStays.map((st): [number, number] => [st.lat, st.lng]),
      ...(visibleStops.length === 0 && showFoodPins
        ? restaurants.map((r): [number, number] => [r.lat, r.lng])
        : []),
    ];
    if (points.length === 0) return;
    try {
      if (points.length === 1) {
        map.flyTo(points[0], 14, { duration: 0.5 });
        return;
      }
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [56, 56], maxZoom: 14 });
    } catch {
      // ignore transient bounds errors
    }
  }, [visibleStops, visibleStays, restaurants, showFoodPins]);

  fitToVisibleRef.current = fitToVisible;

  useEffect(() => {
    fitToVisible();
  }, [selectedDay, showAllDays, fitToVisible]);

  // Fly to selected stop
  useEffect(() => {
    const map = mapRef.current;
    if (!selectedStopId || !map) return;
    const size = map.getSize();
    if (size.x === 0 || size.y === 0) return;

    const stop = stops.find((s) => s.id === selectedStopId);
    if (stop) {
      try {
        map.flyTo(
          [stop.lat, stop.lng],
          Math.max(map.getZoom(), 14),
          { duration: 0.45 }
        );
      } catch {
        // ignore
      }
    }
  }, [selectedStopId, stops]);

  // Fly to focused restaurant & open its speech bubble
  useEffect(() => {
    const map = mapRef.current;
    if (!focusedRestaurantId || !map) return;
    setShowFoodPins(true);
    const r = restaurants.find((item) => item.id === focusedRestaurantId);
    if (!r) return;

    const tryFocus = () => {
      const size = map.getSize();
      if (size.x === 0 || size.y === 0) return;
      try {
        map.flyTo([r.lat, r.lng], Math.max(map.getZoom(), 15), { duration: 0.45 });
        const marker = restaurantMarkersMapRef.current.get(r.id);
        if (marker) marker.openPopup();
      } catch {
        // ignore
      }
    };
    const timer = setTimeout(tryFocus, 120);
    return () => clearTimeout(timer);
  }, [focusedRestaurantId, restaurants]);

  const totalDist = visibleLegs.reduce((acc, l) => acc + l.distanceMeters, 0);
  const totalMins = visibleLegs.reduce((acc, l) => acc + l.durationMinutes, 0);

  const dayLegendLegs = useMemo(
    () => (showAllDays ? [] : visibleLegs),
    [showAllDays, visibleLegs]
  );

  const focusLeg = (leg: ComputedLeg) => {
    const map = mapRef.current;
    if (!map) return;
    const latLngs: [number, number][] = leg.geometry.map(([lng, lat]) => [lat, lng]);
    if (latLngs.length >= 2) {
      map.fitBounds(L.latLngBounds(latLngs), { padding: [70, 70], maxZoom: 15 });
    }
  };

  return (
    <div className="isolate relative h-full w-full overflow-hidden bg-sky-100 dark:bg-slate-900">
      <div ref={containerRef} className="z-0 h-full w-full" />

      {/* Top floating controls + mobile day switcher */}
      <div className="pointer-events-none absolute left-3 right-3 top-3 z-[400] flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            <div className="pop-card inline-flex items-center rounded-2xl border-2 border-slate-200 bg-white/95 p-1 text-xs dark:border-slate-700 dark:bg-slate-900/95">
              <button
                type="button"
                onClick={() => onToggleShowAllDays(false)}
                className={`rounded-xl px-3 py-1 font-semibold transition ${
                  !showAllDays
                    ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {t.selectedDay}
              </button>
              <button
                type="button"
                onClick={() => onToggleShowAllDays(true)}
                className={`inline-flex items-center gap-1 rounded-xl px-3 py-1 font-semibold transition ${
                  showAllDays
                    ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                {t.allDays}
              </button>
            </div>

            {/* Toggle Food Emoji Pins on Map + Favorites filter */}
            {restaurants.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setShowFoodPins((v) => !v)}
                  className={`pop-card inline-flex items-center gap-1 rounded-2xl border-2 px-3 py-1.5 text-xs font-bold transition ${
                    showFoodPins
                      ? 'border-rose-400 bg-rose-500 text-white'
                      : 'border-slate-200 bg-white/95 text-slate-600 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-300'
                  }`}
                >
                  <Utensils className="h-3.5 w-3.5" />
                  {t.foodMapToggle} ({restaurants.length})
                </button>

                {showFoodPins && (
                  <button
                    type="button"
                    onClick={() => setOnlyFavoriteFood((v) => !v)}
                    className={`pop-card inline-flex items-center gap-1 rounded-2xl border-2 px-2.5 py-1.5 text-xs font-bold transition ${
                      onlyFavoriteFood
                        ? 'border-rose-500 bg-rose-500 text-white'
                        : 'border-rose-200 bg-white/95 text-rose-600 dark:border-rose-800 dark:bg-slate-900/95 dark:text-rose-300'
                    }`}
                    title={t.favorites}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${
                        onlyFavoriteFood ? 'fill-white' : 'fill-rose-500 text-rose-500'
                      }`}
                    />
                    <span>{t.favorites}</span>
                    <span>({favoriteRestaurantsCount})</span>
                  </button>
                )}
              </>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {visibleLegs.length > 0 && (
              <div className="pop-card rounded-2xl border-2 border-slate-200 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200">
                {t.travelSummary(
                  formatDistance(totalDist, distUnit, lang),
                  formatDuration(totalMins, lang)
                )}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveLegId(null);
                fitToVisible();
              }}
              className="pop-card flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-slate-200 bg-white/95 text-slate-700 transition hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200 dark:hover:bg-slate-800"
              title={t.fitRoute}
              aria-label={t.fitRoute}
            >
              <LocateFixed className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Day Picker on Map */}
        {days.length > 1 && (
          <div className="thin-scrollbar pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
            {days.map((day, idx) => {
              const isSelected = !showAllDays && day === selectedDay;
              const city = dayCityMap.get(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    onToggleShowAllDays(false);
                    onSelectDay(day);
                  }}
                  className={`pop-card inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 px-3 py-1 text-[11px] font-bold transition ${
                    isSelected
                      ? 'border-sky-600 bg-sky-500 text-white shadow-md'
                      : 'border-slate-200 bg-white/95 text-slate-700 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full border border-white/80"
                    style={{ backgroundColor: getDayColor(idx) }}
                  />
                  <span>{t.dayLabel(idx + 1)}</span>
                  {city && (
                    <span
                      className={`max-w-[110px] truncate font-medium ${
                        isSelected
                          ? 'text-sky-100'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      · {city}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Left-side vertical numbered route selector (1, 2, 3, 4...) positioned lower above bottom pill */}
      {dayLegendLegs.length > 0 && (
        <div className="pointer-events-none absolute bottom-[calc(env(safe-area-inset-bottom)+84px)] left-1.5 z-[400] flex max-h-[45%] max-w-[60vw] flex-col gap-2 overflow-y-auto px-2.5 py-2 sm:max-w-[240px] lg:bottom-4">
          {dayLegendLegs.map((leg, idx) => {
            const color = getLegColor(idx);
            const isActive = activeLegId === leg.id;
            const isDimmed = activeLegId !== null && !isActive;
            return (
              <button
                key={leg.id}
                type="button"
                onClick={() => {
                  if (isActive) {
                    setActiveLegId(null);
                    fitToVisible();
                  } else {
                    setActiveLegId(leg.id);
                    focusLeg(leg);
                  }
                }}
                className={`pointer-events-auto group flex items-center gap-2 text-left transition-opacity ${
                  isDimmed ? 'opacity-45 hover:opacity-90' : 'opacity-100'
                }`}
                title={`${idx + 1}. ${leg.from.title} → ${leg.to.title} (${formatDuration(leg.durationMinutes, lang)})`}
                aria-label={`${idx + 1}. ${leg.from.title} to ${leg.to.title}`}
                aria-pressed={isActive}
              >
                <span
                  style={{ backgroundColor: color }}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white text-[11px] font-extrabold text-white shadow-lg transition-transform group-active:scale-90 ${
                    isActive
                      ? 'scale-110 ring-4 ring-sky-400/90'
                      : 'group-hover:scale-105'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="min-w-0 leading-tight [text-shadow:0_1px_3px_rgba(255,255,255,0.98),0_0_8px_rgba(255,255,255,0.95)] dark:[text-shadow:0_1px_3px_rgba(0,0,0,0.98),0_0_8px_rgba(0,0,0,0.9)]">
                  <span className="block max-w-[140px] truncate text-[10.5px] font-extrabold text-slate-900 dark:text-white">
                    {leg.to.title}
                  </span>
                  <span className="block text-[9px] font-bold text-slate-700 dark:text-slate-200">
                    {formatDuration(leg.durationMinutes, lang)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
