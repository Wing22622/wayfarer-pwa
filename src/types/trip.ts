export type StopCategory =
  | 'sight'
  | 'food'
  | 'activity'
  | 'transit'
  | 'shopping'
  | 'other';

export type TransportMode = 'walk' | 'transit' | 'drive' | 'flight';

export interface ImagePosition {
  x: number; // 0..100 object-position X %
  y: number; // 0..100 object-position Y %
  zoom: number; // 1..2.5 scale factor
}

export type TripMemberRole = 'owner' | 'editor' | 'viewer';

export interface UserProfile {
  uid: string;
  username: string;
  photoUrl?: string;
  photoPosition?: ImagePosition;
  email?: string;
  updatedAt: number;
}

export interface Trip {
  id: string;
  title: string;
  description?: string;
  coverImage?: string; // Data URL or curated preset gradient/image key
  coverPosition?: ImagePosition;
  members?: string[]; // Travel companions for local trips
  isCloud?: boolean;
  ownerUid?: string;
  memberUids?: string[];
  memberRoles?: Record<string, TripMemberRole>;
  inviteCode?: string;
  inviteRole?: 'editor' | 'viewer';
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  createdAt: number;
  updatedAt: number;
  isSample?: boolean;
}

export interface Stay {
  id: string;
  tripId: string;
  name: string;
  city: string;
  country: string;
  address: string;
  lat: number;
  lng: number;
  checkInDate: string; // YYYY-MM-DD (inclusive)
  checkOutDate: string; // YYYY-MM-DD (exclusive of final night, or same-day checkout)
  notes?: string;
  addedByUid?: string;
}

export interface Stop {
  id: string;
  tripId: string;
  dayDate: string; // YYYY-MM-DD
  order: number;
  title: string;
  category: StopCategory;
  address: string;
  city?: string;
  country?: string;
  lat: number;
  lng: number;
  startTime?: string; // HH:mm (24h)
  durationMinutes?: number;
  notes?: string;
  addedByUid?: string;
}

export interface LegOverride {
  id: string; // `${tripId}:${fromId}:${toId}`
  tripId: string;
  fromId: string;
  toId: string;
  mode: TransportMode;
  customDurationMinutes?: number;
  note?: string;
}

export interface CachedRoute {
  key: string; // `${profile}:${lat1},${lng1}:${lat2},${lng2}`
  profile: 'foot' | 'car';
  distanceMeters: number;
  durationSeconds: number;
  geometry: [number, number][]; // [lng, lat][]
  fetchedAt: number;
}

export interface HourlyWeather {
  hour: number; // 0-23
  tempC: number;
  weatherCode: number;
  precipProb: number;
}

export interface CachedWeather {
  key: string; // `${lat.toFixed(2)},${lng.toFixed(2)}:${date}`
  date: string;
  source: 'forecast' | 'historical';
  tempMaxC: number;
  tempMinC: number;
  precipProbMax: number;
  weatherCode: number;
  hourly: HourlyWeather[];
  fetchedAt: number;
}

export interface UserSettings {
  id: 'default';
  tempUnit: 'C' | 'F';
  distUnit: 'km' | 'mi';
  theme: 'light' | 'dark';
  lang: 'en' | 'zh-TW';
}

export interface RoutePoint {
  id: string;
  kind: 'stay-start' | 'stop' | 'stay-end';
  title: string;
  lat: number;
  lng: number;
  startTime?: string;
  durationMinutes?: number;
  dayDate: string;
  orderLabel?: string;
}

export interface ComputedLeg {
  id: string; // `${tripId}:${from.id}:${to.id}`
  from: RoutePoint;
  to: RoutePoint;
  recommendedMode: TransportMode;
  activeMode: TransportMode;
  reasonKey: 'walk' | 'urbanTransit' | 'intercityRail' | 'flight';
  distanceMeters: number;
  durationMinutes: number;
  geometry: [number, number][];
  isEstimated: boolean;
  override?: LegOverride;
  conflictMinutes: number; // > 0 if arriving after next stop's startTime
}

export interface PlaceSearchResult {
  id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
}

export type ChecklistCategory =
  | 'boarding'
  | 'stay'
  | 'ticket'
  | 'packing'
  | 'other';

export interface ChecklistItem {
  id: string;
  tripId: string;
  text: string;
  category: ChecklistCategory;
  done: boolean;
  note?: string;
  url?: string;
  imageDataUrl?: string;
  visibility?: 'shared' | 'personal';
  ownerUid?: string;
  createdAt: number;
}

export interface SavedRestaurant {
  id: string;
  tripId: string;
  name: string;
  emoji: string;
  cuisine?: string;
  openingHours?: string;
  phone?: string;
  website?: string;
  address: string;
  city?: string;
  country?: string;
  lat: number;
  lng: number;
  note?: string;
  tried: boolean;
  favorite?: boolean;
  likedByUids?: string[];
  addedByUid?: string;
  createdAt: number;
}
