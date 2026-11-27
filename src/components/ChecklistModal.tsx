import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BedDouble,
  Check,
  CheckSquare,
  ExternalLink,
  ImagePlus,
  Link2,
  Lock,
  Luggage,
  Pencil,
  Plane,
  Plus,
  StickyNote,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { ChecklistCategory, ChecklistItem } from '../types/trip';

export interface ChecklistDraftPayload {
  text: string;
  category: ChecklistCategory;
  note?: string;
  url?: string;
  imageDataUrl?: string;
  visibility?: 'shared' | 'personal';
}

interface ChecklistModalProps {
  open: boolean;
  items: ChecklistItem[];
  isCloudTrip?: boolean;
  canEditShared?: boolean;
  t: Translations;
  onClose: () => void;
  onAdd: (payload: ChecklistDraftPayload) => void;
  onUpdate: (id: string, payload: ChecklistDraftPayload) => void;
  onToggle: (item: ChecklistItem) => void;
  onDelete: (id: string) => void;
}

const CAT_META: Record<
  ChecklistCategory,
  { icon: typeof Plane; bg: string; text: string; border: string }
> = {
  boarding: {
    icon: Plane,
    bg: 'bg-sky-100 dark:bg-sky-950/70',
    text: 'text-sky-700 dark:text-sky-300',
    border: 'border-sky-200 dark:border-sky-800',
  },
  stay: {
    icon: BedDouble,
    bg: 'bg-emerald-100 dark:bg-emerald-950/70',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-200 dark:border-emerald-800',
  },
  ticket: {
    icon: Ticket,
    bg: 'bg-violet-100 dark:bg-violet-950/70',
    text: 'text-violet-700 dark:text-violet-300',
    border: 'border-violet-200 dark:border-violet-800',
  },
  packing: {
    icon: Luggage,
    bg: 'bg-indigo-100 dark:bg-indigo-950/70',
    text: 'text-indigo-700 dark:text-indigo-300',
    border: 'border-indigo-200 dark:border-indigo-800',
  },
  other: {
    icon: StickyNote,
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-200 dark:border-slate-700',
  },
};

const CATEGORIES: ChecklistCategory[] = [
  'boarding',
  'stay',
  'ticket',
  'packing',
  'other',
];

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function getDisplayHost(rawUrl: string): string {
  try {
    const parsed = new URL(normalizeUrl(rawUrl));
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

async function compressChecklistImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 960;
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
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

interface SwipeableChecklistRowProps {
  item: ChecklistItem;
  isEditing: boolean;
  t: Translations;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onPreviewImage: (src: string) => void;
}

function SwipeableChecklistRow({
  item,
  isEditing,
  t,
  onToggle,
  onEdit,
  onDelete,
  onPreviewImage,
}: SwipeableChecklistRowProps) {
  const [swipeX, setSwipeX] = useState(0);
  const [swiping, setSwiping] = useState(false);
  const [removing, setRemoving] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number; baseOffset: number } | null>(
    null
  );
  const didSwipeRef = useRef(false);

  const meta = CAT_META[item.category] ?? CAT_META.other;
  const Icon = meta.icon;

  function triggerDelete() {
    if (removing) return;
    setRemoving(true);
    setSwipeX(-360);
    setTimeout(() => onDelete(), 180);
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
    const damped = raw < -108 ? -108 + (raw + 108) * 0.4 : Math.min(0, raw);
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
      style={{
        opacity: removing ? 0 : 1,
        transition: removing ? 'opacity 170ms ease-out' : undefined,
      }}
      className="relative overflow-hidden rounded-2xl"
    >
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
            aria-label={`Delete ${item.text}`}
          >
            <Trash2 className="h-5 w-5" />
            <span className="leading-none">{t.swipeToDelete}</span>
          </button>
        </div>
      )}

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
          }
        }}
        style={{
          transform: `translate3d(${swipeX}px, 0, 0)`,
          transition: swiping
            ? 'none'
            : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`pop-card flex items-start gap-3 rounded-2xl border-2 p-3 will-change-transform ${
          isEditing
            ? 'border-violet-500 bg-violet-50/70 ring-2 ring-violet-300/40 dark:border-violet-400 dark:bg-violet-950/30'
            : item.done
              ? 'border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
              : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${
            item.done
              ? 'border-emerald-600 bg-emerald-500 text-white'
              : 'border-slate-300 bg-white hover:border-violet-500 dark:border-slate-600 dark:bg-slate-950'
          }`}
          aria-label={item.done ? 'Mark undone' : 'Mark done'}
        >
          {item.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.bg} ${meta.text} ${meta.border}`}
            >
              <Icon className="h-2.5 w-2.5" />
              {t.checklistCategories[item.category]}
            </span>
            {item.visibility === 'personal' && (
              <span className="inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Lock className="h-2.5 w-2.5" />
                {t.personalReminder}
              </span>
            )}
            {item.visibility === 'shared' && (
              <span className="inline-flex items-center gap-0.5 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                <Users className="h-2.5 w-2.5" />
                {t.sharedReminder}
              </span>
            )}
          </div>

          <div
            className={`mt-1 text-sm font-bold ${
              item.done
                ? 'text-slate-400 line-through dark:text-slate-500'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {item.text}
          </div>

          {item.note && (
            <p className="mt-0.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {item.note}
            </p>
          )}

          {(item.url || item.imageDataUrl) && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {item.url && (
                <a
                  href={normalizeUrl(item.url)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex max-w-full items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 transition hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                >
                  <Link2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">{getDisplayHost(item.url)}</span>
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                </a>
              )}

              {item.imageDataUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPreviewImage(item.imageDataUrl!);
                  }}
                  className="overflow-hidden rounded-xl border-2 border-slate-200 bg-slate-100 transition hover:border-violet-400 dark:border-slate-700 dark:bg-slate-800"
                  title="View attachment"
                >
                  <img
                    src={item.imageDataUrl}
                    alt={item.text}
                    className="h-14 w-20 object-cover"
                  />
                </button>
              )}
            </div>
          )}
        </div>

        <div
          className="flex shrink-0 flex-col gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onEdit}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-violet-50 hover:text-violet-600 dark:hover:bg-violet-950/50 dark:hover:text-violet-300"
            aria-label={`Edit ${item.text}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={triggerDelete}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
            aria-label={`Delete ${item.text}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function ChecklistModal({
  open,
  items,
  isCloudTrip = false,
  canEditShared = true,
  t,
  onClose,
  onAdd,
  onUpdate,
  onToggle,
  onDelete,
}: ChecklistModalProps) {
  const [filter, setFilter] = useState<'all' | ChecklistCategory>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [url, setUrl] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [category, setCategory] = useState<ChecklistCategory>('boarding');
  const [visibility, setVisibility] = useState<'shared' | 'personal'>(
    canEditShared ? 'shared' : 'personal'
  );
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const doneCount = items.filter((i) => i.done).length;
  const filtered =
    filter === 'all' ? items : items.filter((i) => i.category === filter);
  const progressPct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  function resetForm() {
    setEditingId(null);
    setText('');
    setNote('');
    setUrl('');
    setImageDataUrl(undefined);
    setVisibility(canEditShared ? 'shared' : 'personal');
  }

  function startEdit(item: ChecklistItem) {
    setEditingId(item.id);
    setText(item.text);
    setNote(item.note ?? '');
    setUrl(item.url ?? '');
    setImageDataUrl(item.imageDataUrl);
    setCategory(item.category);
    setVisibility(item.visibility ?? (canEditShared ? 'shared' : 'personal'));
  }

  async function handleImagePick(file: File) {
    try {
      const dataUrl = await compressChecklistImage(file);
      setImageDataUrl(dataUrl);
    } catch {
      // ignore unreadable image
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const payload: ChecklistDraftPayload = {
      text: text.trim(),
      category,
      note: note.trim() || undefined,
      url: url.trim() || undefined,
      imageDataUrl,
      visibility: isCloudTrip
        ? canEditShared
          ? visibility
          : 'personal'
        : undefined,
    };

    if (editingId) {
      onUpdate(editingId, payload);
    } else {
      onAdd(payload);
    }
    resetForm();
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[1250] overflow-hidden">
          {/* GPU-composited circular reveal anchored at bottom-right FAB without 42x texture blowup */}
          <motion.div
            initial={{ scale: 0, opacity: 0.9 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0.9 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: '100% 100%' }}
            className="pointer-events-none fixed inset-0 bg-[#fdfbf7] will-change-transform dark:bg-[#171923]"
          />

          {/* Checklist content */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18, delay: 0.05 }}
            className="relative z-10 flex h-full w-full flex-col pt-[calc(env(safe-area-inset-top)+8px)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b-2 border-slate-200 px-4 py-3.5 sm:px-6 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-violet-700 bg-violet-500 text-white">
                  <CheckSquare className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    {t.checklistTitle}
                  </h2>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {t.checklistReady(doneCount, items.length)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="pop-card flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                aria-label={t.cancel}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Progress Bar */}
            <div className="h-1.5 w-full bg-slate-200/80 dark:bg-slate-800">
              <motion.div
                className="h-full bg-gradient-to-r from-violet-500 to-emerald-500"
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
              />
            </div>

            <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col overflow-hidden p-4 sm:p-6">
              {/* Add / Edit form */}
              <form
                onSubmit={handleSubmit}
                className={`pop-card mb-4 space-y-2.5 rounded-3xl border-2 bg-white p-3.5 dark:bg-slate-900 ${
                  editingId
                    ? 'border-violet-400 dark:border-violet-500'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {CATEGORIES.map((c) => {
                      const meta = CAT_META[c];
                      const Icon = meta.icon;
                      const active = category === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCategory(c)}
                          className={`inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[11px] font-bold transition ${
                            active
                              ? 'border-violet-600 bg-violet-500 text-white'
                              : `${meta.bg} ${meta.text} ${meta.border} opacity-85 hover:opacity-100`
                          }`}
                        >
                          <Icon className="h-3 w-3" />
                          {t.checklistCategories[c]}
                        </button>
                      );
                    })}
                  </div>

                  {/* Shared vs Personal visibility toggle for cloud trips */}
                  {isCloudTrip && (
                    <div className="inline-flex rounded-full border-2 border-slate-200 bg-slate-50 p-0.5 text-[10px] font-bold dark:border-slate-700 dark:bg-slate-950">
                      {canEditShared && (
                        <button
                          type="button"
                          onClick={() => setVisibility('shared')}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition ${
                            visibility === 'shared'
                              ? 'bg-sky-500 text-white'
                              : 'text-slate-500'
                          }`}
                        >
                          <Users className="h-2.5 w-2.5" />
                          {t.sharedReminder}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setVisibility('personal')}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition ${
                          visibility === 'personal' || !canEditShared
                            ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                            : 'text-slate-500'
                        }`}
                      >
                        <Lock className="h-2.5 w-2.5" />
                        {t.personalReminder}
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={t.checklistPlaceholder}
                    className="w-full flex-1 rounded-2xl border-2 border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-violet-400 dark:focus:bg-slate-900"
                  />
                  <div className="flex gap-1.5">
                    {editingId && (
                      <button
                        type="button"
                        onClick={resetForm}
                        className="rounded-2xl border-2 border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        {t.cancel}
                      </button>
                    )}
                    <button
                      type="submit"
                      className="pop-btn inline-flex flex-1 items-center justify-center gap-1 rounded-2xl border-2 border-violet-700 bg-violet-500 px-4 py-2 text-xs font-bold text-white hover:bg-violet-400 sm:flex-none"
                    >
                      {editingId ? (
                        <>
                          <Check className="h-4 w-4" strokeWidth={2.8} />
                          {t.saveChanges}
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4" strokeWidth={2.8} />
                          {t.checklistAddBtn}
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Multiline description: Return key inserts a new line instead of submitting */}
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t.checklistNotePlaceholder}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-violet-400 dark:focus:bg-slate-900"
                />

                {/* Optional URL & Image attachment row */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-[160px] flex-1">
                    <Link2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder={t.checklistUrlPlaceholder}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-violet-400 dark:focus:bg-slate-900"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:border-violet-400 hover:text-violet-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-violet-400"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-violet-500" />
                    {t.checklistAddImage}
                  </button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleImagePick(file);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>

                {imageDataUrl && (
                  <div className="relative inline-block">
                    <img
                      src={imageDataUrl}
                      alt="Attachment preview"
                      className="h-16 w-24 rounded-xl border-2 border-violet-300 object-cover dark:border-violet-700"
                    />
                    <button
                      type="button"
                      onClick={() => setImageDataUrl(undefined)}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white shadow"
                      aria-label={t.removeCover}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </form>

              {/* Category filter tabs */}
              <div className="thin-scrollbar mb-3 flex gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`shrink-0 rounded-full border-2 px-3 py-1 text-xs font-bold transition ${
                    filter === 'all'
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {t.checklistAll} ({items.length})
                </button>
                {CATEGORIES.map((c) => {
                  const count = items.filter((i) => i.category === c).length;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFilter(c)}
                      className={`shrink-0 rounded-full border-2 px-3 py-1 text-xs font-bold transition ${
                        filter === c
                          ? 'border-slate-900 bg-slate-900 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {t.checklistCategories[c]} {count > 0 ? `(${count})` : ''}
                    </button>
                  );
                })}
              </div>

              {/* Checklist items with swipe-to-delete */}
              <div className="thin-scrollbar flex-1 space-y-2 overflow-y-auto pb-16">
                {filtered.length === 0 ? (
                  <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white/60 px-6 py-10 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
                    {t.checklistEmpty}
                  </div>
                ) : (
                  filtered.map((item) => (
                    <SwipeableChecklistRow
                      key={item.id}
                      item={item}
                      isEditing={editingId === item.id}
                      t={t}
                      onToggle={() => onToggle(item)}
                      onEdit={() => startEdit(item)}
                      onDelete={() => {
                        if (editingId === item.id) resetForm();
                        onDelete(item.id);
                      }}
                      onPreviewImage={(src) => setLightboxImage(src)}
                    />
                  ))
                )}
              </div>
            </div>
          </motion.div>

          {/* Fullscreen image preview lightbox for QR codes / tickets */}
          <AnimatePresence>
            {lightboxImage && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setLightboxImage(null)}
                className="fixed inset-0 z-[1350] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
              >
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  className="fixed right-4 top-[calc(env(safe-area-inset-top)+16px)] flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                  aria-label={t.cancel}
                >
                  <X className="h-5 w-5" />
                </button>
                <motion.img
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  src={lightboxImage}
                  alt="Attachment"
                  onClick={(e) => e.stopPropagation()}
                  className="max-h-[85dvh] max-w-full rounded-2xl object-contain shadow-2xl"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </AnimatePresence>
  );
}
