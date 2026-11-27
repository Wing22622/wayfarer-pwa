import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Clock,
  ExternalLink,
  GripVertical,
  MapPin,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { Language, Translations } from '../i18n/translations';
import {
  buildGoogleMapsUrl,
  formatFullAddress,
} from '../services/restaurantLookup';
import type { HourlyWeather, Stop, UserProfile } from '../types/trip';
import { CATEGORY_META, formatDuration, getEndTime } from '../utils/format';
import { UserAvatar } from './UserAvatar';
import { StopWeatherPill } from './WeatherBadge';

interface StopCardProps {
  stop: Stop;
  index: number;
  dayColor: string;
  selected: boolean;
  hourlyWeather: HourlyWeather | null;
  addedByProfile?: UserProfile | null;
  canEdit?: boolean;
  tempUnit: 'C' | 'F';
  lang: Language;
  t: Translations;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function StopCard({
  stop,
  index,
  dayColor,
  selected,
  hourlyWeather,
  addedByProfile,
  canEdit = true,
  tempUnit,
  lang,
  t,
  onSelect,
  onEdit,
  onDelete,
}: StopCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: stop.id });

  const [swipeX, setSwipeX] = useState(0);
  const [swiping, setSwiping] = useState(false);
  const [removing, setRemoving] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number; baseOffset: number } | null>(
    null
  );
  const didSwipeRef = useRef(false);

  const outerStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const cat = CATEGORY_META[stop.category] ?? CATEGORY_META.other;
  const endTime = getEndTime(stop.startTime, stop.durationMinutes);

  function triggerDelete() {
    if (removing) return;
    setRemoving(true);
    setSwipeX(-360);
    setTimeout(() => onDelete(), 190);
  }

  function handleTouchStart(e: React.TouchEvent) {
    if (e.touches.length !== 1 || removing) return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, baseOffset: swipeX };
    didSwipeRef.current = false;
  }

  function handleTouchMove(e: React.TouchEvent) {
    const start = touchStartRef.current;
    if (!start || e.touches.length !== 1 || removing) return;
    const touch = e.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (!swiping) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        if (dx < 0 || start.baseOffset < 0) {
          setSwiping(true);
          didSwipeRef.current = true;
        } else {
          return;
        }
      } else {
        return;
      }
    }

    e.stopPropagation();
    const raw = start.baseOffset + dx;
    const damped =
      raw < -108 ? -108 + (raw + 108) * 0.4 : Math.min(0, raw);
    setSwipeX(Math.max(-190, damped));
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (!touchStartRef.current) return;
    touchStartRef.current = null;
    if (!swiping) return;

    e.stopPropagation();
    setSwiping(false);

    if (swipeX <= -138) {
      triggerDelete();
    } else if (swipeX <= -52) {
      setSwipeX(-88);
    } else {
      setSwipeX(0);
    }
  }

  const showDeleteBg = swipeX < -2 || removing;
  const revealWidth = Math.max(88, Math.min(160, Math.abs(swipeX)));

  return (
    <div
      ref={setNodeRef}
      style={{
        ...outerStyle,
        opacity: removing ? 0 : outerStyle.opacity,
        transition: removing
          ? 'opacity 180ms ease-out'
          : outerStyle.transition,
      }}
      className="relative overflow-hidden rounded-2xl"
    >
      {/* Revealed Delete action — only visible while swiping so zero red bleed at rest */}
      {showDeleteBg && (
        <div className="absolute inset-0 flex items-center justify-end rounded-2xl bg-rose-500 text-white">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerDelete();
            }}
            style={{ width: `${revealWidth}px` }}
            className="flex h-full flex-col items-center justify-center gap-1 px-2 text-xs font-bold active:scale-95"
            aria-label={`Delete ${stop.title}`}
          >
            <Trash2 className="h-5 w-5" />
            <span className="leading-none">{t.swipeToDelete}</span>
          </button>
        </div>
      )}

      {/* Foreground swipeable card */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={() => {
          if (didSwipeRef.current) {
            didSwipeRef.current = false;
            return;
          }
          if (swipeX < 0) {
            setSwipeX(0);
            return;
          }
          onSelect();
        }}
        style={{
          transform: `translate3d(${swipeX}px, 0, 0)`,
          transition: swiping
            ? 'none'
            : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`pop-card group relative flex items-start gap-3 rounded-2xl border-2 p-3.5 cursor-pointer will-change-transform ${
          selected
            ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-400/30 dark:border-sky-400 dark:bg-sky-950/90'
            : 'border-slate-200 bg-white hover:border-sky-300 dark:border-slate-700/90 dark:bg-slate-900 dark:hover:border-slate-600'
        }`}
      >
        {/* Numbered marker + drag handle */}
        <div className="flex flex-col items-center gap-1.5 pt-0.5">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-sm dark:border-slate-900"
            style={{ backgroundColor: dayColor }}
          >
            {index + 1}
          </div>
          <button
            type="button"
            {...attributes}
            {...listeners}
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className="cursor-grab touch-none rounded-lg p-0.5 text-slate-300 hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing dark:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            aria-label="Drag to reorder stop"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        </div>

        {/* Main content */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {stop.startTime ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Clock className="h-3.5 w-3.5 text-sky-500" />
                {stop.startTime}
                {endTime ? `–${endTime}` : ''}
                {stop.durationMinutes ? (
                  <span className="font-medium text-slate-500 dark:text-slate-400">
                    ({formatDuration(stop.durationMinutes, lang)})
                  </span>
                ) : (
                  <span className="font-medium italic text-slate-400 dark:text-slate-500">
                    ({t.flexibleTime})
                  </span>
                )}
              </span>
            ) : (
              <span className="text-xs italic text-slate-400">{t.flexibleTime}</span>
            )}

            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${cat.bg} ${cat.text} ${cat.border}`}
            >
              {t.categories[stop.category] ?? t.categories.other}
            </span>

            <StopWeatherPill hourly={hourlyWeather} tempUnit={tempUnit} t={t} />

            {addedByProfile && (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                title={t.addedByLabel(addedByProfile.username)}
              >
                <UserAvatar profile={addedByProfile} size="xs" />
              </span>
            )}
          </div>

          <h3 className="font-display mt-1 text-[15px] font-semibold leading-snug text-slate-900 dark:text-slate-100">
            {stop.title}
          </h3>

          {stop.address && !selected && (
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500 dark:text-slate-400">
              <MapPin className="h-3 w-3 shrink-0 text-teal-500" />
              <span className="truncate">{stop.address}</span>
            </p>
          )}

          {stop.notes && (
            <p className="mt-1.5 rounded-xl bg-sky-50/80 px-2.5 py-1.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
              {stop.notes}
            </p>
          )}

          <AnimatePresence initial={false}>
            {selected && (
              <motion.div
                key="stop-gmaps-spring"
                initial={{ opacity: 0, height: 0, y: -6, scale: 0.94 }}
                animate={{ opacity: 1, height: 'auto', y: 0, scale: 1 }}
                exit={{ opacity: 0, height: 0, y: -4, scale: 0.94 }}
                transition={{
                  type: 'spring',
                  stiffness: 420,
                  damping: 26,
                  mass: 0.8,
                }}
                className="overflow-hidden"
              >
                <div className="mt-2 space-y-2 border-t border-sky-200/80 pt-2 dark:border-sky-800/60">
                  {formatFullAddress(stop.address, stop.city, stop.country) && (
                    <p className="flex items-start gap-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-500" />
                      <span className="break-words">
                        {formatFullAddress(
                          stop.address,
                          stop.city,
                          stop.country
                        )}
                      </span>
                    </p>
                  )}
                  <motion.a
                    href={buildGoogleMapsUrl(
                      stop.title,
                      formatFullAddress(stop.address, stop.city, stop.country),
                      stop.lat,
                      stop.lng
                    )}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    initial={{ opacity: 0, scale: 0.85, y: 6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{
                      type: 'spring',
                      stiffness: 480,
                      damping: 22,
                    }}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.94 }}
                    className="pop-btn inline-flex items-center gap-1.5 rounded-xl border-2 border-sky-600 bg-sky-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-400"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {t.openInGoogleMaps}
                  </motion.a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Actions */}
        {canEdit && (
          <div
            className="flex shrink-0 flex-col gap-1 opacity-75 transition group-hover:opacity-100"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onEdit}
              className="rounded-xl p-1.5 text-slate-500 hover:bg-sky-50 hover:text-sky-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-sky-300"
              aria-label={`Edit ${stop.title}`}
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={triggerDelete}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
              aria-label={`Delete ${stop.title}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
