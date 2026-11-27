import { db } from '../db/database';
import type {
  ChecklistItem,
  LegOverride,
  SavedRestaurant,
  Stay,
  Stop,
  Trip,
} from '../types/trip';
import { createId } from '../utils/format';

export interface TripExportBundle {
  schemaVersion: 1;
  exportedAt: string;
  trip: Trip;
  stays: Stay[];
  stops: Stop[];
  legOverrides: LegOverride[];
  checklist?: ChecklistItem[];
  restaurants?: SavedRestaurant[];
}

export async function exportTripToJson(tripId: string): Promise<void> {
  const trip = await db.trips.get(tripId);
  if (!trip) throw new Error('Trip not found');

  const [stays, stops, legOverrides, checklist, restaurants] = await Promise.all([
    db.stays.where('tripId').equals(tripId).toArray(),
    db.stops.where('tripId').equals(tripId).toArray(),
    db.legOverrides.where('tripId').equals(tripId).toArray(),
    db.checklist.where('tripId').equals(tripId).toArray(),
    db.restaurants.where('tripId').equals(tripId).toArray(),
  ]);

  const bundle: TripExportBundle = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    trip,
    stays,
    stops,
    legOverrides,
    checklist,
    restaurants,
  };

  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = trip.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  a.href = url;
  a.download = `${slug || 'wayfarer-trip'}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importTripFromJson(rawJson: string): Promise<string> {
  const parsed = JSON.parse(rawJson) as Partial<TripExportBundle>;
  if (
    !parsed ||
    !parsed.trip ||
    typeof parsed.trip.title !== 'string' ||
    typeof parsed.trip.startDate !== 'string' ||
    typeof parsed.trip.endDate !== 'string'
  ) {
    throw new Error('Invalid Wayfarer trip JSON file.');
  }

  const newTripId = createId('trip');
  const idMap = new Map<string, string>();
  const now = Date.now();

  const trip: Trip = {
    ...parsed.trip,
    id: newTripId,
    isSample: false,
    createdAt: now,
    updatedAt: now,
  };

  const stays: Stay[] = (parsed.stays ?? []).map((s) => {
    const newId = createId('stay');
    idMap.set(s.id, newId);
    return { ...s, id: newId, tripId: newTripId };
  });

  const stops: Stop[] = (parsed.stops ?? []).map((s) => {
    const newId = createId('stop');
    idMap.set(s.id, newId);
    return { ...s, id: newId, tripId: newTripId };
  });

  const legOverrides: LegOverride[] = (parsed.legOverrides ?? []).map((lo) => {
    const fromId = idMap.get(lo.fromId) ?? lo.fromId;
    const toId = idMap.get(lo.toId) ?? lo.toId;
    return {
      ...lo,
      id: `${newTripId}:${fromId}:${toId}`,
      tripId: newTripId,
      fromId,
      toId,
    };
  });

  const checklist: ChecklistItem[] = (parsed.checklist ?? []).map((item) => ({
    ...item,
    id: createId('chk'),
    tripId: newTripId,
  }));

  const restaurants: SavedRestaurant[] = (parsed.restaurants ?? []).map((r) => ({
    ...r,
    id: createId('food'),
    tripId: newTripId,
  }));

  await db.transaction(
    'rw',
    [db.trips, db.stays, db.stops, db.legOverrides, db.checklist, db.restaurants],
    async () => {
      await db.trips.put(trip);
      if (stays.length) await db.stays.bulkPut(stays);
      if (stops.length) await db.stops.bulkPut(stops);
      if (legOverrides.length) await db.legOverrides.bulkPut(legOverrides);
      if (checklist.length) await db.checklist.bulkPut(checklist);
      if (restaurants.length) await db.restaurants.bulkPut(restaurants);
    }
  );

  return newTripId;
}
