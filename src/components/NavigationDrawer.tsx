import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  Cloud,
  Compass,
  Download,
  Globe,
  HelpCircle,
  Home,
  LogIn,
  Moon,
  Pencil,
  Plus,
  Settings,
  Sparkles,
  Sun,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import type { Language, Translations } from '../i18n/translations';
import type { Trip, UserProfile, UserSettings } from '../types/trip';
import { formatShortDate } from '../utils/format';
import { renderTripCover } from './TripsHome';
import { UserAvatar } from './UserAvatar';

interface NavigationDrawerProps {
  open: boolean;
  viewMode: 'home' | 'trip';
  trips: Trip[];
  activeTrip: Trip | null;
  userProfile: UserProfile | null;
  settings: UserSettings;
  lang: Language;
  t: Translations;
  onClose: () => void;
  onGoHome: () => void;
  onSelectTrip: (tripId: string) => void;
  onNewTrip: () => void;
  onJoinTrip: () => void;
  onSignIn: () => void;
  onOpenProfile: () => void;
  onOpenTutorial: () => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onExportTrip: () => void;
  onImportTrip: (file: File) => void;
  onLoadSampleTrip: () => void;
}

export function NavigationDrawer({
  open,
  viewMode,
  trips,
  activeTrip,
  userProfile,
  settings,
  lang,
  t,
  onClose,
  onGoHome,
  onSelectTrip,
  onNewTrip,
  onJoinTrip,
  onSignIn,
  onOpenProfile,
  onOpenTutorial,
  onUpdateSettings,
  onExportTrip,
  onImportTrip,
  onLoadSampleTrip,
}: NavigationDrawerProps) {
  const [settingsExpanded, setSettingsExpanded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[1300] flex">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/45"
          />

          {/* Slide-out Drawer */}
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="relative z-10 flex h-full w-[300px] max-w-[85vw] flex-col border-r-2 border-slate-200 bg-[#fdfbf7] pt-[env(safe-area-inset-top)] shadow-2xl will-change-transform dark:border-slate-800 dark:bg-[#171923]"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b-2 border-slate-200/80 px-4 py-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="pop-card flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-sky-700 bg-sky-500 text-white">
                  <Compass className="h-5 w-5" strokeWidth={2.4} />
                </div>
                <span className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  {t.appName}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label={t.cancel}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="thin-scrollbar flex-1 space-y-4 overflow-y-auto p-3.5">
              {/* Account / Profile Card */}
              {userProfile ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfile();
                  }}
                  className="pop-card flex w-full items-center gap-2.5 rounded-2xl border-2 border-sky-200 bg-sky-50/70 p-2.5 text-left transition hover:border-sky-400 dark:border-sky-900 dark:bg-sky-950/40"
                >
                  <UserAvatar profile={userProfile} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                      {userProfile.username}
                    </div>
                    <div className="truncate text-[10px] font-medium text-sky-600 dark:text-sky-400">
                      {t.editProfile}
                    </div>
                  </div>
                  <Pencil className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              ) : (
                <div className="rounded-2xl border-2 border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-2 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {t.guestMode}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSignIn();
                    }}
                    className="pop-btn flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-sky-700 bg-sky-500 px-3 py-2 text-xs font-bold text-white hover:bg-sky-400"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    {t.signInGoogle}
                  </button>
                </div>
              )}

              {/* Primary Navigation */}
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onGoHome();
                    onClose();
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-2xl border-2 px-3 py-2.5 text-left text-xs font-bold transition ${
                    viewMode === 'home'
                      ? 'border-sky-500 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-transparent text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <Home className="h-4 w-4 text-sky-500" />
                  {t.home}
                </button>

                <div className="grid grid-cols-2 gap-1.5">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                    onClick={() => {
                      onClose();
                      onNewTrip();
                    }}
                    className="pop-btn flex items-center justify-center gap-1 rounded-2xl border-2 border-sky-700 bg-sky-500 px-2.5 py-2.5 text-xs font-bold text-white hover:bg-sky-400"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.8} />
                    {t.newTrip}
                  </motion.button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onJoinTrip();
                    }}
                    className="pop-card flex items-center justify-center gap-1 rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-2.5 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    {t.joinTripBtn}
                  </button>
                </div>
              </div>

              {/* Trips List */}
              <div>
                <div className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t.yourTrips} ({trips.length})
                </div>
                {trips.length === 0 ? (
                  <p className="rounded-2xl border-2 border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-400 dark:border-slate-800">
                    {t.noTripsYet}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {trips.map((trip) => {
                      const isActive =
                        viewMode === 'trip' && activeTrip?.id === trip.id;
                      return (
                        <button
                          key={trip.id}
                          type="button"
                          onClick={() => {
                            onSelectTrip(trip.id);
                            onClose();
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-2xl border-2 p-2 text-left transition ${
                            isActive
                              ? 'border-sky-500 bg-sky-50/90 dark:border-sky-500 dark:bg-sky-950/50'
                              : 'border-slate-200/80 bg-white hover:border-sky-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                            {renderTripCover(
                              trip.coverImage,
                              trip.title,
                              trip.coverPosition
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                                {trip.title}
                              </span>
                              {trip.isCloud && (
                                <Cloud className="h-3 w-3 shrink-0 text-sky-500" />
                              )}
                            </div>
                            <div className="truncate text-[10px] font-medium text-slate-500 dark:text-slate-400">
                              {formatShortDate(trip.startDate, lang)}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Quick Language + How to Use */}
              <div className="space-y-1.5 border-t-2 border-slate-200/80 pt-3 dark:border-slate-800">
                <div className="flex items-center justify-between rounded-2xl px-2 py-1.5 text-xs">
                  <span className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
                    <Globe className="h-4 w-4 text-sky-500" />
                    {t.language}
                  </span>
                  <div className="inline-flex rounded-xl border-2 border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
                    {(
                      [
                        { id: 'en', label: 'EN' },
                        { id: 'zh-TW', label: '繁中' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ lang: opt.id })}
                        className={`rounded-lg px-2.5 py-0.5 text-[11px] font-bold transition ${
                          settings.lang === opt.id
                            ? 'bg-sky-500 text-white'
                            : 'text-slate-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTutorial();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <HelpCircle className="h-4 w-4 text-indigo-500" />
                  {t.tutorialBtn}
                </button>

                {/* Spring-animated Settings Accordion */}
                <div className="overflow-hidden rounded-2xl border-2 border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setSettingsExpanded((v) => !v)}
                    className="flex w-full items-center justify-between px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    <span className="inline-flex items-center gap-2">
                      <motion.span
                        animate={{ rotate: settingsExpanded ? 120 : 0 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                        className="inline-flex"
                      >
                        <Settings className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                      </motion.span>
                      {t.settings}
                    </span>
                    <motion.span
                      animate={{ rotate: settingsExpanded ? 180 : 0 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                      className="inline-flex text-slate-400"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </motion.span>
                  </motion.button>

                  <AnimatePresence initial={false}>
                    {settingsExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                        className="overflow-hidden border-t-2 border-slate-100 dark:border-slate-800"
                      >
                        <div className="space-y-3 p-3 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-600 dark:text-slate-300">
                              {t.appearance}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateSettings({
                                  theme: settings.theme === 'dark' ? 'light' : 'dark',
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-xl border-2 border-slate-200 bg-slate-50 px-2.5 py-1 font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              {settings.theme === 'dark' ? (
                                <>
                                  <Sun className="h-3.5 w-3.5 text-amber-400" /> {t.light}
                                </>
                              ) : (
                                <>
                                  <Moon className="h-3.5 w-3.5 text-indigo-500" /> {t.dark}
                                </>
                              )}
                            </button>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-600 dark:text-slate-300">
                              {t.temperature}
                            </span>
                            <div className="inline-flex rounded-xl border-2 border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                              {(['C', 'F'] as const).map((u) => (
                                <button
                                  key={u}
                                  type="button"
                                  onClick={() => onUpdateSettings({ tempUnit: u })}
                                  className={`rounded-lg px-2 py-0.5 font-bold ${
                                    settings.tempUnit === u
                                      ? 'bg-sky-500 text-white'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  °{u}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-600 dark:text-slate-300">
                              {t.distance}
                            </span>
                            <div className="inline-flex rounded-xl border-2 border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                              {(['km', 'mi'] as const).map((u) => (
                                <button
                                  key={u}
                                  type="button"
                                  onClick={() => onUpdateSettings({ distUnit: u })}
                                  className={`rounded-lg px-2 py-0.5 font-bold ${
                                    settings.distUnit === u
                                      ? 'bg-sky-500 text-white'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  {u}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-1 border-t border-slate-100 pt-2 dark:border-slate-800">
                            {activeTrip && (
                              <button
                                type="button"
                                onClick={() => {
                                  onExportTrip();
                                  onClose();
                                }}
                                className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left font-semibold text-slate-700 hover:bg-sky-50 dark:text-slate-200 dark:hover:bg-slate-800"
                              >
                                <Download className="h-3.5 w-3.5 text-sky-500" />
                                {t.exportTripJson}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left font-semibold text-slate-700 hover:bg-sky-50 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Upload className="h-3.5 w-3.5 text-emerald-500" />
                              {t.importTripJson}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onLoadSampleTrip();
                                onClose();
                              }}
                              className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left font-semibold text-slate-700 hover:bg-emerald-50 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                              {t.loadSampleTrip}
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportTrip(file);
                  e.target.value = '';
                  onClose();
                }
              }}
            />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
