import { motion } from 'motion/react';
import {
  Calendar,
  Cloud,
  CloudUpload,
  Compass,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { Language, Translations } from '../i18n/translations';
import type { ImagePosition, Trip } from '../types/trip';
import { formatShortDate, getDaysBetween } from '../utils/format';
import { getFramedImageStyle } from './ImagePositionEditor';

export const COVER_PRESETS: Record<
  string,
  { gradient: string; emoji: string; label: string }
> = {
  'preset:sky': {
    gradient: 'from-sky-400 via-blue-500 to-indigo-500',
    emoji: '✈️',
    label: 'Sky',
  },
  'preset:mint': {
    gradient: 'from-emerald-400 via-teal-500 to-cyan-600',
    emoji: '🌿',
    label: 'Nature',
  },
  'preset:sakura': {
    gradient: 'from-pink-400 via-rose-400 to-fuchsia-500',
    emoji: '🌸',
    label: 'Sakura',
  },
  'preset:aurora': {
    gradient: 'from-violet-500 via-purple-500 to-indigo-600',
    emoji: '🌌',
    label: 'Night',
  },
  'preset:ocean': {
    gradient: 'from-cyan-400 via-sky-500 to-blue-600',
    emoji: '🏖️',
    label: 'Ocean',
  },
  'preset:mountain': {
    gradient: 'from-teal-500 via-emerald-600 to-slate-700',
    emoji: '⛰️',
    label: 'Alpine',
  },
};

export function renderTripCover(
  coverImage?: string,
  title = '',
  coverPosition?: ImagePosition
) {
  if (coverImage && coverImage.startsWith('data:image/')) {
    return (
      <img
        src={coverImage}
        alt={title}
        style={getFramedImageStyle(coverPosition)}
        className="h-full w-full object-cover"
      />
    );
  }
  const preset =
    (coverImage && COVER_PRESETS[coverImage]) || COVER_PRESETS['preset:sky'];
  return (
    <div
      className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${preset.gradient}`}
    >
      <span className="text-4xl drop-shadow-sm select-none">{preset.emoji}</span>
    </div>
  );
}

interface TripsHomeProps {
  trips: Trip[];
  stopCounts: Map<string, number>;
  signedIn: boolean;
  lang: Language;
  t: Translations;
  onOpenTrip: (tripId: string) => void;
  onNewTrip: () => void;
  onJoinTrip: () => void;
  onUploadTripToCloud: (trip: Trip) => void;
  onEditTrip: (trip: Trip) => void;
  onDeleteTrip: (trip: Trip) => void;
  onLoadSampleTrip: () => void;
}

export function TripsHome({
  trips,
  stopCounts,
  signedIn,
  lang,
  t,
  onOpenTrip,
  onNewTrip,
  onJoinTrip,
  onUploadTripToCloud,
  onEditTrip,
  onDeleteTrip,
  onLoadSampleTrip,
}: TripsHomeProps) {
  if (trips.length === 0) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-6 text-center">
        <div className="pop-card mb-5 flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-sky-700 bg-sky-500 text-white">
          <Compass className="h-9 w-9" strokeWidth={2.2} />
        </div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100">
          {t.planNextJourney}
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {t.emptySubtitle}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.93 }}
            transition={{ type: 'spring', stiffness: 450, damping: 24 }}
            onClick={onNewTrip}
            className="pop-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-sky-700 bg-sky-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-400"
          >
            <Plus className="h-4 w-4" strokeWidth={2.8} /> {t.createFirstTrip}
          </motion.button>
          <button
            type="button"
            onClick={onJoinTrip}
            className="pop-card inline-flex items-center gap-1.5 rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-5 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
          >
            <UserPlus className="h-4 w-4" />
            {t.joinTripBtn}
          </button>
          <button
            type="button"
            onClick={onLoadSampleTrip}
            className="pop-card inline-flex items-center gap-1.5 rounded-2xl border-2 border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Sparkles className="h-4 w-4 text-emerald-500" />
            {t.loadSampleBtn}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="thin-scrollbar flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl dark:text-slate-100">
              {t.myTrips}
            </h1>
            <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              {trips.length} {trips.length === 1 ? 'trip' : 'trips'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onJoinTrip}
              className="pop-card inline-flex items-center gap-1.5 rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:border-emerald-400 hover:bg-emerald-100 sm:text-sm dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              <UserPlus className="h-4 w-4" /> {t.joinTripBtn}
            </button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.93 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24 }}
              onClick={onNewTrip}
              className="pop-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-sky-700 bg-sky-500 px-4 py-2 text-xs font-bold text-white hover:bg-sky-400 sm:text-sm"
            >
              <Plus className="h-4 w-4" strokeWidth={2.8} /> {t.newTrip}
            </motion.button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {trips.map((trip) => {
            const numDays = getDaysBetween(trip.startDate, trip.endDate).length;
            const numStops = stopCounts.get(trip.id) ?? 0;

            return (
              <motion.div
                key={trip.id}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.14 }}
                onClick={() => onOpenTrip(trip.id)}
                className="pop-card group flex cursor-pointer flex-col overflow-hidden rounded-3xl border-2 border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-sky-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-sky-500"
              >
                {/* Cover banner */}
                <div className="relative h-36 w-full overflow-hidden border-b-2 border-slate-100 dark:border-slate-800">
                  {renderTripCover(trip.coverImage, trip.title, trip.coverPosition)}

                  {/* Cloud / Local badge */}
                  <div className="absolute left-2.5 top-2.5 flex items-center gap-1">
                    {trip.isCloud ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-600/85 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        <Cloud className="h-3 w-3" />
                        {t.cloudSyncedBadge}
                      </span>
                    ) : signedIn ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUploadTripToCloud(trip);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-indigo-600/90 px-2.5 py-0.5 text-[10px] font-bold text-white transition hover:bg-indigo-500"
                        title={t.uploadToCloud}
                      >
                        <CloudUpload className="h-3 w-3" />
                        {t.uploadToCloud}
                      </button>
                    ) : (
                      <span className="rounded-full bg-slate-900/60 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {t.localOnlyBadge}
                      </span>
                    )}
                  </div>

                  {/* Quick edit/delete actions */}
                  <div
                    className="absolute right-2.5 top-2.5 flex gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => onEditTrip(trip)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/40 bg-slate-900/65 text-white transition hover:bg-slate-900"
                      title={t.editTripDetails}
                      aria-label={t.editTripDetails}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </motion.button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(t.confirmDeleteTrip(trip.title))) {
                          onDeleteTrip(trip);
                        }
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/40 bg-slate-900/65 text-white transition hover:bg-rose-600"
                      title={t.deleteTrip}
                      aria-label={t.deleteTrip}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Day badge */}
                  <div className="absolute bottom-2.5 left-2.5 rounded-full bg-slate-900/70 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    {t.daysCount(numDays)}
                  </div>
                </div>

                {/* Card body */}
                <div className="flex flex-1 flex-col p-4">
                  <h2 className="font-display text-lg font-bold leading-snug text-slate-900 group-hover:text-sky-600 dark:text-slate-100 dark:group-hover:text-sky-400">
                    {trip.title}
                  </h2>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-sky-500" />
                      {formatShortDate(trip.startDate, lang)} →{' '}
                      {formatShortDate(trip.endDate, lang)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                      {t.stopsCount(numStops)}
                    </span>
                  </div>

                  {trip.description && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {trip.description}
                    </p>
                  )}

                  {/* Members */}
                  {trip.members && trip.members.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-indigo-500" />
                      {trip.members.slice(0, 4).map((m) => (
                        <span
                          key={m}
                          className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                        >
                          {m}
                        </span>
                      ))}
                      {trip.members.length > 4 && (
                        <span className="text-[10px] font-bold text-slate-400">
                          +{trip.members.length - 4}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-auto pt-4">
                    <span className="inline-flex items-center text-xs font-bold text-sky-600 group-hover:underline dark:text-sky-400">
                      {t.openTrip} →
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}

          {/* Add New Trip tile */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 450, damping: 24 }}
            onClick={onNewTrip}
            className="flex min-h-[240px] flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-slate-300 bg-white/60 p-6 text-slate-500 transition hover:border-sky-400 hover:bg-sky-50/50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400 dark:hover:border-sky-500 dark:hover:text-sky-300"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-current">
              <Plus className="h-6 w-6" />
            </div>
            <span className="font-display text-sm font-bold">{t.newTrip}</span>
          </motion.button>
        </div>
      </div>
    </main>
  );
}
