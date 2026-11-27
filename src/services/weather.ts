import { db } from '../db/database';
import type { CachedWeather, HourlyWeather } from '../types/trip';
import { parseIsoDate, toIsoDate } from '../utils/format';

export type WeatherIconKind =
  | 'sun'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export type WeatherLabelKey =
  | 'clear'
  | 'partlyCloudy'
  | 'overcast'
  | 'foggy'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm'
  | 'mixed';

export interface WeatherDescription {
  labelKey: WeatherLabelKey;
  icon: WeatherIconKind;
  isWet: boolean;
}

export function describeWeatherCode(code: number): WeatherDescription {
  if (code === 0) return { labelKey: 'clear', icon: 'sun', isWet: false };
  if (code === 1 || code === 2)
    return { labelKey: 'partlyCloudy', icon: 'partly-cloudy', isWet: false };
  if (code === 3) return { labelKey: 'overcast', icon: 'cloudy', isWet: false };
  if (code === 45 || code === 48) return { labelKey: 'foggy', icon: 'fog', isWet: false };
  if (code >= 51 && code <= 57)
    return { labelKey: 'drizzle', icon: 'drizzle', isWet: true };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82))
    return { labelKey: 'rain', icon: 'rain', isWet: true };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return { labelKey: 'snow', icon: 'snow', isWet: true };
  if (code >= 95) return { labelKey: 'storm', icon: 'storm', isWet: true };
  return { labelKey: 'mixed', icon: 'partly-cloudy', isWet: false };
}

export function weatherCacheKey(lat: number, lng: number, date: string): string {
  return `${lat.toFixed(2)},${lng.toFixed(2)}:${date}`;
}

const FORECAST_TTL_MS = 1000 * 60 * 60 * 3; // 3 hours
const HISTORICAL_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

function daysFromToday(isoDate: string): number {
  const today = parseIsoDate(toIsoDate(new Date()));
  const target = parseIsoDate(isoDate);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function getHistoricalEquivalentDate(isoDate: string): string {
  const d = parseIsoDate(isoDate);
  const now = new Date();
  // Use last year's same month/day (or 2 years ago if still in the future)
  let year = now.getFullYear() - 1;
  const candidate = new Date(year, d.getMonth(), d.getDate());
  if (candidate.getTime() > now.getTime() - 1000 * 60 * 60 * 24 * 5) {
    year -= 1;
  }
  // Handle Feb 29 on non-leap years
  const finalDate = new Date(year, d.getMonth(), Math.min(d.getDate(), 28));
  if (d.getMonth() !== 1 || d.getDate() !== 29) {
    finalDate.setDate(d.getDate());
  }
  return toIsoDate(finalDate);
}

const inflight = new Map<string, Promise<CachedWeather | null>>();

export async function getWeatherForLocationDate(
  lat: number,
  lng: number,
  date: string
): Promise<CachedWeather | null> {
  const key = weatherCacheKey(lat, lng, date);
  const cached = await db.weatherCache.get(key);
  const delta = daysFromToday(date);
  const expectsForecast = delta >= -1 && delta <= 15;

  if (cached) {
    const ttl = cached.source === 'forecast' ? FORECAST_TTL_MS : HISTORICAL_TTL_MS;
    const isFresh = Date.now() - cached.fetchedAt < ttl;
    const sourceMatches = expectsForecast
      ? cached.source === 'forecast'
      : cached.source === 'historical';
    if (isFresh && sourceMatches) {
      return cached;
    }
    // If offline, return stale cache gracefully
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return cached;
    }
  }

  if (inflight.has(key)) {
    return inflight.get(key)!;
  }

  const task = (async (): Promise<CachedWeather | null> => {
    try {
      const result = expectsForecast
        ? await fetchForecast(lat, lng, date)
        : await fetchHistorical(lat, lng, date);

      if (result) {
        await db.weatherCache.put(result);
        return result;
      }
      return cached ?? null;
    } catch {
      return cached ?? null;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, task);
  return task;
}

interface OpenMeteoResponse {
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
    precipitation_sum?: number[];
    weather_code?: number[];
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    precipitation_probability?: number[];
    precipitation?: number[];
    weather_code?: number[];
  };
}

async function fetchForecast(
  lat: number,
  lng: number,
  date: string
): Promise<CachedWeather | null> {
  const params = new URLSearchParams({
    latitude: lat.toFixed(3),
    longitude: lng.toFixed(3),
    start_date: date,
    end_date: date,
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    hourly: 'temperature_2m,precipitation_probability,weather_code',
    timezone: 'auto',
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) return null;
  const data = (await res.json()) as OpenMeteoResponse;
  return parseOpenMeteo(data, lat, lng, date, 'forecast');
}

async function fetchHistorical(
  lat: number,
  lng: number,
  targetDate: string
): Promise<CachedWeather | null> {
  const refDate = getHistoricalEquivalentDate(targetDate);
  const params = new URLSearchParams({
    latitude: lat.toFixed(3),
    longitude: lng.toFixed(3),
    start_date: refDate,
    end_date: refDate,
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum',
    hourly: 'temperature_2m,precipitation,weather_code',
    timezone: 'auto',
  });

  const res = await fetch(
    `https://archive-api.open-meteo.com/v1/archive?${params.toString()}`
  );
  if (!res.ok) return null;
  const data = (await res.json()) as OpenMeteoResponse;
  return parseOpenMeteo(data, lat, lng, targetDate, 'historical');
}

function parseOpenMeteo(
  data: OpenMeteoResponse,
  lat: number,
  lng: number,
  date: string,
  source: 'forecast' | 'historical'
): CachedWeather | null {
  const maxC = data.daily?.temperature_2m_max?.[0];
  const minC = data.daily?.temperature_2m_min?.[0];
  const code = data.daily?.weather_code?.[0] ?? 0;
  if (maxC === undefined || minC === undefined) return null;

  const precipProbMax =
    data.daily?.precipitation_probability_max?.[0] ??
    ((data.daily?.precipitation_sum?.[0] ?? 0) > 1 ? 60 : 10);

  const hourly: HourlyWeather[] = [];
  const times = data.hourly?.time ?? [];
  for (let i = 0; i < times.length; i++) {
    const hourStr = times[i].split('T')[1]?.slice(0, 2);
    const hour = hourStr ? parseInt(hourStr, 10) : i;
    const tempC = data.hourly?.temperature_2m?.[i];
    if (tempC === undefined) continue;
    const hCode = data.hourly?.weather_code?.[i] ?? code;
    const precipProb =
      data.hourly?.precipitation_probability?.[i] ??
      ((data.hourly?.precipitation?.[i] ?? 0) > 0.2 ? 65 : 10);
    hourly.push({
      hour,
      tempC,
      weatherCode: hCode,
      precipProb,
    });
  }

  return {
    key: weatherCacheKey(lat, lng, date),
    date,
    source,
    tempMaxC: maxC,
    tempMinC: minC,
    precipProbMax,
    weatherCode: code,
    hourly,
    fetchedAt: Date.now(),
  };
}

export function getHourlyWeatherForTime(
  weather: CachedWeather | undefined | null,
  startTime?: string
): HourlyWeather | null {
  if (!weather || !weather.hourly.length || !startTime) return null;
  const hour = parseInt(startTime.split(':')[0] || '', 10);
  if (isNaN(hour)) return null;
  return (
    weather.hourly.find((h) => h.hour === hour) ??
    weather.hourly[Math.min(hour, weather.hourly.length - 1)] ??
    null
  );
}
