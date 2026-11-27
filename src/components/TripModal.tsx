import { useRef, useState } from 'react';
import { ImagePlus, Plus, Trash2, Users, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { ImagePosition, Trip } from '../types/trip';
import { addDays, toIsoDate } from '../utils/format';
import { BottomSheet } from './BottomSheet';
import {
  DEFAULT_IMAGE_POSITION,
  ImagePositionEditor,
} from './ImagePositionEditor';
import { COVER_PRESETS, renderTripCover } from './TripsHome';

interface TripModalProps {
  initialTrip?: Trip | null;
  t: Translations;
  onClose: () => void;
  onSave: (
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
  ) => void;
  onDelete?: (tripId: string) => void;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 720;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function TripModal({
  initialTrip,
  t,
  onClose,
  onSave,
  onDelete,
}: TripModalProps) {
  const defaultStart = addDays(toIsoDate(new Date()), 7);
  const [title, setTitle] = useState(initialTrip?.title ?? '');
  const [startDate, setStartDate] = useState(initialTrip?.startDate ?? defaultStart);
  const [endDate, setEndDate] = useState(
    initialTrip?.endDate ?? addDays(defaultStart, 4)
  );
  const [description, setDescription] = useState(initialTrip?.description ?? '');
  const [coverImage, setCoverImage] = useState<string>(
    initialTrip?.coverImage ?? 'preset:sky'
  );
  const [coverPosition, setCoverPosition] = useState<ImagePosition>(
    initialTrip?.coverPosition ?? { ...DEFAULT_IMAGE_POSITION }
  );
  const [members, setMembers] = useState<string[]>(initialTrip?.members ?? []);
  const [memberDraft, setMemberDraft] = useState('');
  const [error, setError] = useState('');
  const coverInputRef = useRef<HTMLInputElement>(null);

  function addMember() {
    const trimmed = memberDraft.trim();
    if (!trimmed) return;
    if (!members.includes(trimmed)) {
      setMembers([...members, trimmed]);
    }
    setMemberDraft('');
  }

  async function handleUploadCover(file: File) {
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setCoverImage(dataUrl);
      setCoverPosition({ ...DEFAULT_IMAGE_POSITION });
    } catch {
      // ignore unreadable image
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError(t.errTripTitle);
      return;
    }
    if (endDate < startDate) {
      setError(t.errEndDateAfterStart);
      return;
    }
    const finalMembers = memberDraft.trim()
      ? [...new Set([...members, memberDraft.trim()])]
      : members;

    const isUploadedPhoto = coverImage.startsWith('data:image/');

    onSave(
      {
        title: title.trim(),
        startDate,
        endDate,
        description: description.trim() || undefined,
        coverImage: coverImage || undefined,
        coverPosition: isUploadedPhoto ? coverPosition : undefined,
        members: finalMembers.length > 0 ? finalMembers : undefined,
      },
      initialTrip?.id
    );
  }

  const isUploadedCover = coverImage.startsWith('data:image/');

  return (
    <BottomSheet
      title={initialTrip ? t.editTripTitle : t.newTripTitle}
      onClose={onClose}
      closeLabel={t.cancel}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        {/* Cover photo preview & interactive position editor */}
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.tripCover}
          </label>
          {isUploadedCover ? (
            <div className="space-y-2">
              <ImagePositionEditor
                src={coverImage}
                alt={title}
                shape="banner"
                position={coverPosition}
                onChange={setCoverPosition}
                dragHint={t.dragImageHint}
                zoomLabel={t.zoomLabel}
                resetLabel={t.resetPosition}
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-sky-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ImagePlus className="h-3.5 w-3.5" /> {t.uploadCover}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCoverImage('preset:sky');
                    setCoverPosition({ ...DEFAULT_IMAGE_POSITION });
                  }}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                >
                  {t.removeCover}
                </button>
              </div>
            </div>
          ) : (
            <div className="relative h-28 w-full overflow-hidden rounded-2xl border-2 border-slate-200 dark:border-slate-700">
              {renderTripCover(coverImage, title)}
              <div className="absolute bottom-2 right-2 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur hover:bg-slate-900"
                >
                  <ImagePlus className="h-3.5 w-3.5" /> {t.uploadCover}
                </button>
              </div>
            </div>
          )}
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                handleUploadCover(file);
                e.target.value = '';
              }
            }}
          />

          <div className="mt-2 flex flex-wrap gap-1.5">
            {Object.entries(COVER_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCoverImage(key)}
                className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${preset.gradient} text-sm transition ${
                  coverImage === key
                    ? 'ring-2 ring-sky-500 ring-offset-2 dark:ring-offset-slate-900'
                    : 'opacity-80 hover:opacity-100'
                }`}
                title={preset.label}
              >
                {preset.emoji}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.tripName}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.tripNamePlaceholder}
            className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        {/* Stacked on mobile, 2-col on desktop so date inputs never overlap & match full width */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
              {t.startDate}
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (e.target.value > endDate) {
                  setEndDate(addDays(e.target.value, 2));
                }
              }}
              className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
              {t.endDate}
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Members */}
        <div>
          <label className="mb-1 flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-400">
            <Users className="h-3.5 w-3.5 text-indigo-500" />
            {t.membersLabel}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={memberDraft}
              onChange={(e) => setMemberDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addMember();
                }
              }}
              placeholder={t.membersPlaceholder}
              className="min-w-0 flex-1 rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={addMember}
              className="shrink-0 rounded-2xl border-2 border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          {members.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {members.map((m) => (
                <span
                  key={m}
                  className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                >
                  {m}
                  <button
                    type="button"
                    onClick={() => setMembers(members.filter((x) => x !== m))}
                    className="rounded-full p-0.5 hover:bg-indigo-200/70 dark:hover:bg-indigo-900"
                    aria-label={`Remove ${m}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <p className="mt-1 text-[11px] text-slate-400">{t.membersHint}</p>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.notesOptional}
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.tripNotesPlaceholder}
            className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between pt-2">
          {initialTrip && onDelete ? (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(t.confirmDeleteTrip(initialTrip.title))) {
                  onDelete(initialTrip.id);
                }
              }}
              className="inline-flex items-center gap-1 rounded-2xl px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
            >
              <Trash2 className="h-3.5 w-3.5" /> {t.deleteTrip}
            </button>
          ) : (
            <div />
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="pop-btn rounded-2xl border-2 border-sky-700 bg-sky-500 px-4 py-2 text-sm font-bold text-white hover:bg-sky-400"
            >
              {initialTrip ? t.saveTrip : t.createTrip}
            </button>
          </div>
        </div>
      </form>
    </BottomSheet>
  );
}
