import Dexie, { type Table } from 'dexie';
import type {
  CachedRoute,
  CachedWeather,
  ChecklistItem,
  LegOverride,
  SavedRestaurant,
  Stay,
  Stop,
  Trip,
  UserSettings,
} from '../types/trip';
import { addDays, toIsoDate } from '../utils/format';

export class WayfarerDatabase extends Dexie {
  trips!: Table<Trip, string>;
  stays!: Table<Stay, string>;
  stops!: Table<Stop, string>;
  legOverrides!: Table<LegOverride, string>;
  checklist!: Table<ChecklistItem, string>;
  restaurants!: Table<SavedRestaurant, string>;
  routeCache!: Table<CachedRoute, string>;
  weatherCache!: Table<CachedWeather, string>;
  settings!: Table<UserSettings, string>;

  constructor() {
    super('WayfarerTripPlannerDB');
    this.version(1).stores({
      trips: 'id, updatedAt',
      stays: 'id, tripId, checkInDate',
      stops: 'id, tripId, [tripId+dayDate], order',
      legOverrides: 'id, tripId',
      routeCache: 'key, fetchedAt',
      weatherCache: 'key, fetchedAt',
      settings: 'id',
    });
    this.version(2).stores({
      trips: 'id, updatedAt',
      stays: 'id, tripId, checkInDate',
      stops: 'id, tripId, [tripId+dayDate], order',
      legOverrides: 'id, tripId',
      checklist: 'id, tripId, createdAt',
      routeCache: 'key, fetchedAt',
      weatherCache: 'key, fetchedAt',
      settings: 'id',
    });
    this.version(3).stores({
      trips: 'id, updatedAt',
      stays: 'id, tripId, checkInDate',
      stops: 'id, tripId, [tripId+dayDate], order',
      legOverrides: 'id, tripId',
      checklist: 'id, tripId, createdAt',
      restaurants: 'id, tripId, createdAt',
      routeCache: 'key, fetchedAt',
      weatherCache: 'key, fetchedAt',
      settings: 'id',
    });
  }
}

export const db = new WayfarerDatabase();

export const DEFAULT_SETTINGS: UserSettings = {
  id: 'default',
  tempUnit: 'C',
  distUnit: 'km',
  theme: 'light',
  lang: 'en',
};

let seedPromise: Promise<void> | null = null;

export function ensureInitialData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const existingSettings = await db.settings.get('default');
      if (!existingSettings) {
        await db.settings.put({ ...DEFAULT_SETTINGS });
      } else if (!existingSettings.lang) {
        await db.settings.put({ ...DEFAULT_SETTINGS, ...existingSettings, lang: 'en' });
      }
    })();
  }
  return seedPromise;
}

export async function seedSampleTrip(): Promise<string> {
  const start = addDays(toIsoDate(new Date()), 2);
  const d1 = start;
  const d2 = addDays(start, 1);
  const d3 = addDays(start, 2);
  const d4 = addDays(start, 3);
  const tripId = 'trip_sample_japan';
  const now = Date.now();

  const trip: Trip = {
    id: tripId,
    title: 'Tokyo → Kyoto Explorer',
    description:
      'Sample 4-day multi-city Japan itinerary showing stays, timed stops, route advice, and weather.',
    startDate: d1,
    endDate: d4,
    createdAt: now,
    updatedAt: now,
    isSample: true,
  };

  const stays: Stay[] = [
    {
      id: 'stay_tokyo_shinjuku',
      tripId,
      name: 'Hotel Gracery Shinjuku',
      city: 'Tokyo',
      country: 'Japan',
      address: '1-19-1 Kabukicho, Shinjuku, Tokyo',
      lat: 35.6951,
      lng: 139.7021,
      checkInDate: d1,
      checkOutDate: d3,
      notes: '2 nights in Shinjuku — easy access to JR Yamanote Line.',
    },
    {
      id: 'stay_kyoto_gion',
      tripId,
      name: 'The Celestine Kyoto Gion',
      city: 'Kyoto',
      country: 'Japan',
      address: '572 Komatsucho, Higashiyama Ward, Kyoto',
      lat: 35.0005,
      lng: 135.7745,
      checkInDate: d3,
      checkOutDate: addDays(d4, 1),
      notes: '2 nights in Gion — walking distance to Yasaka Shrine & Hanamikoji.',
    },
  ];

  const stops: Stop[] = [
    // Day 1 — Tokyo East & Classic
    {
      id: 'stop_d1_1',
      tripId,
      dayDate: d1,
      order: 0,
      title: 'Senso-ji Temple & Nakamise Street',
      category: 'sight',
      address: '2-3-1 Asakusa, Taito City, Tokyo',
      city: 'Tokyo',
      country: 'Japan',
      lat: 35.7148,
      lng: 139.7967,
      startTime: '09:30',
      durationMinutes: 120,
      notes: 'Arrive early before tour buses; grab freshly baked ningyo-yaki.',
    },
    {
      id: 'stop_d1_2',
      tripId,
      dayDate: d1,
      order: 1,
      title: 'Tsukiji Outer Market Lunch',
      category: 'food',
      address: '4-16-2 Tsukiji, Chuo City, Tokyo',
      city: 'Tokyo',
      country: 'Japan',
      lat: 35.6655,
      lng: 139.7707,
      startTime: '12:15',
      durationMinutes: 90,
      notes: 'Tamagoyaki, uni bowls, and matcha stalls.',
    },
    {
      id: 'stop_d1_3',
      tripId,
      dayDate: d1,
      order: 2,
      title: 'teamLab Planets TOKYO',
      category: 'activity',
      address: '6-1-16 Toyosu, Koto City, Tokyo',
      city: 'Tokyo',
      country: 'Japan',
      lat: 35.6491,
      lng: 139.7898,
      startTime: '14:30',
      durationMinutes: 120,
      notes: 'Great indoor backup if afternoon rain picks up. Wear rollable pants.',
    },

    // Day 2 — Tokyo West
    {
      id: 'stop_d2_1',
      tripId,
      dayDate: d2,
      order: 0,
      title: 'Meiji Jingu Shrine',
      category: 'sight',
      address: '1-1 Yoyogikamizonocho, Shibuya, Tokyo',
      city: 'Tokyo',
      country: 'Japan',
      lat: 35.6764,
      lng: 139.6993,
      startTime: '09:00',
      durationMinutes: 90,
      notes: 'Peaceful forested walk right beside Harajuku.',
    },
    {
      id: 'stop_d2_2',
      tripId,
      dayDate: d2,
      order: 1,
      title: 'Omotesando Coffee & Shopping',
      category: 'shopping',
      address: 'Omotesando, Shibuya, Tokyo',
      city: 'Tokyo',
      country: 'Japan',
      lat: 35.6652,
      lng: 139.7123,
      startTime: '11:00',
      durationMinutes: 105,
      notes: 'Walkable from Meiji Jingu through Cat Street.',
    },
    {
      id: 'stop_d2_3',
      tripId,
      dayDate: d2,
      order: 2,
      title: 'Shibuya Sky Observatory',
      category: 'sight',
      address: '2-24-12 Shibuya, Tokyo',
      city: 'Tokyo',
      country: 'Japan',
      lat: 35.6585,
      lng: 139.7023,
      startTime: '16:30',
      durationMinutes: 90,
      notes: 'Book sunset slot in advance; rooftop closes in high winds or rain.',
    },

    // Day 3 — Shinkansen to Kyoto
    {
      id: 'stop_d3_1',
      tripId,
      dayDate: d3,
      order: 0,
      title: 'Tokyo Station (Shinkansen Departure)',
      category: 'transit',
      address: '1-9-1 Marunouchi, Chiyoda, Tokyo',
      city: 'Tokyo',
      country: 'Japan',
      lat: 35.6812,
      lng: 139.7671,
      startTime: '09:00',
      durationMinutes: 30,
      notes: 'Pick up ekiben bento box before boarding Nozomi to Kyoto (~2h 15m).',
    },
    {
      id: 'stop_d3_2',
      tripId,
      dayDate: d3,
      order: 1,
      title: 'Nishiki Market',
      category: 'food',
      address: '609 Nishidaimonjicho, Nakagyo Ward, Kyoto',
      city: 'Kyoto',
      country: 'Japan',
      lat: 35.005,
      lng: 135.7649,
      startTime: '13:00',
      durationMinutes: 90,
      notes: 'Covered arcade — great in any weather.',
    },
    {
      id: 'stop_d3_3',
      tripId,
      dayDate: d3,
      order: 2,
      title: 'Kiyomizu-dera & Ninenzaka Walk',
      category: 'sight',
      address: '1-294 Kiyomizu, Higashiyama Ward, Kyoto',
      city: 'Kyoto',
      country: 'Japan',
      lat: 34.9949,
      lng: 135.785,
      startTime: '15:15',
      durationMinutes: 120,
      notes: 'Golden hour views over Kyoto, then stroll down to Gion.',
    },

    // Day 4 — Kyoto Arashiyama & Fushimi Inari
    {
      id: 'stop_d4_1',
      tripId,
      dayDate: d4,
      order: 0,
      title: 'Fushimi Inari Taisha',
      category: 'sight',
      address: '68 Fukakusa Yabunouchicho, Fushimi Ward, Kyoto',
      city: 'Kyoto',
      country: 'Japan',
      lat: 34.9671,
      lng: 135.7727,
      startTime: '08:00',
      durationMinutes: 120,
      notes: 'Start early for quiet photos through the thousand torii gates.',
    },
    {
      id: 'stop_d4_2',
      tripId,
      dayDate: d4,
      order: 1,
      title: 'Arashiyama Bamboo Grove & Tenryu-ji',
      category: 'sight',
      address: 'Sagaogurayama Tabuchiyamacho, Ukyo Ward, Kyoto',
      city: 'Kyoto',
      country: 'Japan',
      lat: 35.017,
      lng: 135.6713,
      startTime: '11:30',
      durationMinutes: 150,
      notes: 'Combine with riverside soba lunch near Togetsukyo Bridge.',
    },
  ];

  const legOverrides: LegOverride[] = [
    {
      id: `${tripId}:stop_d3_1:stop_d3_2`,
      tripId,
      fromId: 'stop_d3_1',
      toId: 'stop_d3_2',
      mode: 'transit',
      customDurationMinutes: 155,
      note: 'Tokaido Shinkansen Nozomi (Tokyo → Kyoto) + Karasuma Subway',
    },
  ];

  await db.transaction(
    'rw',
    [db.trips, db.stays, db.stops, db.legOverrides],
    async () => {
      await db.trips.put(trip);
      await db.stays.bulkPut(stays);
      await db.stops.bulkPut(stops);
      await db.legOverrides.bulkPut(legOverrides);
    }
  );

  return tripId;
}
