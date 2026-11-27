import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
  Droplets,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import {
  describeWeatherCode,
  type WeatherIconKind,
} from '../services/weather';
import type { CachedWeather, HourlyWeather } from '../types/trip';
import { formatTempShort } from '../utils/format';

export function WeatherIcon({
  kind,
  className = 'h-4 w-4',
}: {
  kind: WeatherIconKind;
  className?: string;
}) {
  switch (kind) {
    case 'sun':
      return <Sun className={`${className} text-amber-500`} />;
    case 'partly-cloudy':
      return <CloudSun className={`${className} text-amber-500`} />;
    case 'cloudy':
      return <Cloud className={`${className} text-slate-400`} />;
    case 'fog':
      return <CloudFog className={`${className} text-slate-400`} />;
    case 'drizzle':
      return <CloudDrizzle className={`${className} text-sky-500`} />;
    case 'rain':
      return <CloudRain className={`${className} text-sky-600 dark:text-sky-400`} />;
    case 'snow':
      return <CloudSnow className={`${className} text-cyan-400`} />;
    case 'storm':
      return <CloudLightning className={`${className} text-indigo-500`} />;
  }
}

export function DayWeatherBanner({
  weather,
  tempUnit,
  loading,
  t,
}: {
  weather?: CachedWeather | null;
  tempUnit: 'C' | 'F';
  loading?: boolean;
  t: Translations;
}) {
  if (loading && !weather) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border-2 border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-400 dark:border-slate-700 dark:bg-slate-900">
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
        {t.loadingWeather}
      </div>
    );
  }

  if (!weather) {
    return null;
  }

  const desc = describeWeatherCode(weather.weatherCode);
  const label = t.weather[desc.labelKey];

  return (
    <div className="pop-card flex flex-wrap items-center gap-2 rounded-2xl border-2 border-sky-200/90 bg-gradient-to-r from-sky-50 to-amber-50/70 px-3.5 py-2 text-xs dark:border-slate-700 dark:from-slate-800/90 dark:to-slate-900">
      <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
        <WeatherIcon kind={desc.icon} className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </div>
      <span className="text-slate-300 dark:text-slate-600">·</span>
      <span className="font-bold text-slate-900 dark:text-slate-100">
        {formatTempShort(weather.tempMaxC, tempUnit)}{' '}
        <span className="font-medium text-slate-500 dark:text-slate-400">
          / {formatTempShort(weather.tempMinC, tempUnit)}
        </span>
      </span>
      <span className="inline-flex items-center gap-0.5 font-semibold text-sky-600 dark:text-sky-400">
        <Droplets className="h-3.5 w-3.5" />
        {Math.round(weather.precipProbMax)}%
      </span>
      <span
        className={`ml-auto rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
          weather.source === 'forecast'
            ? 'border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
            : 'border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
        }`}
      >
        {weather.source === 'forecast' ? t.forecast : t.typicalAvg}
      </span>
    </div>
  );
}

export function StopWeatherPill({
  hourly,
  tempUnit,
  t,
}: {
  hourly: HourlyWeather | null;
  tempUnit: 'C' | 'F';
  t: Translations;
}) {
  if (!hourly) return null;
  const desc = describeWeatherCode(hourly.weatherCode);
  const label = t.weather[desc.labelKey];

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      title={`${label} ${String(hourly.hour).padStart(2, '0')}:00 (${Math.round(hourly.precipProb)}%)`}
    >
      <WeatherIcon kind={desc.icon} className="h-3 w-3" />
      <span>{formatTempShort(hourly.tempC, tempUnit)}</span>
      {hourly.precipProb >= 30 && (
        <span className="text-sky-600 dark:text-sky-400">
          {Math.round(hourly.precipProb)}%
        </span>
      )}
    </span>
  );
}
