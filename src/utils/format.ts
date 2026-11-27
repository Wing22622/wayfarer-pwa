import type { Language } from '../i18n/translations';
import type { StopCategory } from '../types/trip';

export const DAY_COLORS = [
  '#0284c7', // sky blue
  '#10b981', // mint emerald
  '#7c3aed', // berry violet
  '#e11d48', // rose
  '#0d9488', // lagoon teal
  '#4f46e5', // indigo
  '#db2777', // magenta
  '#0891b2', // cyan
];

export const LEG_COLORS = [
  '#2563eb', // 1st: vivid GPS blue
  '#10b981', // 2nd: emerald green
  '#7c3aed', // 3rd: vibrant violet
  '#e11d48', // 4th: rose crimson
  '#0891b2', // 5th: ocean cyan
  '#db2777', // 6th: berry pink
  '#4f46e5', // 7th: deep indigo
  '#0d9488', // 8th: teal
];

export function getDayColor(dayIndex: number): string {
  return DAY_COLORS[dayIndex % DAY_COLORS.length];
}

export function getLegColor(legIndex: number): string {
  return LEG_COLORS[legIndex % LEG_COLORS.length];
}

export function getDaysBetween(startDate: string, endDate: string): string[] {
  const days: string[] = [];
  const start = parseIsoDate(startDate);
  const end = parseIsoDate(endDate);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) {
    return startDate ? [startDate] : [];
  }
  const current = new Date(start);
  let guard = 0;
  while (current <= end && guard < 60) {
    days.push(toIsoDate(current));
    current.setDate(current.getDate() + 1);
    guard++;
  }
  return days;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, offset: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + offset);
  return toIsoDate(d);
}

export function formatShortDate(iso: string, lang: Language = 'en'): string {
  const d = parseIsoDate(iso);
  return d.toLocaleDateString(lang === 'zh-TW' ? 'zh-TW' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatLongDate(iso: string, lang: Language = 'en'): string {
  const d = parseIsoDate(iso);
  return d.toLocaleDateString(lang === 'zh-TW' ? 'zh-TW' : 'en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTemp(tempC: number, unit: 'C' | 'F'): string {
  if (unit === 'F') {
    return `${Math.round((tempC * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

export function formatTempShort(tempC: number, unit: 'C' | 'F'): string {
  if (unit === 'F') {
    return `${Math.round((tempC * 9) / 5 + 32)}°`;
  }
  return `${Math.round(tempC)}°`;
}

export function formatDistance(
  meters: number,
  unit: 'km' | 'mi',
  lang: Language = 'en'
): string {
  if (unit === 'mi') {
    const miles = meters / 1609.344;
    if (miles < 0.2) {
      return `${Math.round(meters * 3.28084)} ft`;
    }
    return miles >= 10 ? `${Math.round(miles)} mi` : `${miles.toFixed(1)} mi`;
  }
  if (meters < 1000) {
    return lang === 'zh-TW'
      ? `${Math.round(meters / 10) * 10} 公尺`
      : `${Math.round(meters / 10) * 10} m`;
  }
  const km = meters / 1000;
  const val = km >= 10 ? String(Math.round(km)) : km.toFixed(1);
  return lang === 'zh-TW' ? `${val} 公里` : `${val} km`;
}

export function formatDuration(minutes: number, lang: Language = 'en'): string {
  const mins = Math.max(1, Math.round(minutes));
  if (mins < 60) {
    return lang === 'zh-TW' ? `${mins} 分鐘` : `${mins} min`;
  }
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (lang === 'zh-TW') {
    return m === 0 ? `${h} 小時` : `${h} 小時 ${m} 分`;
  }
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function parseTimeToMinutes(hhmm?: string): number | null {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getEndTime(startTime?: string, durationMinutes?: number): string | null {
  const start = parseTimeToMinutes(startTime);
  if (start === null) return null;
  const dur = durationMinutes ?? 60;
  return formatMinutesToTime(start + dur);
}

export const CATEGORY_META: Record<
  StopCategory,
  { bg: string; text: string; border: string }
> = {
  sight: {
    bg: 'bg-amber-100 dark:bg-amber-950/70',
    text: 'text-amber-800 dark:text-amber-300',
    border: 'border-amber-200 dark:border-amber-800/70',
  },
  food: {
    bg: 'bg-rose-100 dark:bg-rose-950/70',
    text: 'text-rose-800 dark:text-rose-300',
    border: 'border-rose-200 dark:border-rose-800/70',
  },
  activity: {
    bg: 'bg-emerald-100 dark:bg-emerald-950/70',
    text: 'text-emerald-800 dark:text-emerald-300',
    border: 'border-emerald-200 dark:border-emerald-800/70',
  },
  transit: {
    bg: 'bg-sky-100 dark:bg-sky-950/70',
    text: 'text-sky-800 dark:text-sky-300',
    border: 'border-sky-200 dark:border-sky-800/70',
  },
  shopping: {
    bg: 'bg-violet-100 dark:bg-violet-950/70',
    text: 'text-violet-800 dark:text-violet-300',
    border: 'border-violet-200 dark:border-violet-800/70',
  },
  other: {
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-200 dark:border-slate-700',
  },
};

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
