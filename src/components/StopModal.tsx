import { useState } from 'react';
import type { Language, Translations } from '../i18n/translations';
import type { PlaceSearchResult, Stop, StopCategory } from '../types/trip';
import { CATEGORY_META, formatShortDate } from '../utils/format';
import { BottomSheet } from './BottomSheet';
import { PlaceSearchInput } from './PlaceSearchInput';

interface StopModalProps {
  tripId: string;
  days: string[];
  initialDay: string;
  initialStop?: Stop | null;
  searchBias?: { lat: number; lng: number };
  lang: Language;
  t: Translations;
  onClose: () => void;
  onSave: (stop: Omit<Stop, 'id' | 'order'>, existingId?: string) => void;
}

const CATEGORIES: StopCategory[] = [
  'sight',
  'food',
  'activity',
  'transit',
  'shopping',
  'other',
];

export function StopModal({
  tripId,
  days,
  initialDay,
  initialStop,
  searchBias,
  lang,
  t,
  onClose,
  onSave,
}: StopModalProps) {
  const [placeName, setPlaceName] = useState(initialStop?.title ?? '');
  const [customName, setCustomName] = useState(initialStop?.title ?? '');
  const [address, setAddress] = useState(initialStop?.address ?? '');
  const [city, setCity] = useState(initialStop?.city ?? '');
  const [country, setCountry] = useState(initialStop?.country ?? '');
  const [lat, setLat] = useState<number | null>(initialStop?.lat ?? null);
  const [lng, setLng] = useState<number | null>(initialStop?.lng ?? null);
  const [dayDate, setDayDate] = useState(initialStop?.dayDate ?? initialDay);
  const [category, setCategory] = useState<StopCategory>(
    initialStop?.category ?? 'sight'
  );
  const [startTime, setStartTime] = useState(initialStop?.startTime ?? '');
  const [durationMinutes, setDurationMinutes] = useState<string>(
    initialStop?.durationMinutes?.toString() ?? ''
  );
  const [notes, setNotes] = useState(initialStop?.notes ?? '');
  const [error, setError] = useState('');

  function handlePlaceSelect(place: PlaceSearchResult) {
    setPlaceName(place.name);
    setAddress(place.address);
    setCity(place.city);
    setCountry(place.country);
    setLat(place.lat);
    setLng(place.lng);
    setError('');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const resolvedTitle = customName.trim() || placeName.trim();
    if (!resolvedTitle) {
      setError(t.errEnterPlace);
      return;
    }
    if (lat === null || lng === null) {
      setError(t.errPickPlace);
      return;
    }

    const dur = durationMinutes.trim() ? parseInt(durationMinutes, 10) : undefined;
    onSave(
      {
        tripId,
        dayDate,
        title: resolvedTitle,
        category,
        address: address.trim(),
        city: city.trim() || undefined,
        country: country.trim() || undefined,
        lat,
        lng,
        startTime: startTime.trim() || undefined,
        durationMinutes: dur && !isNaN(dur) && dur > 0 ? dur : undefined,
        notes: notes.trim() || undefined,
      },
      initialStop?.id
    );
  }

  return (
    <BottomSheet
      title={initialStop ? t.editStopTitle : t.addStopTitle}
      onClose={onClose}
      closeLabel={t.cancel}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div className="min-w-0">
          <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.searchPlace}
          </label>
          <PlaceSearchInput
            value={placeName}
            placeholder={t.searchPlacePlaceholder}
            bias={searchBias}
            onSelect={handlePlaceSelect}
            onInputChange={(val) => setPlaceName(val)}
          />
          {lat !== null && lng !== null && (
            <p className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              {t.pinned}: {address || `${lat.toFixed(4)}, ${lng.toFixed(4)}`}
            </p>
          )}
        </div>

        {/* Optional custom schedule name — defaults to destination if left empty */}
        <div className="min-w-0">
          <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.stopNameOptional}
          </label>
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder={placeName ? `${placeName} (${t.stopNamePlaceholder})` : t.stopNamePlaceholder}
            className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
              {t.dayField}
            </label>
            <select
              value={dayDate}
              onChange={(e) => setDayDate(e.target.value)}
              className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              {days.map((d, idx) => (
                <option key={d} value={d}>
                  {t.dayLabel(idx + 1)} · {formatShortDate(d, lang)}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
              {t.startTimeOptional}
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="min-w-0">
            <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
              {t.durationMin}
            </label>
            <input
              type="number"
              min={5}
              step={5}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              placeholder={t.flexibleTime}
              className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            <p className="mt-1 text-[10px] font-medium text-slate-400 dark:text-slate-500">
              {t.durationFlexibleHint}
            </p>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.category}
          </label>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => {
              const meta = CATEGORY_META[c];
              const active = category === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-full border-2 px-3 py-1 text-xs font-bold transition ${
                    active
                      ? 'border-sky-600 bg-sky-500 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                      : `${meta.bg} ${meta.text} ${meta.border} opacity-85 hover:opacity-100`
                  }`}
                >
                  {t.categories[c]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-w-0">
          <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.notesOptional}
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.stopNotesPlaceholder}
            className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            className="pop-btn rounded-2xl border-2 border-indigo-700 bg-indigo-500 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-400"
          >
            {initialStop ? t.saveChanges : t.addToSchedule}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
