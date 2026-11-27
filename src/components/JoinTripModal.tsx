import { useState } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { BottomSheet } from './BottomSheet';

interface JoinTripModalProps {
  initialCode?: string;
  signedIn: boolean;
  t: Translations;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onJoin: (code: string) => Promise<void>;
}

export function JoinTripModal({
  initialCode = '',
  signedIn,
  t,
  onClose,
  onSignIn,
  onJoin,
}: JoinTripModalProps) {
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (cleaned.length < 4) {
      setError(t.invalidInviteCode);
      return;
    }
    setError('');
    setBusy(true);
    try {
      await onJoin(cleaned);
      onClose();
    } catch {
      setError(t.invalidInviteCode);
    } finally {
      setBusy(false);
    }
  }

  return (
    <BottomSheet
      title={t.joinTripTitle}
      titleIcon={<UserPlus className="h-5 w-5 text-emerald-500" />}
      onClose={onClose}
      closeLabel={t.cancel}
      maxWidthClass="max-w-sm"
    >
      <div className="space-y-4 p-5">
        {!signedIn ? (
          <div className="space-y-3 text-center">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {t.signInToJoinHint}
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="pop-btn inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-sky-700 bg-sky-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-400"
            >
              {t.signInGoogle}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {t.joinTripHint}
            </p>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={8}
              placeholder="WF7K2P"
              className="font-display w-full rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-center text-lg font-extrabold tracking-[0.25em] text-slate-900 uppercase focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="pop-btn inline-flex items-center gap-1.5 rounded-2xl border-2 border-emerald-700 bg-emerald-500 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-400 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {t.joinTripBtn}
              </button>
            </div>
          </form>
        )}
      </div>
    </BottomSheet>
  );
}
