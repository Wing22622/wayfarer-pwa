import { useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Link2,
  LogOut,
  RefreshCw,
  Share2,
  Shield,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { Trip, TripMemberRole, UserProfile } from '../types/trip';
import { BottomSheet } from './BottomSheet';
import { UserAvatar } from './UserAvatar';

interface ShareTripModalProps {
  trip: Trip;
  currentUid: string | null;
  profilesMap: Map<string, UserProfile>;
  t: Translations;
  onClose: () => void;
  onSignIn: () => void;
  onUploadToCloud: () => Promise<void>;
  onCreateOrUpdateInvite: (
    role: 'editor' | 'viewer',
    regenerate?: boolean
  ) => Promise<void>;
  onRevokeInvite: () => Promise<void>;
  onChangeMemberRole: (uid: string, role: TripMemberRole) => Promise<void>;
  onRemoveMember: (uid: string) => Promise<void>;
}

export function ShareTripModal({
  trip,
  currentUid,
  profilesMap,
  t,
  onClose,
  onSignIn,
  onUploadToCloud,
  onCreateOrUpdateInvite,
  onRevokeInvite,
  onChangeMemberRole,
  onRemoveMember,
}: ShareTripModalProps) {
  const [inviteRole, setInviteRole] = useState<'editor' | 'viewer'>(
    trip.inviteRole ?? 'editor'
  );
  const [copiedType, setCopiedType] = useState<'link' | 'code' | null>(null);
  const [busy, setBusy] = useState(false);

  const isOwner = Boolean(trip.isCloud && currentUid && trip.ownerUid === currentUid);
  const memberUids = trip.memberUids ?? [];
  const memberRoles = trip.memberRoles ?? {};

  const shareUrl = trip.inviteCode
    ? `${window.location.origin}/?join=${trip.inviteCode}`
    : '';

  async function copyText(text: string, kind: 'link' | 'code') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <BottomSheet
      title={t.shareTripTitle}
      titleIcon={<Share2 className="h-5 w-5 text-sky-500" />}
      onClose={onClose}
      closeLabel={t.cancel}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4 p-5">
        {!currentUid ? (
          <div className="rounded-3xl border-2 border-sky-200 bg-sky-50/70 p-4 text-center dark:border-sky-800 dark:bg-sky-950/30">
            <Users className="mx-auto h-8 w-8 text-sky-500" />
            <p className="mt-2 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-300">
              {t.signInToShareHint}
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="pop-btn mt-3 inline-flex items-center gap-1.5 rounded-2xl border-2 border-sky-700 bg-sky-500 px-4 py-2 text-xs font-bold text-white hover:bg-sky-400"
            >
              {t.signInGoogle}
            </button>
          </div>
        ) : !trip.isCloud ? (
          <div className="rounded-3xl border-2 border-indigo-200 bg-indigo-50/70 p-4 text-center dark:border-indigo-800 dark:bg-indigo-950/30">
            <CloudUpload className="mx-auto h-8 w-8 text-indigo-500" />
            <p className="mt-2 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-300">
              {t.localTripShareHint}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onUploadToCloud();
                } finally {
                  setBusy(false);
                }
              }}
              className="pop-btn mt-3 inline-flex items-center gap-1.5 rounded-2xl border-2 border-indigo-700 bg-indigo-500 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-400 disabled:opacity-60"
            >
              <CloudUpload className="h-4 w-4" />
              {t.uploadToCloud}
            </button>
          </div>
        ) : (
          <>
            {/* Invite Link & Code Section (Owner controls) */}
            {isOwner && (
              <div className="space-y-3 rounded-3xl border-2 border-sky-200 bg-sky-50/50 p-3.5 dark:border-sky-900/60 dark:bg-sky-950/20">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                    <Link2 className="h-3.5 w-3.5 text-sky-500" />
                    {t.inviteLinkLabel}
                  </span>
                  <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-[11px] font-bold dark:border-slate-700 dark:bg-slate-900">
                    {(['editor', 'viewer'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setInviteRole(r);
                          if (trip.inviteCode) {
                            setBusy(true);
                            try {
                              await onCreateOrUpdateInvite(r, false);
                            } finally {
                              setBusy(false);
                            }
                          }
                        }}
                        className={`rounded-lg px-2.5 py-1 transition ${
                          inviteRole === r
                            ? 'bg-sky-500 text-white'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {r === 'editor' ? t.roleEditor : t.roleViewer}
                      </button>
                    ))}
                  </div>
                </div>

                {trip.inviteCode ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-white bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {t.inviteCodeLabel}
                        </div>
                        <div className="font-display text-lg font-extrabold tracking-widest text-sky-600 dark:text-sky-400">
                          {trip.inviteCode}
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyText(trip.inviteCode!, 'code')}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:border-sky-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {copiedType === 'code' ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedType === 'code' ? t.copied : t.copyCode}
                        </button>
                        <button
                          type="button"
                          onClick={() => copyText(shareUrl, 'link')}
                          className="pop-btn inline-flex items-center gap-1 rounded-xl border-2 border-sky-700 bg-sky-500 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-sky-400"
                        >
                          {copiedType === 'link' ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Link2 className="h-3.5 w-3.5" />
                          )}
                          {copiedType === 'link' ? t.copied : t.copyLink}
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await onCreateOrUpdateInvite(inviteRole, true);
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-sky-600 dark:text-slate-400"
                      >
                        <RefreshCw className="h-3 w-3" />
                        {t.regenerateCode}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await onRevokeInvite();
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-rose-600"
                      >
                        <Trash2 className="h-3 w-3" />
                        {t.revokeLink}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onCreateOrUpdateInvite(inviteRole, true);
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="pop-btn flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-sky-700 bg-sky-500 px-4 py-2 text-xs font-bold text-white hover:bg-sky-400 disabled:opacity-60"
                  >
                    <Link2 className="h-4 w-4" />
                    {t.generateInviteLink}
                  </button>
                )}
              </div>
            )}

            {/* Members list */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400">
                <Shield className="h-3.5 w-3.5 text-indigo-500" />
                {t.tripMembersTitle} ({memberUids.length})
              </div>
              <div className="space-y-2">
                {memberUids.map((uid) => {
                  const prof = profilesMap.get(uid);
                  const role: TripMemberRole =
                    uid === trip.ownerUid
                      ? 'owner'
                      : (memberRoles[uid] ?? 'viewer');
                  const isMe = uid === currentUid;
                  return (
                    <div
                      key={uid}
                      className="flex items-center justify-between gap-2 rounded-2xl border-2 border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <UserAvatar
                          profile={prof}
                          fallbackName={isMe ? 'Me' : 'Friend'}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                            {prof?.username || (isMe ? 'You' : 'Traveler')}
                            {isMe && (
                              <span className="ml-1 text-[10px] font-semibold text-sky-500">
                                ({t.youLabel})
                              </span>
                            )}
                          </div>
                          {prof?.email && (
                            <div className="truncate text-[10px] text-slate-400">
                              {prof.email}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {role === 'owner' ? (
                          <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                            {t.roleOwner}
                          </span>
                        ) : isOwner ? (
                          <>
                            <select
                              value={role}
                              onChange={(e) =>
                                onChangeMemberRole(
                                  uid,
                                  e.target.value as TripMemberRole
                                )
                              }
                              className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <option value="editor">{t.roleEditor}</option>
                              <option value="viewer">{t.roleViewer}</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => onRemoveMember(uid)}
                              className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                              title={t.removeMember}
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {role === 'editor' ? t.roleEditor : t.roleViewer}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {!isOwner && currentUid && (
                <button
                  type="button"
                  onClick={async () => {
                    await onRemoveMember(currentUid);
                    onClose();
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t.leaveTrip}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
