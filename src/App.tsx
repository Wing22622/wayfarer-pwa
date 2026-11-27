import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BedDouble,
  CheckSquare,
  List,
  Map as MapIcon,
  Plus,
  RotateCcw,
  Utensils,
} from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  db,
  ensureInitialData,
  seedSampleTrip,
} from './db/database';
import {
  ChecklistModal,
  type ChecklistDraftPayload,
} from './components/ChecklistModal';
import { DayTabs } from './components/DayTabs';
import { Header } from './components/Header';
import { JoinTripModal } from './components/JoinTripModal';
import { MapView } from './components/MapView';
import { NavigationDrawer } from './components/NavigationDrawer';
import { OnboardingTutorial } from './components/OnboardingTutorial';
import { ProfileModal } from './components/ProfileModal';
import { RestaurantsModal } from './components/RestaurantsModal';
import { ShareTripModal } from './components/ShareTripModal';
import { StayModal } from './components/StayModal';
import { StopModal } from './components/StopModal';
import { TimelinePanel } from './components/TimelinePanel';
import { TripModal } from './components/TripModal';
import { TripsHome } from './components/TripsHome';
import { getTranslations } from './i18n/translations';
import {
  bulkDeleteCloudStops,
  bulkPutCloudStops,
  createCloudTrip,
  createOrUpdateTripInvite,
  deleteCloudChecklistItem,
  deleteCloudRestaurant,
  deleteCloudStay,
  deleteCloudStop,
  deleteCloudTrip,
  ensureUserProfile,
  joinTripByInviteCode,
  putCloudChecklistItem,
  putCloudLegOverride,
  putCloudRestaurant,
  putCloudStay,
  putCloudStop,
  removeTripMember,
  revokeTripInvite,
  subscribeCloudTripSubcollections,
  subscribeUserCloudTrips,
  subscribeUserProfiles,
  toggleCloudRestaurantLike,
  updateCloudTrip,
  updateTripMemberRole,
  updateUserProfile,
  uploadLocalTripToCloud,
} from './services/cloudSync';
import { exportTripToJson, importTripFromJson } from './services/exportImport';
import {
  firebaseAuth,
  signInWithGoogle,
  signOutAccount,
} from './services/firebase';
import { computeLeg } from './services/routing';
import { getWeatherForLocationDate } from './services/weather';
import type {
  CachedWeather,
  ChecklistItem,
  ComputedLeg,
  ImagePosition,
  LegOverride,
  RoutePoint,
  SavedRestaurant,
  Stay,
  Stop,
  TransportMode,
  Trip,
  TripMemberRole,
  UserProfile,
  UserSettings,
} from './types/trip';
import { addDays, createId, getDayColor, getDaysBetween } from './utils/format';

const EMPTY_TRIPS: Trip[] = [];
const EMPTY_STAYS: Stay[] = [];
const EMPTY_STOPS: Stop[] = [];
const EMPTY_OVERRIDES: LegOverride[] = [];
const EMPTY_CHECKLIST: ChecklistItem[] = [];
const EMPTY_RESTAURANTS: SavedRestaurant[] = [];
const TUTORIAL_KEY = 'wayfarer_tutorial_seen_v1';

interface ToastState {
  message: string;
  undoStop?: Stop;
  undoChecklistItem?: ChecklistItem;
}

export function App() {
  const [ready, setReady] = useState(false);
  const [viewMode, setViewMode] = useState<'home' | 'trip'>('home');
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string>('');
  const [slideDirection, setSlideDirection] = useState<'left' | 'right' | null>(
    null
  );
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [showAllDaysOnMap, setShowAllDaysOnMap] = useState(false);
  const [mobileView, setMobileView] = useState<'schedule' | 'map'>('schedule');
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Drawer, Tutorial, Checklist & Modals
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [fabMenuOpen, setFabMenuOpen] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [restaurantsModalOpen, setRestaurantsModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [joinModalState, setJoinModalState] = useState<{
    open: boolean;
    initialCode?: string;
  }>({ open: false });
  const [focusedRestaurantId, setFocusedRestaurantId] = useState<string | null>(
    null
  );
  const [tripModalState, setTripModalState] = useState<{
    open: boolean;
    editing?: Trip | null;
  }>({ open: false });
  const [stayModalOpen, setStayModalOpen] = useState(false);
  const [stopModalState, setStopModalState] = useState<{
    open: boolean;
    editing?: Stop | null;
  }>({ open: false });
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Firebase Auth & Cloud Firestore real-time state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
  const [cloudTrips, setCloudTrips] = useState<Trip[]>(EMPTY_TRIPS);
  const [cloudStops, setCloudStops] = useState<Stop[]>(EMPTY_STOPS);
  const [cloudStays, setCloudStays] = useState<Stay[]>(EMPTY_STAYS);
  const [cloudRestaurants, setCloudRestaurants] =
    useState<SavedRestaurant[]>(EMPTY_RESTAURANTS);
  const [cloudLegOverrides, setCloudLegOverrides] =
    useState<LegOverride[]>(EMPTY_OVERRIDES);
  const [cloudChecklist, setCloudChecklist] =
    useState<ChecklistItem[]>(EMPTY_CHECKLIST);
  const [memberProfiles, setMemberProfiles] = useState<Map<string, UserProfile>>(
    () => new Map()
  );

  // Async derived data (routes & weather)
  const [computedLegs, setComputedLegs] = useState<ComputedLeg[]>([]);
  const [dayWeatherMap, setDayWeatherMap] = useState<Map<string, CachedWeather>>(
    () => new Map()
  );
  const [weatherLoading, setWeatherLoading] = useState(false);

  const showToast = useCallback(
    (message: string, undoStop?: Stop, undoChecklistItem?: ChecklistItem) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ message, undoStop, undoChecklistItem });
      toastTimerRef.current = window.setTimeout(
        () => setToast(null),
        undoStop || undoChecklistItem ? 5500 : 3200
      );
    },
    []
  );

  // Init DB + first-time tutorial check + ?join=CODE link + online/offline listeners
  useEffect(() => {
    ensureInitialData().then(() => {
      setReady(true);
      if (!localStorage.getItem(TUTORIAL_KEY)) {
        setTutorialOpen(true);
      }
    });

    const params = new URLSearchParams(window.location.search);
    const joinCode = params.get('join');
    if (joinCode && joinCode.trim()) {
      setJoinModalState({ open: true, initialCode: joinCode.trim().toUpperCase() });
      window.history.replaceState({}, '', window.location.pathname);
    }

    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Firebase Auth listener + Cloud Trips & My Profile subscriptions
  useEffect(() => {
    let unsubTrips: (() => void) | null = null;
    let unsubMyProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(firebaseAuth, (user) => {
      unsubTrips?.();
      unsubTrips = null;
      unsubMyProfile?.();
      unsubMyProfile = null;

      setFirebaseUser(user);
      if (!user) {
        setMyProfile(null);
        setCloudTrips(EMPTY_TRIPS);
        return;
      }

      ensureUserProfile(user)
        .then((prof) => setMyProfile(prof))
        .catch(() => {
          setMyProfile({
            uid: user.uid,
            username: user.displayName || 'Traveler',
            photoUrl: user.photoURL || undefined,
            email: user.email || undefined,
            updatedAt: Date.now(),
          });
        });

      unsubMyProfile = subscribeUserProfiles([user.uid], (map) => {
        const latest = map.get(user.uid);
        if (latest) setMyProfile(latest);
      });

      unsubTrips = subscribeUserCloudTrips(user.uid, (list) => {
        setCloudTrips(list);
      });
    });

    return () => {
      unsubAuth();
      unsubTrips?.();
      unsubMyProfile?.();
    };
  }, []);

  function closeTutorial() {
    localStorage.setItem(TUTORIAL_KEY, '1');
    setTutorialOpen(false);
  }

  // Reactive IndexedDB queries
  const rawSettings = useLiveQuery(
    () => db.settings.get('default'),
    [],
    DEFAULT_SETTINGS
  );
  const settings: UserSettings = {
    ...DEFAULT_SETTINGS,
    ...(rawSettings ?? {}),
    lang: rawSettings?.lang ?? 'en',
  };
  const lang = settings.lang;
  const t = useMemo(() => getTranslations(lang), [lang]);

  const localTrips = useLiveQuery(
    () => db.trips.orderBy('updatedAt').reverse().toArray(),
    [],
    EMPTY_TRIPS
  );

  // Merge cloud trips + local trips (deduplicating by id, preferring cloud)
  const trips = useMemo(() => {
    const map = new Map<string, Trip>();
    localTrips.forEach((tr) => map.set(tr.id, tr));
    cloudTrips.forEach((tr) => map.set(tr.id, tr));
    return [...map.values()].sort(
      (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)
    );
  }, [localTrips, cloudTrips]);

  const allLocalStops = useLiveQuery(() => db.stops.toArray(), [], EMPTY_STOPS);

  const stopCountsByTrip = useMemo(() => {
    const map = new Map<string, number>();
    allLocalStops.forEach((s) => {
      map.set(s.tripId, (map.get(s.tripId) ?? 0) + 1);
    });
    return map;
  }, [allLocalStops]);

  // Apply dark mode & document lang
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme, lang]);

  // If the active trip was deleted, return to Trips Home
  useEffect(() => {
    if (!ready) return;
    if (
      viewMode === 'trip' &&
      (!activeTripId || !trips.some((tr) => tr.id === activeTripId))
    ) {
      setActiveTripId(null);
      setViewMode('home');
    }
  }, [ready, trips, activeTripId, viewMode]);

  const activeTrip = useMemo(
    () => trips.find((tr) => tr.id === activeTripId) ?? null,
    [trips, activeTripId]
  );

  const isCloudActive = Boolean(activeTrip?.isCloud && firebaseUser);

  const activeUserRole: TripMemberRole = useMemo(() => {
    if (!activeTrip?.isCloud || !firebaseUser) return 'owner';
    if (activeTrip.ownerUid === firebaseUser.uid) return 'owner';
    return activeTrip.memberRoles?.[firebaseUser.uid] ?? 'viewer';
  }, [activeTrip, firebaseUser]);

  const canEditActiveTrip =
    !isCloudActive || activeUserRole === 'owner' || activeUserRole === 'editor';

  const activeTripCloudId = isCloudActive && activeTrip ? activeTrip.id : null;
  const firebaseUid = firebaseUser?.uid ?? null;
  const activeMemberUidsKey = (
    activeTrip?.memberUids ?? (firebaseUid ? [firebaseUid] : [])
  ).join(',');

  // Subscribe to active cloud trip subcollections (stable by tripId + uid)
  useEffect(() => {
    if (!activeTripCloudId || !firebaseUid) {
      setCloudStops(EMPTY_STOPS);
      setCloudStays(EMPTY_STAYS);
      setCloudRestaurants(EMPTY_RESTAURANTS);
      setCloudLegOverrides(EMPTY_OVERRIDES);
      setCloudChecklist(EMPTY_CHECKLIST);
      return;
    }

    return subscribeCloudTripSubcollections(activeTripCloudId, firebaseUid, {
      onStops: setCloudStops,
      onStays: setCloudStays,
      onRestaurants: setCloudRestaurants,
      onLegOverrides: setCloudLegOverrides,
      onChecklist: setCloudChecklist,
    });
  }, [activeTripCloudId, firebaseUid]);

  // Subscribe to member profiles (stable by memberUidsKey)
  useEffect(() => {
    if (!activeTripCloudId || !activeMemberUidsKey) {
      setMemberProfiles(new Map());
      return;
    }
    return subscribeUserProfiles(
      activeMemberUidsKey.split(',').filter(Boolean),
      setMemberProfiles
    );
  }, [activeTripCloudId, activeMemberUidsKey]);

  const localStays = useLiveQuery(
    () =>
      activeTripId && !isCloudActive
        ? db.stays.where('tripId').equals(activeTripId).sortBy('checkInDate')
        : Promise.resolve(EMPTY_STAYS),
    [activeTripId, isCloudActive],
    EMPTY_STAYS
  );

  const localStops = useLiveQuery(
    () =>
      activeTripId && !isCloudActive
        ? db.stops.where('tripId').equals(activeTripId).toArray()
        : Promise.resolve(EMPTY_STOPS),
    [activeTripId, isCloudActive],
    EMPTY_STOPS
  );

  const localLegOverrides = useLiveQuery(
    () =>
      activeTripId && !isCloudActive
        ? db.legOverrides.where('tripId').equals(activeTripId).toArray()
        : Promise.resolve(EMPTY_OVERRIDES),
    [activeTripId, isCloudActive],
    EMPTY_OVERRIDES
  );

  const localChecklist = useLiveQuery(
    () =>
      activeTripId && !isCloudActive
        ? db.checklist
            .where('tripId')
            .equals(activeTripId)
            .sortBy('createdAt')
        : Promise.resolve(EMPTY_CHECKLIST),
    [activeTripId, isCloudActive],
    EMPTY_CHECKLIST
  );

  const localRestaurants = useLiveQuery(
    () =>
      activeTripId && !isCloudActive
        ? db.restaurants
            .where('tripId')
            .equals(activeTripId)
            .sortBy('createdAt')
        : Promise.resolve(EMPTY_RESTAURANTS),
    [activeTripId, isCloudActive],
    EMPTY_RESTAURANTS
  );

  const stays = isCloudActive ? cloudStays : localStays;
  const stops = isCloudActive ? cloudStops : localStops;
  const legOverrides = isCloudActive ? cloudLegOverrides : localLegOverrides;
  const checklistItems = isCloudActive ? cloudChecklist : localChecklist;
  const restaurants = isCloudActive ? cloudRestaurants : localRestaurants;

  const days = useMemo(
    () =>
      activeTrip ? getDaysBetween(activeTrip.startDate, activeTrip.endDate) : [],
    [activeTrip]
  );

  // Keep selectedDay valid
  useEffect(() => {
    if (days.length === 0) {
      setSelectedDay('');
      return;
    }
    if (!days.includes(selectedDay)) {
      setSelectedDay(days[0]);
      setSelectedStopId(null);
    }
  }, [days, selectedDay]);

  const selectDayWithDirection = useCallback(
    (nextDay: string) => {
      const currIdx = days.indexOf(selectedDay);
      const nextIdx = days.indexOf(nextDay);
      if (currIdx !== -1 && nextIdx !== -1 && nextIdx !== currIdx) {
        setSlideDirection(nextIdx > currIdx ? 'right' : 'left');
      } else {
        setSlideDirection(null);
      }
      setSelectedDay(nextDay);
      setSelectedStopId(null);
    },
    [days, selectedDay]
  );

  const getMorningStay = useCallback(
    (day: string): Stay | null => {
      const prevStay = stays.find((s) => s.checkInDate < day && s.checkOutDate >= day);
      if (prevStay) return prevStay;
      return stays.find((s) => s.checkInDate === day) ?? null;
    },
    [stays]
  );

  const getEveningStay = useCallback(
    (day: string): Stay | null => {
      return stays.find((s) => s.checkInDate <= day && s.checkOutDate > day) ?? null;
    },
    [stays]
  );

  const stopsByDay = useMemo(() => {
    const map = new Map<string, Stop[]>();
    days.forEach((d) => map.set(d, []));
    stops.forEach((s) => {
      const list = map.get(s.dayDate);
      if (list) list.push(s);
    });
    map.forEach((list) => list.sort((a, b) => a.order - b.order));
    return map;
  }, [days, stops]);

  const { dayCityMap, dayCoordMap } = useMemo(() => {
    const cityMap = new Map<string, string>();
    const coordMap = new Map<string, { lat: number; lng: number }>();

    days.forEach((day) => {
      const dayStops = stopsByDay.get(day) ?? [];
      const mStay = getMorningStay(day);
      const eStay = getEveningStay(day);

      // Collect ordered locations across morning stay -> stops -> evening stay
      // so cross-city or cross-country days display e.g. "Tokyo → Kyoto"
      const orderedPlaces: string[] = [];
      const pushPlace = (city?: string, country?: string) => {
        const label = (city || country || '').trim();
        if (!label) return;
        const prev = orderedPlaces[orderedPlaces.length - 1];
        if (!prev || prev.toLowerCase() !== label.toLowerCase()) {
          orderedPlaces.push(label);
        }
      };

      if (mStay) pushPlace(mStay.city, mStay.country);
      dayStops.forEach((s) => pushPlace(s.city, s.country));
      if (eStay) pushPlace(eStay.city, eStay.country);

      if (orderedPlaces.length > 0) {
        const label =
          orderedPlaces.length <= 3
            ? orderedPlaces.join(' → ')
            : `${orderedPlaces[0]} → ${orderedPlaces[orderedPlaces.length - 1]}`;
        cityMap.set(day, label);
      }

      const fallbackStay = eStay ?? mStay;
      if (dayStops.length > 0) {
        coordMap.set(day, { lat: dayStops[0].lat, lng: dayStops[0].lng });
      } else if (fallbackStay) {
        coordMap.set(day, { lat: fallbackStay.lat, lng: fallbackStay.lng });
      }
    });

    return { dayCityMap: cityMap, dayCoordMap: coordMap };
  }, [days, stopsByDay, getEveningStay, getMorningStay]);

  // Fetch weather for all days in the active trip
  useEffect(() => {
    if (viewMode !== 'trip' || !activeTrip || days.length === 0) {
      setDayWeatherMap(new Map());
      return;
    }

    let cancelled = false;
    setWeatherLoading(true);

    Promise.all(
      days.map(async (day) => {
        const coord = dayCoordMap.get(day);
        if (!coord) return [day, null] as const;
        const w = await getWeatherForLocationDate(coord.lat, coord.lng, day);
        return [day, w] as const;
      })
    ).then((entries) => {
      if (cancelled) return;
      const next = new Map<string, CachedWeather>();
      entries.forEach(([d, w]) => {
        if (w) next.set(d, w);
      });
      setDayWeatherMap(next);
      setWeatherLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [viewMode, activeTrip, days, dayCoordMap]);

  // Compute routes (legs) for all days in the active trip
  useEffect(() => {
    if (viewMode !== 'trip' || !activeTrip || days.length === 0) {
      setComputedLegs([]);
      return;
    }

    let cancelled = false;
    const overrideMap = new Map(legOverrides.map((lo) => [lo.id, lo]));
    const legPairs: Array<{ from: RoutePoint; to: RoutePoint }> = [];

    days.forEach((day) => {
      const dayStops = stopsByDay.get(day) ?? [];
      if (dayStops.length === 0) return;

      const points: RoutePoint[] = [];
      const mStay = getMorningStay(day);
      const eStay = getEveningStay(day);

      if (mStay) {
        points.push({
          id: `stay-start:${mStay.id}:${day}`,
          kind: 'stay-start',
          title: mStay.name,
          lat: mStay.lat,
          lng: mStay.lng,
          dayDate: day,
        });
      }

      dayStops.forEach((s, idx) => {
        points.push({
          id: s.id,
          kind: 'stop',
          title: s.title,
          lat: s.lat,
          lng: s.lng,
          startTime: s.startTime,
          durationMinutes: s.durationMinutes,
          dayDate: day,
          orderLabel: String(idx + 1),
        });
      });

      if (eStay) {
        points.push({
          id: `stay-end:${eStay.id}:${day}`,
          kind: 'stay-end',
          title: eStay.name,
          lat: eStay.lat,
          lng: eStay.lng,
          dayDate: day,
        });
      }

      for (let i = 0; i < points.length - 1; i++) {
        legPairs.push({ from: points[i], to: points[i + 1] });
      }
    });

    Promise.all(
      legPairs.map(({ from, to }) => {
        const id = `${activeTrip.id}:${from.id}:${to.id}`;
        return computeLeg(activeTrip.id, from, to, overrideMap.get(id));
      })
    ).then((legs) => {
      if (!cancelled) setComputedLegs(legs);
    });

    return () => {
      cancelled = true;
    };
  }, [viewMode, activeTrip, days, stopsByDay, legOverrides, getMorningStay, getEveningStay]);

  // Auth, Profile & Sharing handlers
  async function handleSignIn() {
    try {
      const user = await signInWithGoogle();
      if (user) {
        const prof = await ensureUserProfile(user);
        setMyProfile(prof);
        showToast(t.toastSignedIn(prof.username));
      }
    } catch {
      showToast('Sign-in cancelled or unavailable');
    }
  }

  async function handleSignOut() {
    await signOutAccount();
    setProfileModalOpen(false);
    setShareModalOpen(false);
    showToast(t.toastSignedOut);
  }

  async function handleSaveProfile(patch: {
    username: string;
    photoUrl?: string | null;
    photoPosition?: ImagePosition | null;
  }) {
    if (!firebaseUser) return;
    await updateUserProfile(firebaseUser.uid, patch);
    showToast(t.toastProfileSaved);
  }

  async function handleUploadTripToCloud(trip: Trip) {
    if (!firebaseUser || trip.isCloud) return;
    const [tStops, tStays, tFood, tOverrides, tChecklist] = await Promise.all([
      db.stops.where('tripId').equals(trip.id).toArray(),
      db.stays.where('tripId').equals(trip.id).toArray(),
      db.restaurants.where('tripId').equals(trip.id).toArray(),
      db.legOverrides.where('tripId').equals(trip.id).toArray(),
      db.checklist.where('tripId').equals(trip.id).toArray(),
    ]);

    await uploadLocalTripToCloud(firebaseUser.uid, {
      trip,
      stops: tStops,
      stays: tStays,
      restaurants: tFood,
      legOverrides: tOverrides,
      checklist: tChecklist,
    });

    // Clean up local copy so it now lives cleanly in Cloud Firestore
    await db.transaction(
      'rw',
      [db.trips, db.stays, db.stops, db.legOverrides, db.checklist, db.restaurants],
      async () => {
        await db.trips.delete(trip.id);
        await db.stays.where('tripId').equals(trip.id).delete();
        await db.stops.where('tripId').equals(trip.id).delete();
        await db.legOverrides.where('tripId').equals(trip.id).delete();
        await db.checklist.where('tripId').equals(trip.id).delete();
        await db.restaurants.where('tripId').equals(trip.id).delete();
      }
    );

    showToast(t.toastTripUploaded);
  }

  async function handleJoinTripByCode(code: string) {
    if (!firebaseUser) return;
    const res = await joinTripByInviteCode(code, firebaseUser.uid);
    handleOpenTrip(res.tripId);
    showToast(t.toastJoinedTrip(res.tripTitle));
  }

  // CRUD handlers (Hybrid Local IndexedDB + Cloud Firestore)
  async function handleUpdateSettings(patch: Partial<UserSettings>) {
    await db.settings.put({ ...settings, ...patch, id: 'default' });
  }

  function handleOpenTrip(tripId: string) {
    setActiveTripId(tripId);
    setViewMode('trip');
    setSelectedStopId(null);
    setSlideDirection(null);
    setMobileView('schedule');
  }

  async function handleSaveTrip(
    data: {
      title: string;
      startDate: string;
      endDate: string;
      description?: string;
      coverImage?: string;
      coverPosition?: ImagePosition;
      members?: string[];
    },
    existingId?: string
  ) {
    const now = Date.now();
    if (existingId) {
      const target = trips.find((tr) => tr.id === existingId);
      if (target?.isCloud && firebaseUser) {
        await updateCloudTrip(existingId, data);
      } else {
        const existing = await db.trips.get(existingId);
        if (existing) {
          await db.trips.put({ ...existing, ...data, updatedAt: now });
        }
      }
      showToast(t.toastTripUpdated);
    } else {
      const id = createId('trip');
      const newTrip: Trip = {
        id,
        ...data,
        createdAt: now,
        updatedAt: now,
      };
      if (firebaseUser) {
        await createCloudTrip(newTrip, firebaseUser.uid);
      } else {
        await db.trips.put(newTrip);
      }
      setActiveTripId(id);
      setSelectedDay(data.startDate);
      setViewMode('trip');
      showToast(t.toastTripCreated);
    }
    setTripModalState({ open: false });
  }

  async function handleDeleteTrip(tripId: string) {
    const target = trips.find((tr) => tr.id === tripId);
    if (target?.isCloud && firebaseUser) {
      await deleteCloudTrip(target, {
        stopIds: stops.filter((s) => s.tripId === tripId).map((s) => s.id),
        stayIds: stays.filter((s) => s.tripId === tripId).map((s) => s.id),
        restaurantIds: restaurants
          .filter((r) => r.tripId === tripId)
          .map((r) => r.id),
        overrideIds: legOverrides
          .filter((o) => o.tripId === tripId)
          .map((o) => o.id),
        checklistIds: checklistItems
          .filter((c) => c.tripId === tripId)
          .map((c) => c.id),
      });
    } else {
      await db.transaction(
        'rw',
        [db.trips, db.stays, db.stops, db.legOverrides, db.checklist, db.restaurants],
        async () => {
          await db.trips.delete(tripId);
          await db.stays.where('tripId').equals(tripId).delete();
          await db.stops.where('tripId').equals(tripId).delete();
          await db.legOverrides.where('tripId').equals(tripId).delete();
          await db.checklist.where('tripId').equals(tripId).delete();
          await db.restaurants.where('tripId').equals(tripId).delete();
        }
      );
    }
    if (activeTripId === tripId) {
      setActiveTripId(null);
      setViewMode('home');
    }
    setTripModalState({ open: false });
    showToast(t.toastTripDeleted);
  }

  async function handleAddDay() {
    if (!activeTrip || !canEditActiveTrip) return;
    const nextEndDate = addDays(activeTrip.endDate, 1);
    if (isCloudActive) {
      await updateCloudTrip(activeTrip.id, { endDate: nextEndDate });
    } else {
      await db.trips.update(activeTrip.id, {
        endDate: nextEndDate,
        updatedAt: Date.now(),
      });
    }
    setSlideDirection('right');
    setSelectedDay(nextEndDate);
    setSelectedStopId(null);
    showToast(t.toastDayAdded(days.length + 1));
  }

  async function handleDeleteDay(dayToDelete: string, dayNumber: number) {
    if (!activeTrip || !canEditActiveTrip || days.length <= 1) return;
    const newEndDate = addDays(activeTrip.endDate, -1);

    if (isCloudActive) {
      const toDeleteIds = stops
        .filter((s) => s.dayDate === dayToDelete)
        .map((s) => s.id);
      const shiftedStops = stops
        .filter((s) => s.dayDate > dayToDelete)
        .map((s) => ({ ...s, dayDate: addDays(s.dayDate, -1) }));
      if (toDeleteIds.length) {
        await bulkDeleteCloudStops(activeTrip.id, toDeleteIds);
      }
      if (shiftedStops.length) {
        await bulkPutCloudStops(activeTrip.id, shiftedStops);
      }
      await updateCloudTrip(activeTrip.id, { endDate: newEndDate });
    } else {
      await db.transaction('rw', [db.trips, db.stops], async () => {
        const tripStops = await db.stops
          .where('tripId')
          .equals(activeTrip.id)
          .toArray();

        const toDeleteIds = tripStops
          .filter((s) => s.dayDate === dayToDelete)
          .map((s) => s.id);
        if (toDeleteIds.length) {
          await db.stops.bulkDelete(toDeleteIds);
        }

        const shiftedStops = tripStops
          .filter((s) => s.dayDate > dayToDelete)
          .map((s) => ({ ...s, dayDate: addDays(s.dayDate, -1) }));
        if (shiftedStops.length) {
          await db.stops.bulkPut(shiftedStops);
        }

        await db.trips.update(activeTrip.id, {
          endDate: newEndDate,
          updatedAt: Date.now(),
        });
      });
    }

    const nextDays = getDaysBetween(activeTrip.startDate, newEndDate);
    if (!nextDays.includes(selectedDay)) {
      setSelectedDay(nextDays[Math.max(0, dayNumber - 2)] ?? nextDays[0] ?? '');
    }
    setSelectedStopId(null);
    showToast(t.toastDayDeleted(dayNumber));
  }

  async function handleReorderDays(oldIndex: number, newIndex: number) {
    if (!activeTrip || !canEditActiveTrip || oldIndex === newIndex) return;
    const reordered = [...days];
    const [movedDay] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, movedDay);

    const dateMapping = new Map<string, string>();
    reordered.forEach((oldDate, idx) => {
      dateMapping.set(oldDate, days[idx]);
    });

    if (isCloudActive) {
      const updated = stops.map((s) => ({
        ...s,
        dayDate: dateMapping.get(s.dayDate) ?? s.dayDate,
      }));
      if (updated.length) await bulkPutCloudStops(activeTrip.id, updated);
    } else {
      await db.transaction('rw', db.stops, async () => {
        const tripStops = await db.stops
          .where('tripId')
          .equals(activeTrip.id)
          .toArray();
        const updated = tripStops.map((s) => ({
          ...s,
          dayDate: dateMapping.get(s.dayDate) ?? s.dayDate,
        }));
        if (updated.length) await db.stops.bulkPut(updated);
      });
    }

    setSelectedDay(days[newIndex]);
    setSelectedStopId(null);
    showToast(t.toastDayReordered);
  }

  async function handleAddStay(stay: Omit<Stay, 'id'>) {
    if (!activeTrip || !canEditActiveTrip) return;
    const newStay: Stay = {
      ...stay,
      id: createId('stay'),
      addedByUid: firebaseUser?.uid,
    };
    if (isCloudActive) {
      await putCloudStay(activeTrip.id, newStay);
    } else {
      await db.stays.put(newStay);
    }
    showToast(t.toastStayAdded(stay.name));
  }

  async function handleDeleteStay(stayId: string) {
    if (!activeTrip || !canEditActiveTrip) return;
    if (isCloudActive) {
      await deleteCloudStay(activeTrip.id, stayId);
    } else {
      await db.stays.delete(stayId);
    }
    showToast(t.toastStayRemoved);
  }

  async function handleSaveStop(
    stopData: Omit<Stop, 'id' | 'order'>,
    existingId?: string
  ) {
    if (!activeTrip || !canEditActiveTrip) return;
    if (existingId) {
      const existing = stops.find((s) => s.id === existingId);
      if (existing) {
        let nextOrder = existing.order;
        if (existing.dayDate !== stopData.dayDate) {
          const targetDayStops = stopsByDay.get(stopData.dayDate) ?? [];
          nextOrder = targetDayStops.length;
        }
        const updated: Stop = { ...existing, ...stopData, order: nextOrder };
        if (isCloudActive) {
          await putCloudStop(activeTrip.id, updated);
        } else {
          await db.stops.put(updated);
        }
      }
      showToast(t.toastStopUpdated);
    } else {
      const targetDayStops = stopsByDay.get(stopData.dayDate) ?? [];
      const newId = createId('stop');
      const newStop: Stop = {
        ...stopData,
        id: newId,
        order: targetDayStops.length,
        addedByUid: firebaseUser?.uid,
      };
      if (isCloudActive) {
        await putCloudStop(activeTrip.id, newStop);
      } else {
        await db.stops.put(newStop);
      }
      setSelectedDay(stopData.dayDate);
      setSelectedStopId(newId);
      showToast(t.toastStopAdded(stopData.title));
    }
    setStopModalState({ open: false });
  }

  async function handleDeleteStop(stopId: string) {
    if (!activeTrip || !canEditActiveTrip) return;
    const existing = stops.find((s) => s.id === stopId);
    if (isCloudActive) {
      await deleteCloudStop(activeTrip.id, stopId);
    } else {
      await db.stops.delete(stopId);
    }
    if (selectedStopId === stopId) setSelectedStopId(null);
    showToast(t.toastStopRemoved, existing);
  }

  async function handleUndoDeleteStop(stop: Stop) {
    if (!activeTrip) return;
    if (isCloudActive) {
      await putCloudStop(activeTrip.id, stop);
    } else {
      await db.stops.put(stop);
    }
    setSelectedDay(stop.dayDate);
    setSelectedStopId(stop.id);
    showToast(t.toastStopRestored);
  }

  async function handleReorderStops(orderedIds: string[]) {
    if (!activeTrip || !canEditActiveTrip) return;
    if (isCloudActive) {
      const updated = orderedIds
        .map((id, idx) => {
          const found = stops.find((s) => s.id === id);
          return found ? { ...found, order: idx } : null;
        })
        .filter((s): s is Stop => s !== null);
      if (updated.length) await bulkPutCloudStops(activeTrip.id, updated);
    } else {
      await db.transaction('rw', db.stops, async () => {
        await Promise.all(
          orderedIds.map((id, idx) => db.stops.update(id, { order: idx }))
        );
      });
    }
  }

  async function handleSaveLegOverride(
    leg: ComputedLeg,
    mode: TransportMode,
    customDurationMinutes?: number,
    note?: string
  ) {
    if (!activeTrip || !canEditActiveTrip) return;
    const override: LegOverride = {
      id: leg.id,
      tripId: activeTrip.id,
      fromId: leg.from.id,
      toId: leg.to.id,
      mode,
      customDurationMinutes,
      note,
    };
    if (isCloudActive) {
      await putCloudLegOverride(activeTrip.id, override);
    } else {
      await db.legOverrides.put(override);
    }
    showToast(t.toastRouteSaved);
  }

  async function handleAddChecklistItem(payload: ChecklistDraftPayload) {
    if (!activeTrip) return;
    const newItem: ChecklistItem = {
      id: createId('chk'),
      tripId: activeTrip.id,
      text: payload.text,
      category: payload.category,
      done: false,
      note: payload.note,
      url: payload.url,
      imageDataUrl: payload.imageDataUrl,
      visibility: isCloudActive ? (payload.visibility ?? 'shared') : undefined,
      ownerUid: firebaseUser?.uid,
      createdAt: Date.now(),
    };
    if (isCloudActive) {
      await putCloudChecklistItem(activeTrip.id, newItem);
    } else {
      await db.checklist.put(newItem);
    }
  }

  async function handleUpdateChecklistItem(
    id: string,
    payload: ChecklistDraftPayload
  ) {
    if (!activeTrip) return;
    const existing = checklistItems.find((i) => i.id === id);
    if (!existing) return;
    const updated: ChecklistItem = {
      ...existing,
      text: payload.text,
      category: payload.category,
      note: payload.note,
      url: payload.url,
      imageDataUrl: payload.imageDataUrl,
      visibility: isCloudActive
        ? (payload.visibility ?? existing.visibility ?? 'shared')
        : existing.visibility,
    };
    if (isCloudActive) {
      await putCloudChecklistItem(activeTrip.id, updated);
    } else {
      await db.checklist.put(updated);
    }
    showToast(t.toastChecklistUpdated);
  }

  async function handleToggleChecklistItem(item: ChecklistItem) {
    if (!activeTrip) return;
    if (isCloudActive) {
      await putCloudChecklistItem(activeTrip.id, { ...item, done: !item.done });
    } else {
      await db.checklist.update(item.id, { done: !item.done });
    }
  }

  async function handleDeleteChecklistItem(id: string) {
    if (!activeTrip) return;
    const existing = checklistItems.find((i) => i.id === id);
    if (isCloudActive) {
      await deleteCloudChecklistItem(activeTrip.id, id);
    } else {
      await db.checklist.delete(id);
    }
    showToast(t.toastChecklistRemoved, undefined, existing);
  }

  async function handleUndoDeleteChecklistItem(item: ChecklistItem) {
    if (!activeTrip) return;
    if (isCloudActive) {
      await putCloudChecklistItem(activeTrip.id, item);
    } else {
      await db.checklist.put(item);
    }
    showToast(t.toastChecklistRestored);
  }

  async function handleAddRestaurant(
    data: Omit<SavedRestaurant, 'id' | 'createdAt' | 'tried'>
  ) {
    if (!activeTrip || !canEditActiveTrip) return;
    const newId = createId('food');
    const newRestaurant: SavedRestaurant = {
      ...data,
      id: newId,
      tried: false,
      likedByUids: [],
      addedByUid: firebaseUser?.uid,
      createdAt: Date.now(),
    };
    if (isCloudActive) {
      await putCloudRestaurant(activeTrip.id, newRestaurant);
    } else {
      await db.restaurants.put(newRestaurant);
    }
    setFocusedRestaurantId(newId);
    showToast(t.toastRestaurantAdded(data.name));
  }

  async function handleToggleRestaurantTried(restaurant: SavedRestaurant) {
    if (!activeTrip || !canEditActiveTrip) return;
    if (isCloudActive) {
      await putCloudRestaurant(activeTrip.id, {
        ...restaurant,
        tried: !restaurant.tried,
      });
    } else {
      await db.restaurants.update(restaurant.id, { tried: !restaurant.tried });
    }
  }

  async function handleToggleRestaurantFavorite(restaurant: SavedRestaurant) {
    if (!activeTrip) return;
    if (isCloudActive && firebaseUser) {
      await toggleCloudRestaurantLike(
        activeTrip.id,
        restaurant,
        firebaseUser.uid
      );
    } else {
      await db.restaurants.update(restaurant.id, {
        favorite: !restaurant.favorite,
      });
    }
  }

  async function handleDeleteRestaurant(id: string) {
    if (!activeTrip || !canEditActiveTrip) return;
    if (isCloudActive) {
      await deleteCloudRestaurant(activeTrip.id, id);
    } else {
      await db.restaurants.delete(id);
    }
    if (focusedRestaurantId === id) setFocusedRestaurantId(null);
    showToast(t.toastRestaurantRemoved);
  }

  function handleFocusRestaurantOnMap(restaurant: SavedRestaurant) {
    setRestaurantsModalOpen(false);
    setMobileView('map');
    setFocusedRestaurantId(null);
    setTimeout(() => setFocusedRestaurantId(restaurant.id), 30);
  }

  async function handlePromoteRestaurantToDay(restaurant: SavedRestaurant) {
    if (!activeTrip || !canEditActiveTrip || !selectedDay) return;
    const targetDayStops = stopsByDay.get(selectedDay) ?? [];
    const newId = createId('stop');
    const newStop: Stop = {
      id: newId,
      tripId: activeTrip.id,
      dayDate: selectedDay,
      order: targetDayStops.length,
      title: `${restaurant.emoji} ${restaurant.name}`,
      category: 'food',
      address: restaurant.address,
      city: restaurant.city,
      country: restaurant.country,
      lat: restaurant.lat,
      lng: restaurant.lng,
      notes: [restaurant.cuisine, restaurant.openingHours, restaurant.note]
        .filter(Boolean)
        .join(' · ') || undefined,
      addedByUid: firebaseUser?.uid,
    };
    if (isCloudActive) {
      await putCloudStop(activeTrip.id, newStop);
    } else {
      await db.stops.put(newStop);
    }
    setRestaurantsModalOpen(false);
    setSelectedStopId(newId);
    showToast(t.toastRestaurantToDay(restaurant.name, selectedDayIndex + 1));
  }

  async function handleExportTrip() {
    if (!activeTrip) return;
    try {
      await exportTripToJson(activeTrip.id);
      showToast(t.toastExported);
    } catch {
      showToast(t.toastExportFailed);
    }
  }

  async function handleImportTrip(file: File) {
    try {
      const text = await file.text();
      const newTripId = await importTripFromJson(text);
      handleOpenTrip(newTripId);
      showToast(t.toastImported);
    } catch {
      showToast(t.toastImportFailed);
    }
  }

  async function handleLoadSampleTrip() {
    const id = await seedSampleTrip();
    handleOpenTrip(id);
    showToast(t.toastSampleLoaded);
  }

  const dayStopCounts = useMemo(() => {
    const map = new Map<string, number>();
    stopsByDay.forEach((list, day) => map.set(day, list.length));
    return map;
  }, [stopsByDay]);

  const selectedDayIndex = Math.max(0, days.indexOf(selectedDay));
  const selectedDayStops = stopsByDay.get(selectedDay) ?? [];
  const selectedDayLegs = computedLegs.filter((l) => l.from.dayDate === selectedDay);
  const searchBias = dayCoordMap.get(selectedDay);
  const remainingChecklist = checklistItems.filter((i) => !i.done).length;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#fdfbf7] text-slate-900 dark:bg-[#171923] dark:text-slate-100">
      <Header
        viewMode={viewMode}
        activeTrip={activeTrip}
        t={t}
        isOffline={isOffline}
        staysCount={stays.length}
        restaurantsCount={restaurants.length}
        onOpenDrawer={() => setDrawerOpen(true)}
        onEditTrip={() =>
          activeTrip &&
          canEditActiveTrip &&
          setTripModalState({
            open: true,
            editing: activeTrip,
          })
        }
        onOpenStays={() => setStayModalOpen(true)}
        onOpenRestaurants={() => setRestaurantsModalOpen(true)}
        onOpenShare={() => setShareModalOpen(true)}
      />

      {viewMode === 'home' || !activeTrip ? (
        <TripsHome
          trips={trips}
          stopCounts={stopCountsByTrip}
          signedIn={Boolean(firebaseUser)}
          lang={lang}
          t={t}
          onOpenTrip={handleOpenTrip}
          onNewTrip={() => setTripModalState({ open: true, editing: null })}
          onJoinTrip={() => setJoinModalState({ open: true })}
          onUploadTripToCloud={handleUploadTripToCloud}
          onEditTrip={(trip) =>
            setTripModalState({ open: true, editing: trip })
          }
          onDeleteTrip={(trip) => handleDeleteTrip(trip.id)}
          onLoadSampleTrip={handleLoadSampleTrip}
        />
      ) : (
        <motion.main
          key={activeTrip.id}
          initial={{ opacity: 0, scale: 0.985, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex flex-1 overflow-hidden bg-[#fdfbf7] will-change-transform dark:bg-[#171923]"
        >
            {/* Left pane: Schedule (Desktop split-pane, Mobile toggleable) */}
            <section
              className={`flex h-full w-full flex-col border-r-2 border-slate-200/80 bg-[#fdfbf7] lg:w-[440px] lg:shrink-0 xl:w-[480px] dark:border-slate-800 dark:bg-[#171923] ${
                mobileView === 'map' ? 'hidden lg:flex' : 'flex'
              }`}
            >
              <DayTabs
                days={days}
                selectedDay={selectedDay}
                dayCityMap={dayCityMap}
                dayWeatherMap={dayWeatherMap}
                dayStopCounts={dayStopCounts}
                tempUnit={settings.tempUnit}
                lang={lang}
                t={t}
                onSelectDay={selectDayWithDirection}
                onAddDay={handleAddDay}
                onDeleteDay={handleDeleteDay}
                onReorderDays={handleReorderDays}
              />

              {selectedDay && (
                <TimelinePanel
                  dayIndex={selectedDayIndex}
                  totalDays={days.length}
                  dayDate={selectedDay}
                  dayColor={getDayColor(selectedDayIndex)}
                  slideDirection={slideDirection}
                  cityLabel={dayCityMap.get(selectedDay)}
                  weather={dayWeatherMap.get(selectedDay)}
                  weatherLoading={weatherLoading}
                  morningStay={getMorningStay(selectedDay)}
                  eveningStay={getEveningStay(selectedDay)}
                  stops={selectedDayStops}
                  legs={selectedDayLegs}
                  selectedStopId={selectedStopId}
                  profilesMap={memberProfiles}
                  canEdit={canEditActiveTrip}
                  tempUnit={settings.tempUnit}
                  distUnit={settings.distUnit}
                  lang={lang}
                  t={t}
                  onAddStop={() => setStopModalState({ open: true, editing: null })}
                  onEditStop={(stop) => setStopModalState({ open: true, editing: stop })}
                  onDeleteStop={handleDeleteStop}
                  onSelectStop={(id) =>
                    setSelectedStopId((prev) => (prev === id ? null : id))
                  }
                  onReorderStops={handleReorderStops}
                  onOpenStays={() => setStayModalOpen(true)}
                  onPrevDay={() => {
                    if (selectedDayIndex > 0) {
                      selectDayWithDirection(days[selectedDayIndex - 1]);
                    }
                  }}
                  onNextDay={() => {
                    if (selectedDayIndex < days.length - 1) {
                      selectDayWithDirection(days[selectedDayIndex + 1]);
                    }
                  }}
                  onSaveLegOverride={handleSaveLegOverride}
                />
              )}
            </section>

            {/* Right pane: Interactive Map */}
            <section
              className={`relative h-full flex-1 ${
                mobileView === 'schedule' ? 'hidden lg:block' : 'block'
              }`}
            >
              <MapView
                days={days}
                selectedDay={selectedDay}
                selectedDayNumber={selectedDayIndex + 1}
                dayCityMap={dayCityMap}
                onSelectDay={selectDayWithDirection}
                showAllDays={showAllDaysOnMap}
                onToggleShowAllDays={setShowAllDaysOnMap}
                stops={stops}
                stays={stays}
                restaurants={restaurants}
                legs={computedLegs}
                selectedStopId={selectedStopId}
                focusedRestaurantId={focusedRestaurantId}
                onSelectStop={(stopId, dayDate) => {
                  setSelectedDay(dayDate);
                  setSelectedStopId(stopId);
                }}
                onAddRestaurantToDay={handlePromoteRestaurantToDay}
                onToggleFavoriteRestaurant={handleToggleRestaurantFavorite}
                onDeleteRestaurant={handleDeleteRestaurant}
                distUnit={settings.distUnit}
                lang={lang}
                t={t}
              />
            </section>

          {/* Mobile floating Map / Schedule toggle */}
          <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+20px)] left-1/2 z-[900] -translate-x-1/2 lg:hidden">
            <div className="pop-card inline-flex items-center rounded-full border-2 border-slate-800 bg-slate-900/95 p-1 text-xs font-bold text-white shadow-xl">
              <button
                type="button"
                onClick={() => setMobileView('schedule')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 transition ${
                  mobileView === 'schedule'
                    ? 'bg-sky-500 text-white'
                    : 'text-slate-300'
                }`}
              >
                <List className="h-3.5 w-3.5" /> {t.scheduleTab}
              </button>
              <button
                type="button"
                onClick={() => setMobileView('map')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 transition ${
                  mobileView === 'map'
                    ? 'bg-sky-500 text-white'
                    : 'text-slate-300'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" /> {t.mapTab}
              </button>
            </div>
          </div>

          {/* Click-outside backdrop when Speed-Dial FAB is expanded */}
          <AnimatePresence>
            {fabMenuOpen && (
              <motion.div
                key="fab-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => setFabMenuOpen(false)}
                className="fixed inset-0 z-[940] bg-slate-950/15"
              />
            )}
          </AnimatePresence>

          {/* Bottom-right Expandable Speed-Dial FAB (Top: Food Pocket List, Mid: Manage Stays, Bottom: Reminder) */}
          <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+20px)] right-4 z-[950] flex flex-col items-end">
            <AnimatePresence>
              {fabMenuOpen && (
                <div className="mb-3 flex flex-col items-end gap-2.5">
                  {/* 1. Top: Food Pocket List */}
                  <motion.div
                    key="fab-food"
                    initial={{ opacity: 0, y: 120, scale: 0.35 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 100, scale: 0.35 }}
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 26,
                      delay: 0.06,
                    }}
                    className="flex items-center gap-2"
                  >
                    <span className="pop-card rounded-xl border-2 border-rose-200 bg-white px-2.5 py-1 text-xs font-bold text-rose-700 shadow-md dark:border-rose-800 dark:bg-slate-900 dark:text-rose-200">
                      {t.foodWishlist}
                      {restaurants.length > 0 ? ` (${restaurants.length})` : ''}
                    </span>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.07 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => {
                        setFabMenuOpen(false);
                        setRestaurantsModalOpen(true);
                      }}
                      className="pop-btn relative flex h-12 w-12 items-center justify-center rounded-full border-2 border-rose-700 bg-rose-500 text-white shadow-lg hover:bg-rose-400"
                      title={t.foodWishlist}
                      aria-label={t.foodWishlist}
                    >
                      <Utensils className="h-5 w-5" />
                      {restaurants.length > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-slate-900 px-1 text-[10px] font-extrabold text-white dark:border-slate-900">
                          {restaurants.length}
                        </span>
                      )}
                    </motion.button>
                  </motion.div>

                  {/* 2. Second: Manage Stays */}
                  <motion.div
                    key="fab-stays"
                    initial={{ opacity: 0, y: 76, scale: 0.35 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 64, scale: 0.35 }}
                    transition={{
                      type: 'spring',
                      stiffness: 430,
                      damping: 26,
                      delay: 0.03,
                    }}
                    className="flex items-center gap-2"
                  >
                    <span className="pop-card rounded-xl border-2 border-emerald-200 bg-white px-2.5 py-1 text-xs font-bold text-emerald-800 shadow-md dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200">
                      {t.stays}
                      {stays.length > 0 ? ` (${stays.length})` : ''}
                    </span>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.07 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => {
                        setFabMenuOpen(false);
                        setStayModalOpen(true);
                      }}
                      className="pop-btn relative flex h-12 w-12 items-center justify-center rounded-full border-2 border-emerald-700 bg-emerald-500 text-white shadow-lg hover:bg-emerald-400"
                      title={t.stays}
                      aria-label={t.stays}
                    >
                      <BedDouble className="h-5 w-5" />
                      {stays.length > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-slate-900 px-1 text-[10px] font-extrabold text-white dark:border-slate-900">
                          {stays.length}
                        </span>
                      )}
                    </motion.button>
                  </motion.div>

                  {/* 3. Closest to main button: Reminder / Checklist (same circular reveal) */}
                  <motion.div
                    key="fab-reminder"
                    initial={{ opacity: 0, y: 36, scale: 0.35 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 28, scale: 0.35 }}
                    transition={{
                      type: 'spring',
                      stiffness: 440,
                      damping: 26,
                    }}
                    className="flex items-center gap-2"
                  >
                    <span className="pop-card rounded-xl border-2 border-violet-200 bg-white px-2.5 py-1 text-xs font-bold text-violet-700 shadow-md dark:border-violet-800 dark:bg-slate-900 dark:text-violet-200">
                      {t.checklistTitle}
                    </span>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.07 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => {
                        setFabMenuOpen(false);
                        setChecklistOpen(true);
                      }}
                      className="pop-btn relative flex h-12 w-12 items-center justify-center rounded-full border-2 border-violet-700 bg-violet-500 text-white shadow-lg hover:bg-violet-400"
                      title={t.checklistTitle}
                      aria-label={t.checklistTitle}
                    >
                      <CheckSquare className="h-5 w-5" />
                      {remainingChecklist > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[10px] font-extrabold text-white dark:border-slate-900">
                          {remainingChecklist}
                        </span>
                      )}
                    </motion.button>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Bigger Main Speed-Dial Trigger Button */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setFabMenuOpen((v) => !v)}
              className="pop-btn relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-sky-700 bg-sky-500 text-white shadow-xl hover:bg-sky-400"
              aria-label="Quick actions"
              aria-expanded={fabMenuOpen}
            >
              <motion.span
                animate={{ rotate: fabMenuOpen ? 45 : 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="flex items-center justify-center"
              >
                <Plus className="h-7 w-7" strokeWidth={2.8} />
              </motion.span>
              {!fabMenuOpen && remainingChecklist > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[10px] font-extrabold text-white dark:border-slate-900">
                  {remainingChecklist}
                </span>
              )}
            </motion.button>
          </div>
        </motion.main>
      )}

      {/* Slide-out Navigation Drawer */}
      <NavigationDrawer
        open={drawerOpen}
        viewMode={viewMode}
        trips={trips}
        activeTrip={activeTrip}
        userProfile={myProfile}
        settings={settings}
        lang={lang}
        t={t}
        onClose={() => setDrawerOpen(false)}
        onGoHome={() => {
          setViewMode('home');
          setSelectedStopId(null);
        }}
        onSelectTrip={handleOpenTrip}
        onNewTrip={() => setTripModalState({ open: true, editing: null })}
        onJoinTrip={() => setJoinModalState({ open: true })}
        onSignIn={handleSignIn}
        onOpenProfile={() => setProfileModalOpen(true)}
        onOpenTutorial={() => setTutorialOpen(true)}
        onUpdateSettings={handleUpdateSettings}
        onExportTrip={handleExportTrip}
        onImportTrip={handleImportTrip}
        onLoadSampleTrip={handleLoadSampleTrip}
      />

      {/* Circular Reveal Trip Checklist */}
      <ChecklistModal
        open={checklistOpen && Boolean(activeTrip)}
        items={checklistItems}
        isCloudTrip={isCloudActive}
        canEditShared={canEditActiveTrip}
        t={t}
        onClose={() => setChecklistOpen(false)}
        onAdd={handleAddChecklistItem}
        onUpdate={handleUpdateChecklistItem}
        onToggle={handleToggleChecklistItem}
        onDelete={handleDeleteChecklistItem}
      />

      {/* First-time & on-demand Tutorial */}
      {tutorialOpen && <OnboardingTutorial t={t} onClose={closeTutorial} />}

      {/* Account Profile Modal */}
      <AnimatePresence>
        {profileModalOpen && myProfile && (
          <ProfileModal
            key="profile-modal"
            profile={myProfile}
            t={t}
            onClose={() => setProfileModalOpen(false)}
            onSave={handleSaveProfile}
            onSignOut={handleSignOut}
          />
        )}
      </AnimatePresence>

      {/* Share Trip & Members Modal */}
      <AnimatePresence>
        {shareModalOpen && activeTrip && (
          <ShareTripModal
            key="share-modal"
            trip={activeTrip}
            currentUid={firebaseUser?.uid ?? null}
            profilesMap={memberProfiles}
            t={t}
            onClose={() => setShareModalOpen(false)}
            onSignIn={handleSignIn}
            onUploadToCloud={() => handleUploadTripToCloud(activeTrip)}
            onCreateOrUpdateInvite={async (role, regenerate) => {
              await createOrUpdateTripInvite(activeTrip, role, regenerate);
            }}
            onRevokeInvite={async () => {
              await revokeTripInvite(activeTrip);
            }}
            onChangeMemberRole={async (uid, role) => {
              await updateTripMemberRole(activeTrip.id, uid, role);
            }}
            onRemoveMember={async (uid) => {
              await removeTripMember(activeTrip.id, uid);
            }}
          />
        )}
      </AnimatePresence>

      {/* Join Shared Trip Modal */}
      <AnimatePresence>
        {joinModalState.open && (
          <JoinTripModal
            key="join-modal"
            initialCode={joinModalState.initialCode}
            signedIn={Boolean(firebaseUser)}
            t={t}
            onClose={() => setJoinModalState({ open: false })}
            onSignIn={handleSignIn}
            onJoin={handleJoinTripByCode}
          />
        )}
      </AnimatePresence>

      {/* Animated Modals */}
      <AnimatePresence>
        {tripModalState.open && (
          <TripModal
            key="trip-modal"
            initialTrip={tripModalState.editing ?? null}
            t={t}
            onClose={() => setTripModalState({ open: false })}
            onSave={handleSaveTrip}
            onDelete={
              tripModalState.editing &&
              (!tripModalState.editing.isCloud ||
                tripModalState.editing.ownerUid === firebaseUser?.uid)
                ? handleDeleteTrip
                : undefined
            }
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {stayModalOpen && activeTrip && (
          <StayModal
            key="stay-modal"
            trip={activeTrip}
            stays={stays}
            lang={lang}
            t={t}
            onClose={() => setStayModalOpen(false)}
            onAddStay={handleAddStay}
            onDeleteStay={handleDeleteStay}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {restaurantsModalOpen && activeTrip && (
          <RestaurantsModal
            key="restaurants-modal"
            trip={activeTrip}
            restaurants={restaurants}
            currentUid={firebaseUser?.uid ?? null}
            profilesMap={memberProfiles}
            canEdit={canEditActiveTrip}
            searchBias={searchBias}
            selectedDayNumber={selectedDayIndex + 1}
            t={t}
            onClose={() => setRestaurantsModalOpen(false)}
            onAddRestaurant={handleAddRestaurant}
            onToggleTried={handleToggleRestaurantTried}
            onToggleFavorite={handleToggleRestaurantFavorite}
            onDeleteRestaurant={handleDeleteRestaurant}
            onFocusOnMap={handleFocusRestaurantOnMap}
            onPromoteToSchedule={handlePromoteRestaurantToDay}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {stopModalState.open && activeTrip && (
          <StopModal
            key={stopModalState.editing?.id ?? 'new-stop-modal'}
            tripId={activeTrip.id}
            days={days}
            initialDay={selectedDay || days[0]}
            initialStop={stopModalState.editing}
            searchBias={searchBias}
            lang={lang}
            t={t}
            onClose={() => setStopModalState({ open: false })}
            onSave={handleSaveStop}
          />
        )}
      </AnimatePresence>

      {/* Spring Toast Notification (with Undo for deleted stops & reminders) */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="pop-card fixed bottom-[calc(env(safe-area-inset-bottom)+84px)] left-1/2 z-[1400] flex -translate-x-1/2 items-center gap-3 rounded-2xl border-2 border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xl lg:bottom-6 dark:border-slate-700 dark:bg-slate-800"
          >
            <span>{toast.message}</span>
            {(toast.undoStop || toast.undoChecklistItem) && (
              <button
                type="button"
                onClick={() => {
                  if (toast.undoStop) {
                    handleUndoDeleteStop(toast.undoStop);
                  } else if (toast.undoChecklistItem) {
                    handleUndoDeleteChecklistItem(toast.undoChecklistItem);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-2.5 py-1 text-[11px] font-extrabold text-white transition hover:bg-sky-400"
              >
                <RotateCcw className="h-3 w-3" />
                {t.undo}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
