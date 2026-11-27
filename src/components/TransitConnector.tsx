import { useState } from 'react';
import {
  AlertTriangle,
  Car,
  ExternalLink,
  Footprints,
  Pencil,
  Plane,
  TrainFront,
  Check,
  X,
} from 'lucide-react';
import type { Language, Translations } from '../i18n/translations';
import { buildAppleMapsUrl, buildGoogleMapsUrl } from '../services/routing';
import type { ComputedLeg, TransportMode } from '../types/trip';
import { formatDistance, formatDuration } from '../utils/format';

const MODES: { id: TransportMode; icon: typeof Footprints }[] = [
  { id: 'walk', icon: Footprints },
  { id: 'transit', icon: TrainFront },
  { id: 'drive', icon: Car },
  { id: 'flight', icon: Plane },
];

interface TransitConnectorProps {
  leg: ComputedLeg;
  legNumber: number;
  legColor: string;
  distUnit: 'km' | 'mi';
  lang: Language;
  t: Translations;
  onSaveOverride: (
    leg: ComputedLeg,
    mode: TransportMode,
    customDurationMinutes?: number,
    note?: string
  ) => void;
}

export function TransitConnector({
  leg,
  legNumber,
  legColor,
  distUnit,
  lang,
  t,
  onSaveOverride,
}: TransitConnectorProps) {
  const [editing, setEditing] = useState(false);
  const [mode, setMode] = useState<TransportMode>(leg.activeMode);
  const [customMin, setCustomMin] = useState<string>(
    leg.override?.customDurationMinutes?.toString() ?? ''
  );
  const [note, setNote] = useState<string>(leg.override?.note ?? '');

  const ModeIcon =
    MODES.find((m) => m.id === leg.activeMode)?.icon ?? Footprints;

  const googleUrl = buildGoogleMapsUrl(leg.from, leg.to, leg.activeMode);
  const appleUrl = buildAppleMapsUrl(leg.from, leg.to, leg.activeMode);

  function handleSave() {
    const parsed = customMin.trim() ? parseInt(customMin.trim(), 10) : undefined;
    onSaveOverride(
      leg,
      mode,
      parsed && !isNaN(parsed) && parsed > 0 ? parsed : undefined,
      note.trim() || undefined
    );
    setEditing(false);
  }

  return (
    <div
      className="relative my-2 ml-5 border-l-[3px] pl-4 py-0.5"
      style={{ borderColor: legColor }}
    >
      <div className="rounded-2xl border-2 border-slate-200/90 bg-white/90 px-3 py-2 text-xs transition hover:border-slate-300 dark:border-slate-700/90 dark:bg-slate-900/80 dark:hover:border-slate-600">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold text-white shadow-xs"
            style={{ backgroundColor: legColor }}
            title={`Route #${legNumber} on map`}
          >
            {legNumber}
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-slate-800 dark:text-slate-100">
            <ModeIcon className="h-3.5 w-3.5" style={{ color: legColor }} />
            {formatDuration(leg.durationMinutes, lang)}
          </span>
          <span className="text-slate-300 dark:text-slate-600">·</span>
          <span className="font-medium text-slate-600 dark:text-slate-400">
            {formatDistance(leg.distanceMeters, distUnit, lang)}
          </span>
          {leg.isEstimated && !leg.override?.customDurationMinutes && (
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              {t.est}
            </span>
          )}

          {leg.conflictMinutes > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-300">
              <AlertTriangle className="h-3 w-3" />
              {t.arrivesLate(leg.conflictMinutes)}
            </span>
          )}

          <div className="ml-auto flex items-center gap-1">
            <a
              href={googleUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-sky-100 hover:text-sky-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-sky-950 dark:hover:text-sky-300"
            >
              {t.googleMaps} <ExternalLink className="h-2.5 w-2.5" />
            </a>
            <a
              href={appleUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-sky-100 hover:text-sky-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-sky-950 dark:hover:text-sky-300"
            >
              {t.appleMaps} <ExternalLink className="h-2.5 w-2.5" />
            </a>
            <button
              type="button"
              onClick={() => {
                setMode(leg.activeMode);
                setCustomMin(leg.override?.customDurationMinutes?.toString() ?? '');
                setNote(leg.override?.note ?? '');
                setEditing((v) => !v);
              }}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              aria-label="Edit transport mode or note"
            >
              <Pencil className="h-3 w-3" />
            </button>
          </div>
        </div>

        <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
          {leg.override?.note ? (
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {leg.override.note}
            </span>
          ) : (
            t.routeAdvice[leg.reasonKey]
          )}
        </p>

        {editing && (
          <div className="mt-2.5 space-y-2 border-t-2 border-slate-100 pt-2.5 dark:border-slate-800">
            <div className="flex flex-wrap gap-1.5">
              {MODES.map((m) => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`inline-flex items-center gap-1 rounded-xl border-2 px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {t.modes[m.id]}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="number"
                min={1}
                placeholder={t.customMinPlaceholder}
                value={customMin}
                onChange={(e) => setCustomMin(e.target.value)}
                className="rounded-xl border-2 border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <input
                type="text"
                placeholder={t.transitNotePlaceholder}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="sm:col-span-2 rounded-xl border-2 border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-3 w-3" /> {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="pop-btn inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-sky-500 dark:bg-sky-500 dark:text-slate-950"
              >
                <Check className="h-3 w-3" /> {t.save}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
