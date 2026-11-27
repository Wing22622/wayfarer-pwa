import { motion } from 'motion/react';
import {
  BedDouble,
  Compass,
  Menu,
  Share2,
  Utensils,
  WifiOff,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { Trip } from '../types/trip';

interface HeaderProps {
  viewMode: 'home' | 'trip';
  activeTrip: Trip | null;
  t: Translations;
  isOffline: boolean;
  staysCount: number;
  restaurantsCount: number;
  onOpenDrawer: () => void;
  onEditTrip: () => void;
  onOpenStays: () => void;
  onOpenRestaurants: () => void;
  onOpenShare: () => void;
}

export function Header({
  viewMode,
  activeTrip,
  t,
  isOffline,
  staysCount,
  restaurantsCount,
  onOpenDrawer,
  onEditTrip,
  onOpenStays,
  onOpenRestaurants,
  onOpenShare,
}: HeaderProps) {
  return (
    <header className="relative z-[1000] shrink-0 border-b-2 border-slate-200/90 bg-[#fdfbf7] pt-[calc(env(safe-area-inset-top)+10px)] pb-1 dark:border-slate-800 dark:bg-[#171923]">
      <div className="flex h-14 items-center justify-between gap-2 px-3 sm:px-4">
        {/* Left: Hamburger menu + Brand or Active Trip bubble pill */}
        <div className="flex min-w-0 items-center gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onOpenDrawer}
            className="pop-card flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border-2 border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            aria-label={t.menu}
            title={t.menu}
          >
            <Menu className="h-5 w-5" />
          </motion.button>

          {viewMode === 'trip' && activeTrip ? (
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24 }}
              onClick={onEditTrip}
              className="pop-card inline-flex min-w-0 max-w-[44vw] items-center gap-1.5 rounded-full border-2 border-sky-200 bg-sky-50 px-3 py-1.5 text-left transition hover:border-sky-400 hover:bg-sky-100 sm:max-w-xs dark:border-sky-800 dark:bg-sky-950/70 dark:hover:border-sky-600"
              title={t.editTripDetails}
              aria-label={t.editTripDetails}
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-sky-500" />
              <span className="font-display truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                {activeTrip.title}
              </span>
            </motion.button>
          ) : (
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-sky-700 bg-sky-500 text-white">
                <Compass className="h-4 w-4" strokeWidth={2.4} />
              </div>
              <span className="font-display truncate text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {t.appName}
              </span>
            </div>
          )}
        </div>

        {/* Right: Contextual actions (Share + Food Wishlist + Stays) */}
        <div className="flex shrink-0 items-center gap-1.5">
          {isOffline && (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-sky-300 bg-sky-100 px-2 py-1 text-[11px] font-bold text-sky-800 dark:border-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
              <WifiOff className="h-3 w-3" />
              <span className="hidden sm:inline">{t.offline}</span>
            </span>
          )}

          {viewMode === 'trip' && activeTrip && (
            <>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onOpenShare}
                className="pop-card inline-flex items-center gap-1 rounded-2xl border-2 border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-700 transition hover:border-sky-400 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200 dark:hover:bg-sky-900/60"
                title={t.shareTripTitle}
                aria-label={t.shareTripTitle}
              >
                <Share2 className="h-3.5 w-3.5 text-sky-500" />
                {activeTrip.isCloud &&
                  activeTrip.memberUids &&
                  activeTrip.memberUids.length > 1 && (
                    <span className="rounded-full bg-sky-200/80 px-1.5 py-0.2 text-[10px] font-bold text-sky-900 dark:bg-sky-900 dark:text-sky-200">
                      {activeTrip.memberUids.length}
                    </span>
                  )}
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onOpenRestaurants}
                className="pop-card inline-flex items-center gap-1 rounded-2xl border-2 border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition hover:border-rose-400 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200 dark:hover:bg-rose-900/60"
                title={t.foodWishlist}
              >
                <Utensils className="h-3.5 w-3.5 text-rose-500" />
                <span className="hidden sm:inline">{t.foodMapToggle}</span>
                {restaurantsCount > 0 && (
                  <span className="rounded-full bg-rose-200/80 px-1.5 py-0.2 text-[10px] font-bold text-rose-900 dark:bg-rose-900 dark:text-rose-200">
                    {restaurantsCount}
                  </span>
                )}
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onOpenStays}
                className="pop-card inline-flex items-center gap-1 rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 transition hover:border-emerald-400 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                title={t.stays}
              >
                <BedDouble className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden sm:inline">{t.stays}</span>
                <span className="rounded-full bg-emerald-200/80 px-1.5 py-0.2 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200">
                  {staysCount}
                </span>
              </motion.button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
