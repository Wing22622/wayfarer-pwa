import { useRef, useState } from 'react';
import { ImagePlus, LogOut, Trash2, User } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { ImagePosition, UserProfile } from '../types/trip';
import { BottomSheet } from './BottomSheet';
import {
  DEFAULT_IMAGE_POSITION,
  ImagePositionEditor,
} from './ImagePositionEditor';
import { UserAvatar } from './UserAvatar';

interface ProfileModalProps {
  profile: UserProfile;
  t: Translations;
  onClose: () => void;
  onSave: (patch: {
    username: string;
    photoUrl?: string | null;
    photoPosition?: ImagePosition | null;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

async function compressAvatarImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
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

export function ProfileModal({
  profile,
  t,
  onClose,
  onSave,
  onSignOut,
}: ProfileModalProps) {
  const [username, setUsername] = useState(profile.username);
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(profile.photoUrl);
  const [photoPosition, setPhotoPosition] = useState<ImagePosition>(
    profile.photoPosition ?? { ...DEFAULT_IMAGE_POSITION }
  );
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFilePick(file: File) {
    try {
      const dataUrl = await compressAvatarImage(file);
      setPhotoUrl(dataUrl);
      setPhotoPosition({ ...DEFAULT_IMAGE_POSITION });
    } catch {
      // ignore invalid image
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        username: username.trim() || 'Traveler',
        photoUrl: photoUrl ?? null,
        photoPosition: photoUrl ? photoPosition : null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      title={t.editProfile}
      titleIcon={<User className="h-5 w-5 text-sky-500" />}
      onClose={onClose}
      closeLabel={t.cancel}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        {/* Avatar + Interactive Position Editor */}
        <div>
          <label className="mb-2 block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.profilePhoto}
          </label>

          {photoUrl ? (
            <ImagePositionEditor
              src={photoUrl}
              alt={username}
              shape="circle"
              position={photoPosition}
              onChange={setPhotoPosition}
              dragHint={t.dragImageHint}
              zoomLabel={t.zoomLabel}
              resetLabel={t.resetPosition}
            />
          ) : (
            <div className="flex justify-center py-2">
              <UserAvatar
                profile={{ ...profile, username, photoUrl: undefined }}
                size="lg"
                className="h-24 w-24 text-3xl"
              />
            </div>
          )}

          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-sky-200 bg-sky-50 px-3.5 py-1.5 text-xs font-bold text-sky-700 transition hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              {t.uploadPhoto}
            </button>
            {photoUrl && (
              <button
                type="button"
                onClick={() => {
                  setPhotoUrl(undefined);
                  setPhotoPosition({ ...DEFAULT_IMAGE_POSITION });
                }}
                className="inline-flex items-center gap-1 rounded-2xl border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:border-rose-300 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.removeCover}
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                handleFilePick(file);
                e.target.value = '';
              }
            }}
          />
        </div>

        {/* Username */}
        <div>
          <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-400">
            {t.usernameLabel}
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={40}
            placeholder="Traveler"
            className="w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          {profile.email && (
            <p className="mt-1 text-[11px] text-slate-400">{profile.email}</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t-2 border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={async () => {
              await onSignOut();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t.signOut}
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="pop-btn rounded-2xl border-2 border-sky-700 bg-sky-500 px-4 py-2 text-xs font-bold text-white hover:bg-sky-400 disabled:opacity-60"
            >
              {t.saveChanges}
            </button>
          </div>
        </div>
      </form>
    </BottomSheet>
  );
}
