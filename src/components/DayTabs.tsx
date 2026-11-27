import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { MoreVertical, Plus, Trash2 } from 'lucide-react';
import type { Language, Translations } from '../i18n/translations';
import { describeWeatherCode } from '../services/weather';
import type { CachedWeather } from '../types/trip';
import { formatShortDate, formatTempShort, getDayColor } from '../utils/format';
import { WeatherIcon } from './WeatherBadge';

interface DayTabsProps {
  days: string[];
  selectedDay: string;
  dayCityMap: Map<string, string>;
  dayWeatherMap: Map<string, CachedWeather>;
  dayStopCounts: Map<string, number>;
  tempUnit: 'C' | 'F';
  lang: Language;
  t: Translations;
  onSelectDay: (day: string) => void;
  onAddDay: () => void;
  onDeleteDay: (day: string, dayNumber: number) => void;
  onReorderDays: (oldIndex: number, newIndex: number) => void;
}

interface SortableDayTabProps {
  day: string;
  idx: number;
  active: boolean;
  canDelete: boolean;
  isConfirmTarget: boolean;
  city?: string;
  weather?: CachedWeather;
  tempUnit: 'C' | 'F';
  lang: Language;
  t: Translations;
  onSelect: () => void;
  onOpenContextMenu: (day: string, idx: number, x: number, y: number) => void;
}

function SortableDayTab({
  day,
  idx,
  active,
  canDelete,
  isConfirmTarget,
  city,
  weather,
  tempUnit,
  lang,
  t,
  onSelect,
  onOpenContextMenu,
}: SortableDayTabProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: day });

  const longPressTimerRef = useRef<number | null>(null);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : isConfirmTarget ? 0 : 1,
  };

  const color = getDayColor(idx);
  const wDesc = weather ? describeWeatherCode(weather.weatherCode) : null;

  function clearLongPress() {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layoutId={isConfirmTarget ? undefined : `day-tab-morph-${day}`}
      {...attributes}
      {...listeners}
      onContextMenu={(e) => {
        if (!canDelete) return;
        e.preventDefault();
        onOpenContextMenu(day, idx, e.clientX, e.clientY);
      }}
      onTouchStart={(e) => {
        if (!canDelete || e.touches.length !== 1) return;
        const { clientX, clientY } = e.touches[0];
        clearLongPress();
        longPressTimerRef.current = window.setTimeout(() => {
          onOpenContextMenu(day, idx, clientX, clientY);
        }, 480);
      }}
      onTouchMove={clearLongPress}
      onTouchEnd={clearLongPress}
      onTouchCancel={clearLongPress}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`pop-card group relative flex h-[56px] w-[148px] shrink-0 cursor-pointer select-none flex-col items-start justify-between rounded-2xl border-2 px-3 py-2 text-left transition ${
        active
          ? 'border-sky-600 bg-sky-500 text-white dark:border-sky-400 dark:bg-sky-500/20 dark:text-slate-100'
          : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600'
      }`}
    >
      <div className="flex w-full items-center gap-1.5">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/80"
          style={{ backgroundColor: color }}
        />
        <span className="font-display shrink-0 text-xs font-bold">
          {t.dayLabel(idx + 1)}
        </span>
        {weather && wDesc && (
          <span className="ml-auto inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold opacity-95">
            <WeatherIcon kind={wDesc.icon} className="h-3 w-3" />
            {formatTempShort(weather.tempMaxC, tempUnit)}
          </span>
        )}
        {active && canDelete && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              const rect = e.currentTarget.getBoundingClientRect();
              onOpenContextMenu(day, idx, rect.left, rect.bottom + 6);
            }}
            className={`${weather && wDesc ? 'ml-0.5' : 'ml-auto'} shrink-0 rounded-lg p-0.5 text-white/85 hover:bg-white/20 dark:text-sky-200`}
            aria-label={t.deleteDay}
            title={t.deleteDay}
          >
            <MoreVertical className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div
        title={`${formatShortDate(day, lang)}${city ? ` · ${city}` : ''}`}
        className={`w-full truncate text-[11px] font-medium ${
          active
            ? 'text-sky-100 dark:text-sky-300'
            : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        {formatShortDate(day, lang)}
        {city ? ` · ${city}` : ''}
      </div>
    </motion.div>
  );
}

export function DayTabs({
  days,
  selectedDay,
  dayCityMap,
  dayWeatherMap,
  dayStopCounts,
  tempUnit,
  lang,
  t,
  onSelectDay,
  onAddDay,
  onDeleteDay,
  onReorderDays,
}: DayTabsProps) {
  const [contextMenu, setContextMenu] = useState<{
    day: string;
    idx: number;
    x: number;
    y: number;
  } | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<{
    day: string;
    idx: number;
  } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 10 } })
  );

  // Close context menu on outside click or escape
  useEffect(() => {
    if (!contextMenu) return;
    function close() {
      setContextMenu(null);
    }
    window.addEventListener('click', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [contextMenu]);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over, delta } = event;
    const oldIndex = days.indexOf(String(active.id));
    if (oldIndex === -1) return;

    // Dragging a day tab downward (> 52px) opens the shared-element delete confirmation
    if (days.length > 1 && delta.y > 52) {
      setConfirmDelete({ day: days[oldIndex], idx: oldIndex });
      return;
    }

    if (!over || active.id === over.id) return;
    const newIndex = days.indexOf(String(over.id));
    if (newIndex !== -1 && newIndex !== oldIndex) {
      onReorderDays(oldIndex, newIndex);
    }
  }

  return (
    <>
      <div className="thin-scrollbar flex gap-2 overflow-x-auto border-b-2 border-slate-200/80 bg-white/90 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/70">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={days}
            strategy={horizontalListSortingStrategy}
          >
            {days.map((day, idx) => (
              <SortableDayTab
                key={day}
                day={day}
                idx={idx}
                active={day === selectedDay}
                canDelete={days.length > 1}
                isConfirmTarget={confirmDelete?.day === day}
                city={dayCityMap.get(day)}
                weather={dayWeatherMap.get(day)}
                tempUnit={tempUnit}
                lang={lang}
                t={t}
                onSelect={() => onSelectDay(day)}
                onOpenContextMenu={(d, i, x, y) =>
                  setContextMenu({
                    day: d,
                    idx: i,
                    x: Math.min(x, window.innerWidth - 170),
                    y: Math.min(y, window.innerHeight - 90),
                  })
                }
              />
            ))}
          </SortableContext>
        </DndContext>

        {/* Add Day button */}
        <button
          type="button"
          onClick={onAddDay}
          className="flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-dashed border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-500 transition hover:border-sky-400 hover:bg-sky-50/70 hover:text-sky-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-sky-500 dark:hover:text-sky-300"
          title={t.addDay}
        >
          <Plus className="h-4 w-4" />
          <span className="text-[11px]">{t.addDay}</span>
        </button>
      </div>

      {/* Context Menu Popover */}
      <AnimatePresence>
        {contextMenu && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -4 }}
            transition={{ type: 'spring', stiffness: 450, damping: 28 }}
            style={{ left: contextMenu.x, top: contextMenu.y }}
            onClick={(e) => e.stopPropagation()}
            className="pop-card fixed z-[1350] min-w-[152px] rounded-2xl border-2 border-slate-200 bg-white p-1.5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="px-2.5 py-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t.dayLabel(contextMenu.idx + 1)} ·{' '}
                {formatShortDate(contextMenu.day, lang)}
              </div>
              {dayCityMap.get(contextMenu.day) && (
                <div className="mt-0.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  {dayCityMap.get(contextMenu.day)}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                const target = { day: contextMenu.day, idx: contextMenu.idx };
                setContextMenu(null);
                setConfirmDelete(target);
              }}
              className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t.deleteDay}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shared-Element Delete Day Confirmation Dialog */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setConfirmDelete(null)}
            className="fixed inset-0 z-[1400] flex items-center justify-center bg-slate-950/55 p-4"
          >
            <motion.div
              layoutId={`day-tab-morph-${confirmDelete.day}`}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="pop-card w-full max-w-sm rounded-3xl border-2 border-rose-200 bg-white p-5 shadow-2xl dark:border-rose-900/70 dark:bg-slate-900"
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                  style={{ backgroundColor: getDayColor(confirmDelete.idx) }}
                >
                  <Trash2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    {t.deleteDayConfirmTitle(confirmDelete.idx + 1)}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {formatShortDate(confirmDelete.day, lang)}
                    {dayCityMap.get(confirmDelete.day)
                      ? ` · ${dayCityMap.get(confirmDelete.day)}`
                      : ''}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {t.deleteDayConfirmBody(dayStopCounts.get(confirmDelete.day) ?? 0)}
              </p>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="rounded-2xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = confirmDelete;
                    setConfirmDelete(null);
                    onDeleteDay(target.day, target.idx + 1);
                  }}
                  className="pop-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-rose-700 bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.deleteDay}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
