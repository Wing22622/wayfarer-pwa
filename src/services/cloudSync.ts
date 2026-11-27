import type { User } from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  ChecklistItem,
  ImagePosition,
  LegOverride,
  SavedRestaurant,
  Stay,
  Stop,
  Trip,
  TripMemberRole,
  UserProfile,
} from '../types/trip';
import { firestore } from './firebase';

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
}

const INVITE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateInviteCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += INVITE_CHARS[Math.floor(Math.random() * INVITE_CHARS.length)];
  }
  return code;
}

// ── User Profiles ──────────────────────────────────────────────────────────

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const ref = doc(firestore, 'users', user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return snap.data() as UserProfile;
  }

  const profile: UserProfile = stripUndefined({
    uid: user.uid,
    username: (user.displayName || user.email?.split('@')[0] || 'Traveler').slice(
      0,
      40
    ),
    photoUrl: user.photoURL || undefined,
    email: user.email || undefined,
    updatedAt: Date.now(),
  });
  await setDoc(ref, profile);
  return profile;
}

export async function updateUserProfile(
  uid: string,
  patch: {
    username?: string;
    photoUrl?: string | null;
    photoPosition?: ImagePosition | null;
  }
): Promise<void> {
  const ref = doc(firestore, 'users', uid);
  const payload: Record<string, unknown> = {
    uid,
    updatedAt: Date.now(),
  };
  if (patch.username !== undefined) {
    payload.username = patch.username.trim().slice(0, 40) || 'Traveler';
  }
  if (patch.photoUrl === null) {
    payload.photoUrl = deleteField();
  } else if (patch.photoUrl !== undefined) {
    payload.photoUrl = patch.photoUrl;
  }
  if (patch.photoPosition === null) {
    payload.photoPosition = deleteField();
  } else if (patch.photoPosition !== undefined) {
    payload.photoPosition = patch.photoPosition;
  }
  await setDoc(ref, payload, { merge: true });
}

export function subscribeUserProfiles(
  uids: string[],
  onChange: (profiles: Map<string, UserProfile>) => void
): Unsubscribe {
  const unique = [...new Set(uids.filter(Boolean))];
  if (unique.length === 0) {
    onChange(new Map());
    return () => {};
  }

  const map = new Map<string, UserProfile>();
  const unsubs = unique.map((uid) =>
    onSnapshot(
      doc(firestore, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          map.set(uid, snap.data() as UserProfile);
        }
        onChange(new Map(map));
      },
      () => {
        // ignore offline/permission transient errors
      }
    )
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}

// ── Cloud Trips Subscriptions ──────────────────────────────────────────────

export function subscribeUserCloudTrips(
  uid: string,
  onChange: (trips: Trip[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(firestore, 'trips'),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: Trip[] = snap.docs
        .map((d) => ({ ...(d.data() as Trip), id: d.id, isCloud: true }))
        .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
      onChange(list);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export function subscribeCloudTripSubcollections(
  tripId: string,
  uid: string,
  callbacks: {
    onStops: (stops: Stop[]) => void;
    onStays: (stays: Stay[]) => void;
    onRestaurants: (restaurants: SavedRestaurant[]) => void;
    onLegOverrides: (overrides: LegOverride[]) => void;
    onChecklist: (items: ChecklistItem[]) => void;
  }
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(collection(firestore, 'trips', tripId, 'stops'), (snap) => {
      callbacks.onStops(
        snap.docs.map((d) => ({ ...(d.data() as Stop), id: d.id }))
      );
    })
  );

  unsubs.push(
    onSnapshot(collection(firestore, 'trips', tripId, 'stays'), (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as Stay), id: d.id }))
        .sort((a, b) => a.checkInDate.localeCompare(b.checkInDate));
      callbacks.onStays(list);
    })
  );

  unsubs.push(
    onSnapshot(collection(firestore, 'trips', tripId, 'restaurants'), (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as SavedRestaurant), id: d.id }))
        .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
      callbacks.onRestaurants(list);
    })
  );

  unsubs.push(
    onSnapshot(
      collection(firestore, 'trips', tripId, 'legOverrides'),
      (snap) => {
        callbacks.onLegOverrides(
          snap.docs.map((d) => ({ ...(d.data() as LegOverride), id: d.id }))
        );
      }
    )
  );

  // Two rule-compliant queries for checklist: shared items + my personal items
  let sharedItems: ChecklistItem[] = [];
  let personalItems: ChecklistItem[] = [];
  const emitChecklist = () => {
    const merged = new Map<string, ChecklistItem>();
    sharedItems.forEach((i) => merged.set(i.id, i));
    personalItems.forEach((i) => merged.set(i.id, i));
    const sorted = [...merged.values()].sort(
      (a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)
    );
    callbacks.onChecklist(sorted);
  };

  unsubs.push(
    onSnapshot(
      query(
        collection(firestore, 'trips', tripId, 'checklist'),
        where('visibility', '==', 'shared')
      ),
      (snap) => {
        sharedItems = snap.docs.map((d) => ({
          ...(d.data() as ChecklistItem),
          id: d.id,
        }));
        emitChecklist();
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(
        collection(firestore, 'trips', tripId, 'checklist'),
        where('ownerUid', '==', uid)
      ),
      (snap) => {
        personalItems = snap.docs.map((d) => ({
          ...(d.data() as ChecklistItem),
          id: d.id,
        }));
        emitChecklist();
      }
    )
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}

// ── Cloud Trip CRUD ────────────────────────────────────────────────────────

export async function createCloudTrip(
  trip: Trip,
  ownerUid: string
): Promise<void> {
  const { isCloud: _omit, ...rest } = trip;
  const code = generateInviteCode();
  const batch = writeBatch(firestore);

  const payload = stripUndefined({
    ...rest,
    ownerUid,
    memberUids: [ownerUid],
    memberRoles: { [ownerUid]: 'owner' as TripMemberRole },
    inviteCode: code,
    inviteRole: 'editor' as const,
  });
  batch.set(doc(firestore, 'trips', trip.id), payload);
  batch.set(doc(firestore, 'tripInvites', code), {
    code,
    tripId: trip.id,
    tripTitle: trip.title,
    role: 'editor',
    ownerUid,
    updatedAt: Date.now(),
  });
  await batch.commit();
}

export async function updateCloudTrip(
  tripId: string,
  patch: Partial<Trip>
): Promise<void> {
  const { isCloud: _omit, ...rest } = patch;
  await updateDoc(
    doc(firestore, 'trips', tripId),
    stripUndefined({ ...rest, updatedAt: Date.now() })
  );
}

export async function deleteCloudTrip(
  trip: Trip,
  subDocIds: {
    stopIds: string[];
    stayIds: string[];
    restaurantIds: string[];
    overrideIds: string[];
    checklistIds: string[];
  }
): Promise<void> {
  const batch = writeBatch(firestore);
  subDocIds.stopIds.forEach((id) =>
    batch.delete(doc(firestore, 'trips', trip.id, 'stops', id))
  );
  subDocIds.stayIds.forEach((id) =>
    batch.delete(doc(firestore, 'trips', trip.id, 'stays', id))
  );
  subDocIds.restaurantIds.forEach((id) =>
    batch.delete(doc(firestore, 'trips', trip.id, 'restaurants', id))
  );
  subDocIds.overrideIds.forEach((id) =>
    batch.delete(doc(firestore, 'trips', trip.id, 'legOverrides', id))
  );
  subDocIds.checklistIds.forEach((id) =>
    batch.delete(doc(firestore, 'trips', trip.id, 'checklist', id))
  );
  if (trip.inviteCode) {
    batch.delete(doc(firestore, 'tripInvites', trip.inviteCode));
  }
  batch.delete(doc(firestore, 'trips', trip.id));
  await batch.commit();
}

export async function uploadLocalTripToCloud(
  ownerUid: string,
  bundle: {
    trip: Trip;
    stops: Stop[];
    stays: Stay[];
    restaurants: SavedRestaurant[];
    legOverrides: LegOverride[];
    checklist: ChecklistItem[];
  }
): Promise<string> {
  const batch = writeBatch(firestore);
  const tripId = bundle.trip.id;
  const { isCloud: _omit, ...tripRest } = bundle.trip;
  const code = generateInviteCode();

  const cloudTrip = stripUndefined({
    ...tripRest,
    ownerUid,
    memberUids: [ownerUid],
    memberRoles: { [ownerUid]: 'owner' as TripMemberRole },
    inviteCode: code,
    inviteRole: 'editor' as const,
    updatedAt: Date.now(),
  });
  batch.set(doc(firestore, 'trips', tripId), cloudTrip);
  batch.set(doc(firestore, 'tripInvites', code), {
    code,
    tripId,
    tripTitle: bundle.trip.title,
    role: 'editor',
    ownerUid,
    updatedAt: Date.now(),
  });

  bundle.stops.forEach((s) =>
    batch.set(
      doc(firestore, 'trips', tripId, 'stops', s.id),
      stripUndefined({ ...s, addedByUid: ownerUid })
    )
  );
  bundle.stays.forEach((st) =>
    batch.set(
      doc(firestore, 'trips', tripId, 'stays', st.id),
      stripUndefined({ ...st, addedByUid: ownerUid })
    )
  );
  bundle.restaurants.forEach((r) =>
    batch.set(
      doc(firestore, 'trips', tripId, 'restaurants', r.id),
      stripUndefined({
        ...r,
        addedByUid: ownerUid,
        likedByUids: r.favorite ? [ownerUid] : [],
      })
    )
  );
  bundle.legOverrides.forEach((lo) =>
    batch.set(
      doc(firestore, 'trips', tripId, 'legOverrides', lo.id),
      stripUndefined({ ...lo })
    )
  );
  bundle.checklist.forEach((c) =>
    batch.set(
      doc(firestore, 'trips', tripId, 'checklist', c.id),
      stripUndefined({
        ...c,
        visibility: c.visibility ?? 'shared',
        ownerUid,
      })
    )
  );

  await batch.commit();
  return tripId;
}

// ── Subcollection CRUD ─────────────────────────────────────────────────────

export async function putCloudStop(tripId: string, stop: Stop): Promise<void> {
  await setDoc(
    doc(firestore, 'trips', tripId, 'stops', stop.id),
    stripUndefined({ ...stop })
  );
}

export async function deleteCloudStop(
  tripId: string,
  stopId: string
): Promise<void> {
  await deleteDoc(doc(firestore, 'trips', tripId, 'stops', stopId));
}

export async function bulkPutCloudStops(
  tripId: string,
  stops: Stop[]
): Promise<void> {
  const batch = writeBatch(firestore);
  stops.forEach((s) =>
    batch.set(
      doc(firestore, 'trips', tripId, 'stops', s.id),
      stripUndefined({ ...s })
    )
  );
  await batch.commit();
}

export async function bulkDeleteCloudStops(
  tripId: string,
  stopIds: string[]
): Promise<void> {
  const batch = writeBatch(firestore);
  stopIds.forEach((id) =>
    batch.delete(doc(firestore, 'trips', tripId, 'stops', id))
  );
  await batch.commit();
}

export async function putCloudStay(tripId: string, stay: Stay): Promise<void> {
  await setDoc(
    doc(firestore, 'trips', tripId, 'stays', stay.id),
    stripUndefined({ ...stay })
  );
}

export async function deleteCloudStay(
  tripId: string,
  stayId: string
): Promise<void> {
  await deleteDoc(doc(firestore, 'trips', tripId, 'stays', stayId));
}

export async function putCloudLegOverride(
  tripId: string,
  override: LegOverride
): Promise<void> {
  await setDoc(
    doc(firestore, 'trips', tripId, 'legOverrides', override.id),
    stripUndefined({ ...override })
  );
}

export async function putCloudChecklistItem(
  tripId: string,
  item: ChecklistItem
): Promise<void> {
  await setDoc(
    doc(firestore, 'trips', tripId, 'checklist', item.id),
    stripUndefined({
      ...item,
      visibility: item.visibility ?? 'shared',
    })
  );
}

export async function deleteCloudChecklistItem(
  tripId: string,
  itemId: string
): Promise<void> {
  await deleteDoc(doc(firestore, 'trips', tripId, 'checklist', itemId));
}

export async function putCloudRestaurant(
  tripId: string,
  restaurant: SavedRestaurant
): Promise<void> {
  await setDoc(
    doc(firestore, 'trips', tripId, 'restaurants', restaurant.id),
    stripUndefined({ ...restaurant })
  );
}

export async function deleteCloudRestaurant(
  tripId: string,
  restaurantId: string
): Promise<void> {
  await deleteDoc(doc(firestore, 'trips', tripId, 'restaurants', restaurantId));
}

export async function toggleCloudRestaurantLike(
  tripId: string,
  restaurant: SavedRestaurant,
  uid: string
): Promise<void> {
  const ref = doc(firestore, 'trips', tripId, 'restaurants', restaurant.id);
  const alreadyLiked = (restaurant.likedByUids ?? []).includes(uid);
  await updateDoc(ref, {
    likedByUids: alreadyLiked ? arrayRemove(uid) : arrayUnion(uid),
  });
}

// ── Invites & Member Roles ─────────────────────────────────────────────────

export async function createOrUpdateTripInvite(
  trip: Trip,
  role: 'editor' | 'viewer',
  regenerate = false
): Promise<string> {
  const code =
    !regenerate && trip.inviteCode ? trip.inviteCode : generateInviteCode();
  const batch = writeBatch(firestore);

  if (regenerate && trip.inviteCode && trip.inviteCode !== code) {
    batch.delete(doc(firestore, 'tripInvites', trip.inviteCode));
  }

  batch.set(doc(firestore, 'tripInvites', code), {
    code,
    tripId: trip.id,
    tripTitle: trip.title,
    role,
    ownerUid: trip.ownerUid,
    updatedAt: Date.now(),
  });

  batch.update(doc(firestore, 'trips', trip.id), {
    inviteCode: code,
    inviteRole: role,
    updatedAt: Date.now(),
  });

  await batch.commit();
  return code;
}

export async function revokeTripInvite(trip: Trip): Promise<void> {
  const batch = writeBatch(firestore);
  if (trip.inviteCode) {
    batch.delete(doc(firestore, 'tripInvites', trip.inviteCode));
  }
  batch.update(doc(firestore, 'trips', trip.id), {
    inviteCode: deleteField(),
    inviteRole: deleteField(),
    updatedAt: Date.now(),
  });
  await batch.commit();
}

export async function joinTripByInviteCode(
  rawCode: string,
  uid: string
): Promise<{ tripId: string; tripTitle: string; role: 'editor' | 'viewer' }> {
  const code = rawCode.trim().toUpperCase();
  const inviteSnap = await getDoc(doc(firestore, 'tripInvites', code));
  if (!inviteSnap.exists()) {
    throw new Error('INVALID_INVITE');
  }
  const invite = inviteSnap.data() as {
    tripId: string;
    tripTitle: string;
    role: 'editor' | 'viewer';
  };

  const tripRef = doc(firestore, 'trips', invite.tripId);
  await updateDoc(tripRef, {
    memberUids: arrayUnion(uid),
    [`memberRoles.${uid}`]: invite.role,
    updatedAt: Date.now(),
  });

  return {
    tripId: invite.tripId,
    tripTitle: invite.tripTitle,
    role: invite.role,
  };
}

export async function updateTripMemberRole(
  tripId: string,
  targetUid: string,
  role: TripMemberRole
): Promise<void> {
  await updateDoc(doc(firestore, 'trips', tripId), {
    [`memberRoles.${targetUid}`]: role,
    updatedAt: Date.now(),
  });
}

export async function removeTripMember(
  tripId: string,
  targetUid: string
): Promise<void> {
  await updateDoc(doc(firestore, 'trips', tripId), {
    memberUids: arrayRemove(targetUid),
    [`memberRoles.${targetUid}`]: deleteField(),
    updatedAt: Date.now(),
  });
}
