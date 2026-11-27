import type { UserProfile } from '../types/trip';
import { getFramedImageStyle } from './ImagePositionEditor';

interface UserAvatarProps {
  profile?: UserProfile | null;
  fallbackName?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'h-5 w-5 text-[9px]',
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-14 w-14 text-lg',
};

export function UserAvatar({
  profile,
  fallbackName,
  size = 'sm',
  className = '',
}: UserAvatarProps) {
  const name = profile?.username || fallbackName || '?';
  const initial = name.trim().charAt(0).toUpperCase() || '?';

  if (profile?.photoUrl) {
    return (
      <span
        className={`inline-block shrink-0 overflow-hidden rounded-full border-2 border-white bg-sky-100 shadow-xs dark:border-slate-800 dark:bg-slate-800 ${SIZE_CLASSES[size]} ${className}`}
        title={name}
      >
        <img
          src={profile.photoUrl}
          alt={name}
          style={getFramedImageStyle(profile.photoPosition)}
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-sky-500 to-indigo-500 font-extrabold text-white shadow-xs dark:border-slate-800 ${SIZE_CLASSES[size]} ${className}`}
      title={name}
    >
      {initial}
    </span>
  );
}
