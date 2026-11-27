import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  BedDouble,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  MapPinPlus,
  Plus,
} from 'lucide-react';
import type { Language, Translations } from '../i18n/translations';
import {
  buildGoogleMapsUrl,
  formatFullAddress,
} from '../services/restaurantLookup';
import { getHourlyWeatherForTime } from '../services/weather';
import type {
  CachedWeather,
  ComputedLeg,
  Stay,
  Stop,
  TransportMode,
  UserProfile,
} from '../types/trip';
import { formatLongDate, getLegColor } from '../utils/format';
import { StopCard } from './StopCard';
import { TransitConnector } from './TransitConnector';
import { DayWeatherBanner } from './WeatherBadge';

interface TimelinePanelProps {
  dayIndex: number;
  totalDays: number;
  dayDate: string;
  dayColor: string;
  slideDirection: 'left' | 'right' | null;
  cityLabel?: string;
  weather?: CachedWeather | null;
  weatherLoading: boolean;
  morningStay?: Stay | null;
  eveningStay?: Stay | null;
  stops: Stop[];
  legs: ComputedLeg[];
  selectedStopId: string | null;
  profilesMap?: Map<string, UserProfile>;
  canEdit?: boolean;
  tempUnit: 'C' | 'F';
  distUnit: 'km' | 'mi';
  lang: Language;
  t: Translations;
  onAddStop: () => void;
  onEditStop: (stop: Stop) => void;
  onDeleteStop: (stopId: string) => void;
  onSelectStop: (stopId: string) => void;
  onReorderStops: (orderedIds: string[]) => void;
  onOpenStays: () => void;
  onPrevDay: () => void;
  onNextDay: () => void;
  onSaveLegOverride: (
    leg: ComputedLeg,
    mode: TransportMode,
    customDurationMinutes?: number,
    note?: string
  ) => void;
}

const albumVariants = {
  enter: (dir: 'left' | 'right' | null) => ({
    x: dir === 'right' ? '100%' : dir === 'left' ? '-100%' : 0,
    opacity: dir ? 0.5 : 1,
    scale: dir ? 0.96 : 1,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (dir: 'left' | 'right' | null) => ({
    x: dir === 'right' ? '-100%' : dir === 'left' ? '100%' : 0,
    opacity: 0.35,
    scale: 0.96,
  }),
};

export function TimelinePanel({
  dayIndex,
  totalDays,
  dayDate,
  dayColor,
  slideDirection,
  cityLabel,
  weather,
  weatherLoading,
  morningStay,
  eveningStay,
  stops,
  legs,
  selectedStopId,
  profilesMap,
  canEdit = true,
  tempUnit,
  distUnit,
  lang,
  t,
  onAddStop,
  onEditStop,
  onDeleteStop,
  onSelectStop,
  onReorderStops,
  onOpenStays,
  onPrevDay,
  onNextDay,
  onSaveLegOverride,
}: TimelinePanelProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Live photo-album horizontal drag tracking
  const [dragX, setDragX] = useState(0);
  const [draggingDay, setDraggingDay] = useState(false);
  const [expandedStay, setExpandedStay] = useState<'morning' | 'evening' | null>(
    null
  );
  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  function handleTimelineTouchStart(e: React.TouchEvent) {
    if (e.touches.length !== 1) return;
    swipeStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now(),
    };
  }

  function handleTimelineTouchMove(e: React.TouchEvent) {
    const start = swipeStartRef.current;
    if (!start || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - start.x;
    const dy = e.touches[0].clientY - start.y;

    if (!draggingDay) {
      if (Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        setDraggingDay(true);
      } else {
        return;
      }
    }

    // Rubber-band resistance at first/last day boundaries
    const atStart = dayIndex === 0 && dx > 0;
    const atEnd = dayIndex === totalDays - 1 && dx < 0;
    const factor = atStart || atEnd ? 0.22 : 0.72;
    setDragX(dx * factor);
  }

  function handleTimelineTouchEnd(e: React.TouchEvent) {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || !draggingDay) {
      setDragX(0);
      setDraggingDay(false);
      return;
    }

    const dx = e.changedTouches[0].clientX - start.x;
    const elapsed = Math.max(1, Date.now() - start.time);
    const velocity = Math.abs(dx) / elapsed;
    const shouldSwitch = Math.abs(dx) > 72 || (Math.abs(dx) > 36 && velocity > 0.35);

    setDragX(0);
    setDraggingDay(false);

    if (shouldSwitch) {
      if (dx < 0 && dayIndex < totalDays - 1) {
        onNextDay();
      } else if (dx > 0 && dayIndex > 0) {
        onPrevDay();
      }
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = stops.findIndex((s) => s.id === active.id);
    const newIndex = stops.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const next = [...stops];
    const [moved] = next.splice(oldIndex, 1);
    next.splice(newIndex, 0, moved);
    onReorderStops(next.map((s) => s.id));
  }

  const findLegWithColor = (fromId: string, toId: string) => {
    const idx = legs.findIndex((l) => l.from.id === fromId && l.to.id === toId);
    if (idx === -1) return null;
    return { leg: legs[idx], legNumber: idx + 1, color: getLegColor(idx) };
  };

  const morningLegInfo =
    morningStay && stops.length > 0
      ? findLegWithColor(`stay-start:${morningStay.id}:${dayDate}`, stops[0].id)
      : null;

  const eveningLegInfo =
    eveningStay && stops.length > 0
      ? findLegWithColor(
          stops[stops.length - 1].id,
          `stay-end:${eveningStay.id}:${dayDate}`
        )
      : null;

  return (
    <div
      onTouchStart={handleTimelineTouchStart}
      onTouchMove={handleTimelineTouchMove}
      onTouchEnd={handleTimelineTouchEnd}
      className="thin-scrollbar relative flex-1 overflow-x-hidden overflow-y-auto px-4 pb-24 pt-4 lg:pb-8"
    >
      {/* Album-style live edge peek indicator while dragging */}
      {draggingDay && dragX > 24 && dayIndex > 0 && (
        <div className="pointer-events-none fixed left-3 top-1/2 z-40 -translate-y-1/2 rounded-full border-2 border-sky-400 bg-sky-500/95 px-3 py-1.5 text-xs font-bold text-white shadow-lg">
          <span className="inline-flex items-center gap-1">
            <ChevronLeft className="h-4 w-4" />
            {t.dayLabel(dayIndex)}
          </span>
        </div>
      )}
      {draggingDay && dragX < -24 && dayIndex < totalDays - 1 && (
        <div className="pointer-events-none fixed right-3 top-1/2 z-40 -translate-y-1/2 rounded-full border-2 border-sky-400 bg-sky-500/95 px-3 py-1.5 text-xs font-bold text-white shadow-lg">
          <span className="inline-flex items-center gap-1">
            {t.dayLabel(dayIndex + 2)}
            <ChevronRight className="h-4 w-4" />
          </span>
        </div>
      )}

      <AnimatePresence mode="popLayout" custom={slideDirection} initial={false}>
        <motion.div
          key={dayDate}
          custom={slideDirection}
          variants={albumVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        >
          <div
            style={{
              transform: draggingDay ? `translate3d(${dragX}px, 0, 0)` : undefined,
              transition: draggingDay ? 'none' : 'transform 220ms ease-out',
            }}
          >
            {/* Day Header */}
            <div className="mb-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-3 w-3 rounded-full border-2 border-white shadow-xs dark:border-slate-900"
                      style={{ backgroundColor: dayColor }}
                    />
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                      {t.dayLabel(dayIndex + 1)}
                      {cityLabel ? ` · ${cityLabel}` : ''}
                    </h2>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {formatLongDate(dayDate, lang)}
                  </p>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={onAddStop}
                  className="pop-btn inline-flex shrink-0 items-center gap-1.5 rounded-2xl border-2 border-indigo-700 bg-indigo-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-400 dark:border-indigo-400 dark:bg-indigo-500 dark:text-white"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.8} />
                  {t.addStop}
                </motion.button>
              </div>

              <DayWeatherBanner
                weather={weather}
                tempUnit={tempUnit}
                loading={weatherLoading}
                t={t}
              />
            </div>

            {/* Morning Stay anchor */}
            {morningStay ? (
              <div
                onClick={() =>
                  setExpandedStay((prev) =>
                    prev === 'morning' ? null : 'morning'
                  )
                }
                className={`pop-card mb-1 cursor-pointer rounded-2xl border-2 px-3.5 py-2.5 text-xs transition ${
                  expandedStay === 'morning'
                    ? 'border-emerald-400 bg-emerald-50 ring-2 ring-emerald-300/40 dark:border-emerald-500 dark:bg-emerald-950/50'
                    : 'border-emerald-200 bg-emerald-50/80 hover:border-emerald-300 dark:border-emerald-900/60 dark:bg-emerald-950/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-700 bg-emerald-500 text-white">
                      <BedDouble className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                        {t.departingStay}
                      </span>
                      <div className="truncate font-bold text-slate-800 dark:text-slate-100">
                        {morningStay.name}
                      </div>
                    </div>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenStays();
                    }}
                    className="shrink-0 rounded-xl bg-white/90 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-white dark:bg-slate-800 dark:text-emerald-300"
                  >
                    {t.manage}
                  </motion.button>
                </div>

                <AnimatePresence initial={false}>
                  {expandedStay === 'morning' && (
                    <motion.div
                      key="morning-stay-gmaps"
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
                      <div className="mt-2 space-y-2 border-t border-emerald-200/80 pt-2 dark:border-emerald-800/60">
                        {formatFullAddress(
                          morningStay.address,
                          morningStay.city,
                          morningStay.country
                        ) && (
                          <p className="flex items-start gap-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span className="break-words">
                              {formatFullAddress(
                                morningStay.address,
                                morningStay.city,
                                morningStay.country
                              )}
                            </span>
                          </p>
                        )}
                        <motion.a
                          href={buildGoogleMapsUrl(
                            morningStay.name,
                            formatFullAddress(
                              morningStay.address,
                              morningStay.city,
                              morningStay.country
                            ),
                            morningStay.lat,
                            morningStay.lng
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
            ) : (
              <button
                type="button"
                onClick={onOpenStays}
                className="mb-3 flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-300 py-2.5 text-xs font-semibold text-slate-500 transition hover:border-emerald-400 hover:bg-emerald-50/50 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
              >
                <BedDouble className="h-3.5 w-3.5" />
                {t.setStayPrompt}
              </button>
            )}

            {morningLegInfo && (
              <TransitConnector
                leg={morningLegInfo.leg}
                legNumber={morningLegInfo.legNumber}
                legColor={morningLegInfo.color}
                distUnit={distUnit}
                lang={lang}
                t={t}
                onSaveOverride={onSaveLegOverride}
              />
            )}

            {/* Stops list */}
            {stops.length === 0 ? (
              <div className="pop-card my-6 flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-300 bg-white/80 px-6 py-10 text-center dark:border-slate-700 dark:bg-slate-900/50">
                <MapPinPlus className="h-9 w-9 text-sky-500" />
                <h3 className="font-display mt-3 text-base font-bold text-slate-800 dark:text-slate-100">
                  {t.noStopsTitle(dayIndex + 1)}
                </h3>
                <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                  {t.noStopsSubtitle}
                </p>
                <button
                  type="button"
                  onClick={onAddStop}
                  className="pop-btn mt-4 inline-flex items-center gap-1.5 rounded-2xl border-2 border-indigo-700 bg-indigo-500 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-400"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.8} /> {t.addFirstStop}
                </button>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={stops.map((s) => s.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div>
                    {stops.map((stop, idx) => {
                      const nextStop = stops[idx + 1];
                      const legInfo = nextStop
                        ? findLegWithColor(stop.id, nextStop.id)
                        : null;

                      return (
                        <div key={stop.id}>
                          <StopCard
                            stop={stop}
                            index={idx}
                            dayColor={dayColor}
                            selected={stop.id === selectedStopId}
                            hourlyWeather={getHourlyWeatherForTime(
                              weather,
                              stop.startTime
                            )}
                            addedByProfile={
                              stop.addedByUid
                                ? profilesMap?.get(stop.addedByUid)
                                : undefined
                            }
                            canEdit={canEdit}
                            tempUnit={tempUnit}
                            lang={lang}
                            t={t}
                            onSelect={() => onSelectStop(stop.id)}
                            onEdit={() => onEditStop(stop)}
                            onDelete={() => onDeleteStop(stop.id)}
                          />
                          {legInfo && (
                            <TransitConnector
                              leg={legInfo.leg}
                              legNumber={legInfo.legNumber}
                              legColor={legInfo.color}
                              distUnit={distUnit}
                              lang={lang}
                              t={t}
                              onSaveOverride={onSaveLegOverride}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </SortableContext>
              </DndContext>
            )}

            {/* Evening Stay return */}
            {eveningLegInfo && (
              <TransitConnector
                leg={eveningLegInfo.leg}
                legNumber={eveningLegInfo.legNumber}
                legColor={eveningLegInfo.color}
                distUnit={distUnit}
                lang={lang}
                t={t}
                onSaveOverride={onSaveLegOverride}
              />
            )}

            {eveningStay && stops.length > 0 && (
              <div
                onClick={() =>
                  setExpandedStay((prev) =>
                    prev === 'evening' ? null : 'evening'
                  )
                }
                className={`pop-card mt-1 cursor-pointer rounded-2xl border-2 px-3.5 py-2.5 text-xs transition ${
                  expandedStay === 'evening'
                    ? 'border-emerald-400 bg-emerald-50 ring-2 ring-emerald-300/40 dark:border-emerald-500 dark:bg-emerald-950/50'
                    : 'border-emerald-200 bg-emerald-50/80 hover:border-emerald-300 dark:border-emerald-900/60 dark:bg-emerald-950/30'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-700 bg-emerald-500 text-white">
                    <BedDouble className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                      {t.tonightsStay}
                    </span>
                    <div className="truncate font-bold text-slate-800 dark:text-slate-100">
                      {eveningStay.name}
                    </div>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {expandedStay === 'evening' && (
                    <motion.div
                      key="evening-stay-gmaps"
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
                      <div className="mt-2 space-y-2 border-t border-emerald-200/80 pt-2 dark:border-emerald-800/60">
                        {formatFullAddress(
                          eveningStay.address,
                          eveningStay.city,
                          eveningStay.country
                        ) && (
                          <p className="flex items-start gap-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span className="break-words">
                              {formatFullAddress(
                                eveningStay.address,
                                eveningStay.city,
                                eveningStay.country
                              )}
                            </span>
                          </p>
                        )}
                        <motion.a
                          href={buildGoogleMapsUrl(
                            eveningStay.name,
                            formatFullAddress(
                              eveningStay.address,
                              eveningStay.city,
                              eveningStay.country
                            ),
                            eveningStay.lat,
                            eveningStay.lng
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
            )}

            <p className="mt-6 text-center text-[11px] text-slate-400 lg:hidden">
              {t.swipeDaysHint}
            </p>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
