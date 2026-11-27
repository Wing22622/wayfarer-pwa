import { useState } from 'react';
import { BedDouble, Plus, Trash2 } from 'lucide-react';
import type { Language, Translations } from '../i18n/translations';
import type { PlaceSearchResult, Stay, Trip } from '../types/trip';
import { addDays, formatShortDate } from '../utils/format';
import { BottomSheet } from './BottomSheet';
import { PlaceSearchInput } from './PlaceSearchInput';

interface StayModalProps {
  trip: Trip;
  stays: Stay[];
  lang: Language;
  t: Translations;
  onClose: () => void;
  onAddStay: (stay: Omit<Stay, 'id'>) => void;
  onDeleteStay: (stayId: string) => void;
}

export function StayModal({
  trip,
  stays,
  lang,
  t,
  onClose,
  onAddStay,
  onDeleteStay,
}: StayModalProps) {
  const [adding, setAdding] = useState(stays.length === 0);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [checkInDate, setCheckInDate] = useState(trip.startDate);
  const [checkOutDate, setCheckOutDate] = useState(addDays(trip.endDate, 1));
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  function handleSelectPlace(place: PlaceSearchResult) {
    setName(place.name);
    setAddress(place.address);
    setCity(place.city || place.name);
    setCountry(place.country);
    setLat(place.lat);
    setLng(place.lng);
    setError('');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError(t.errEnterHotel);
      return;
    }
    if (lat === null || lng === null) {
      setError(t.errPickPlace);
      return;
    }
    if (checkOutDate < checkInDate) {
      setError(t.errCheckoutAfterCheckin);
      return;
    }

    onAddStay({
      tripId: trip.id,
      name: name.trim(),
      city: city.trim() || name.trim(),
      country: country.trim(),
      address: address.trim(),
      lat,
      lng,
      checkInDate,
      checkOutDate,
      notes: notes.trim() || undefined,
    });

    setName('');
    setAddress('');
    setCity('');
    setCountry('');
    setLat(null);
    setLng(null);
    setNotes('');
    setAdding(false);
  }

  return (
    <BottomSheet
      title={t.staysTitle}
      titleIcon={<BedDouble className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />}
      onClose={onClose}
      closeLabel={t.cancel}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4 p-5">
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {t.staysHelp}
        </p>

        {stays.length > 0 && (
          <div className="space-y-2">
            {stays.map((stay) => (
              <div
                key={stay.id}
                className="flex items-start justify-between gap-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30"
              >
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    {stay.name}
                  </div>
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {stay.city}
                    {stay.country ? `, ${stay.country}` : ''} ·{' '}
                    {formatShortDate(stay.checkInDate, lang)} →{' '}
                    {formatShortDate(stay.checkOutDate, lang)}
                  </div>
                  {stay.notes && (
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {stay.notes}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteStay(stay.id)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                  aria-label={`Remove ${stay.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {!adding ? (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-300 py-2.5 text-sm font-bold text-slate-700 hover:border-emerald-500 hover:bg-emerald-50/50 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-300"
          >
            <Plus className="h-4 w-4" /> {t.addAnotherStay}
          </button>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-3 rounded-2xl border-2 border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50"
          >
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              {t.newStay}
            </h3>
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
                {t.hotelSearch}
              </label>
              <PlaceSearchInput
                value={name}
                placeholder={t.hotelSearchPlaceholder}
                onSelect={handleSelectPlace}
                onInputChange={(val) => setName(val)}
              />
              {lat !== null && lng !== null && (
                <p className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {t.pinned}: {city}
                  {country ? `, ${country}` : ''}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
                  {t.checkIn}
                </label>
                <input
                  type="date"
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
                  {t.checkOut}
                </label>
                <input
                  type="date"
                  value={checkOutDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
                {t.notesOptional}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.stayNotesPlaceholder}
                className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              {stays.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t.cancel}
                </button>
              )}
              <button
                type="submit"
                className="pop-btn rounded-xl border-2 border-sky-700 bg-sky-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-sky-400"
              >
                {t.saveStay}
              </button>
            </div>
          </form>
        )}
      </div>
    </BottomSheet>
  );
}
