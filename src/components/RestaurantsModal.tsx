import { useState } from 'react';
import {
  Check,
  Clock,
  ExternalLink,
  Heart,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import {
  FOOD_EMOJIS,
  buildRestaurantGoogleMapsUrl,
  enrichRestaurantFromOsm,
} from '../services/restaurantLookup';
import type { PlaceSearchResult, SavedRestaurant, Trip, UserProfile } from '../types/trip';
import { BottomSheet } from './BottomSheet';
import { PlaceSearchInput } from './PlaceSearchInput';
import { UserAvatar } from './UserAvatar';

interface RestaurantsModalProps {
  trip: Trip;
  restaurants: SavedRestaurant[];
  currentUid?: string | null;
  profilesMap?: Map<string, UserProfile>;
  canEdit?: boolean;
  searchBias?: { lat: number; lng: number };
  selectedDayNumber: number;
  t: Translations;
  onClose: () => void;
  onAddRestaurant: (
    data: Omit<SavedRestaurant, 'id' | 'createdAt' | 'tried'>
  ) => void;
  onToggleTried: (restaurant: SavedRestaurant) => void;
  onToggleFavorite: (restaurant: SavedRestaurant) => void;
  onDeleteRestaurant: (id: string) => void;
  onFocusOnMap: (restaurant: SavedRestaurant) => void;
  onPromoteToSchedule: (restaurant: SavedRestaurant) => void;
}

export function RestaurantsModal({
  trip,
  restaurants,
  currentUid = null,
  profilesMap,
  canEdit = true,
  searchBias,
  selectedDayNumber,
  t,
  onClose,
  onAddRestaurant,
  onToggleTried,
  onToggleFavorite,
  onDeleteRestaurant,
  onFocusOnMap,
  onPromoteToSchedule,
}: RestaurantsModalProps) {
  const [adding, setAdding] = useState(canEdit && restaurants.length === 0);
  const [filterMode, setFilterMode] = useState<'all' | 'favorites'>('all');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [emoji, setEmoji] = useState('🍜');
  const [cuisine, setCuisine] = useState<string | undefined>(undefined);
  const [openingHours, setOpeningHours] = useState<string | undefined>(undefined);
  const [phone, setPhone] = useState<string | undefined>(undefined);
  const [website, setWebsite] = useState<string | undefined>(undefined);
  const [note, setNote] = useState('');
  const [enriching, setEnriching] = useState(false);
  const [error, setError] = useState('');

  const isLikedByMe = (r: SavedRestaurant) =>
    trip.isCloud && currentUid
      ? (r.likedByUids ?? []).includes(currentUid)
      : Boolean(r.favorite);

  const getLikeCount = (r: SavedRestaurant) =>
    trip.isCloud
      ? (r.likedByUids?.length ?? 0)
      : r.favorite
        ? 1
        : 0;

  const favoritesCount = restaurants.filter((r) =>
    trip.isCloud ? (r.likedByUids?.length ?? 0) > 0 : Boolean(r.favorite)
  ).length;
  const visibleRestaurants =
    filterMode === 'favorites'
      ? restaurants.filter((r) =>
          trip.isCloud ? (r.likedByUids?.length ?? 0) > 0 : Boolean(r.favorite)
        )
      : restaurants;

  async function handleSelectPlace(place: PlaceSearchResult) {
    setName(place.name);
    setAddress(place.address);
    setCity(place.city);
    setCountry(place.country);
    setLat(place.lat);
    setLng(place.lng);
    setError('');
    setEnriching(true);

    const info = await enrichRestaurantFromOsm(place.name, place.lat, place.lng);
    setCuisine(info.cuisine);
    setOpeningHours(info.openingHours);
    setPhone(info.phone);
    setWebsite(info.website);
    setEmoji(info.suggestedEmoji);
    setEnriching(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError(t.errEnterPlace);
      return;
    }
    if (lat === null || lng === null) {
      setError(t.errPickPlace);
      return;
    }

    onAddRestaurant({
      tripId: trip.id,
      name: name.trim(),
      emoji: emoji.trim() || '🍽️',
      cuisine,
      openingHours,
      phone,
      website,
      address: address.trim(),
      city: city.trim() || undefined,
      country: country.trim() || undefined,
      lat,
      lng,
      note: note.trim() || undefined,
    });

    setName('');
    setAddress('');
    setCity('');
    setCountry('');
    setLat(null);
    setLng(null);
    setCuisine(undefined);
    setOpeningHours(undefined);
    setPhone(undefined);
    setWebsite(undefined);
    setNote('');
    setEmoji('🍜');
    setAdding(false);
  }

  return (
    <BottomSheet
      title={t.foodWishlist}
      titleIcon={<Utensils className="h-5 w-5 text-rose-500" />}
      onClose={onClose}
      closeLabel={t.cancel}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4 p-5">
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {t.foodHelp}
        </p>

        {/* All / Favorites Filter Pills */}
        {restaurants.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`inline-flex items-center gap-1 rounded-full border-2 px-3 py-1 text-xs font-bold transition ${
                filterMode === 'all'
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {t.checklistAll} ({restaurants.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('favorites')}
              className={`inline-flex items-center gap-1 rounded-full border-2 px-3 py-1 text-xs font-bold transition ${
                filterMode === 'favorites'
                  ? 'border-rose-500 bg-rose-500 text-white'
                  : 'border-rose-200 bg-rose-50/70 text-rose-700 hover:border-rose-300 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  filterMode === 'favorites' ? 'fill-white' : 'fill-rose-500 text-rose-500'
                }`}
              />
              {t.favorites} ({favoritesCount})
            </button>
          </div>
        )}

        {/* Saved restaurants list */}
        {restaurants.length > 0 && (
          <div className="space-y-2.5">
            {visibleRestaurants.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-rose-200 bg-rose-50/30 px-4 py-6 text-center text-xs font-medium text-slate-500 dark:border-rose-900/50 dark:bg-rose-950/10 dark:text-slate-400">
                {t.noFavoriteFood}
              </div>
            ) : (
              visibleRestaurants.map((r) => {
                const gmapsUrl = buildRestaurantGoogleMapsUrl(
                  r.name,
                  r.address,
                  r.lat,
                  r.lng
                );
                const likedByMe = isLikedByMe(r);
                const likeCount = getLikeCount(r);
                const addedByProfile = r.addedByUid
                  ? profilesMap?.get(r.addedByUid)
                  : undefined;
                const likedProfiles = (r.likedByUids ?? [])
                  .map((uid) => profilesMap?.get(uid))
                  .filter(Boolean);

                return (
                  <div
                    key={r.id}
                    className={`rounded-2xl border-2 p-3 transition ${
                      r.tried
                        ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                        : 'border-rose-200/80 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-950/20'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => onFocusOnMap(r)}
                        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-rose-300 bg-white text-xl shadow-xs transition hover:scale-105 dark:border-rose-700 dark:bg-slate-900"
                        title={t.showOnMap}
                      >
                        {r.emoji}
                        {likeCount > 0 && (
                          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-white bg-rose-500 px-0.5 text-[8px] font-extrabold text-white">
                            ♥{likeCount > 1 ? likeCount : ''}
                          </span>
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onFocusOnMap(r)}
                            className="font-display truncate text-left text-sm font-bold text-slate-900 hover:text-rose-600 dark:text-slate-100 dark:hover:text-rose-400"
                          >
                            {r.name}
                          </button>
                          {r.cuisine && (
                            <span className="shrink-0 rounded-full border border-rose-200 bg-white px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300">
                              {r.cuisine}
                            </span>
                          )}
                          {addedByProfile && (
                            <span
                              className="inline-flex items-center gap-1 rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-900/80 dark:text-slate-400"
                              title={t.addedByLabel(addedByProfile.username)}
                            >
                              <UserAvatar profile={addedByProfile} size="xs" />
                              <span className="max-w-[70px] truncate">
                                {addedByProfile.username}
                              </span>
                            </span>
                          )}
                        </div>

                        {r.openingHours && (
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                            <Clock className="h-3 w-3 shrink-0 text-emerald-500" />
                            <span className="truncate">{r.openingHours}</span>
                          </p>
                        )}

                        {r.address && (
                          <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {r.address}
                          </p>
                        )}

                        {r.note && (
                          <p className="mt-1 rounded-xl bg-white/80 px-2 py-1 text-[11px] text-slate-700 dark:bg-slate-900/80 dark:text-slate-300">
                            {r.note}
                          </p>
                        )}

                        {likedProfiles.length > 0 && (
                          <div className="mt-1.5 flex items-center gap-1">
                            <div className="flex -space-x-1.5">
                              {likedProfiles.slice(0, 4).map((lp) => (
                                <UserAvatar key={lp!.uid} profile={lp} size="xs" />
                              ))}
                            </div>
                            <span className="text-[10px] font-bold text-rose-600 dark:text-rose-300">
                              ♥ {likeCount}
                            </span>
                          </div>
                        )}

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onFocusOnMap(r)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 hover:border-sky-300 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <MapPin className="h-3 w-3 text-sky-500" />
                            {t.showOnMap}
                          </button>

                          <a
                            href={gmapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            Google Maps <ExternalLink className="h-2.5 w-2.5" />
                          </a>

                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => onPromoteToSchedule(r)}
                              className="inline-flex items-center gap-1 rounded-xl bg-indigo-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-400"
                            >
                              {t.addToDaySchedule(selectedDayNumber)}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(r)}
                          className={`flex h-7 min-w-7 items-center justify-center gap-0.5 rounded-xl border-2 px-1 transition active:scale-90 ${
                            likedByMe
                              ? 'border-rose-500 bg-rose-500 text-white'
                              : 'border-slate-300 bg-white text-slate-400 hover:border-rose-400 hover:text-rose-500 dark:border-slate-600 dark:bg-slate-900'
                          }`}
                          title={likedByMe ? t.unfavorite : t.favorite}
                          aria-label={likedByMe ? t.unfavorite : t.favorite}
                        >
                          <Heart
                            className={`h-3.5 w-3.5 ${
                              likedByMe ? 'fill-white' : ''
                            }`}
                          />
                          {likeCount > 0 && (
                            <span className="text-[10px] font-extrabold">
                              {likeCount}
                            </span>
                          )}
                        </button>
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => onToggleTried(r)}
                              className={`flex h-7 w-7 items-center justify-center rounded-xl border-2 transition ${
                                r.tried
                                  ? 'border-emerald-600 bg-emerald-500 text-white'
                                  : 'border-slate-300 bg-white text-slate-400 hover:border-emerald-400 dark:border-slate-600 dark:bg-slate-900'
                              }`}
                              title={r.tried ? t.tried : t.wantToTry}
                              aria-label={r.tried ? t.tried : t.wantToTry}
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteRestaurant(r.id)}
                              className="flex h-7 w-7 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                              aria-label={`Remove ${r.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Add form */}
        {!adding ? (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-rose-300 py-2.5 text-sm font-bold text-rose-600 transition hover:border-rose-500 hover:bg-rose-50/60 dark:border-rose-800 dark:text-rose-400 dark:hover:bg-rose-950/30"
          >
            <Plus className="h-4 w-4" /> {t.addRestaurant}
          </button>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-3 rounded-2xl border-2 border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50"
          >
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              {t.addRestaurant}
            </h3>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
                {t.searchRestaurant}
              </label>
              <PlaceSearchInput
                value={name}
                placeholder={t.searchRestaurantPlaceholder}
                bias={searchBias}
                onSelect={handleSelectPlace}
                onInputChange={(val) => setName(val)}
              />
              {enriching && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {t.fetchingDetails}
                </p>
              )}
              {!enriching && lat !== null && lng !== null && (
                <div className="mt-1.5 space-y-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <p>
                    {t.pinned}: {address || `${lat.toFixed(4)}, ${lng.toFixed(4)}`}
                  </p>
                  {cuisine && <p className="text-slate-600 dark:text-slate-300">🍴 {cuisine}</p>}
                  {openingHours && (
                    <p className="text-slate-600 dark:text-slate-300">🕒 {openingHours}</p>
                  )}
                </div>
              )}
            </div>

            {/* Emoji Picker */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-400">
                {t.foodEmojiLabel}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FOOD_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 text-lg transition ${
                      emoji === em
                        ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-400/40 dark:bg-rose-950/60'
                        : 'border-slate-200 bg-white hover:border-rose-300 dark:border-slate-700 dark:bg-slate-900'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
                {t.notesOptional}
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.restaurantNotePlaceholder}
                className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-rose-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              {restaurants.length > 0 && (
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
                className="pop-btn rounded-xl border-2 border-rose-700 bg-rose-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-400"
              >
                {t.saveRestaurant}
              </button>
            </div>
          </form>
        )}
      </div>
    </BottomSheet>
  );
}
