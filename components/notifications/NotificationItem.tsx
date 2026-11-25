'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useFormatter, useTranslations } from 'next-intl';
import { User, Bell } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getAvatarUrl } from '@/lib/api/users';
import type { NotificationItem as NotificationItemType } from '@/lib/api/notifications';

interface Props {
  notification: NotificationItemType;
  onClose: () => void;
}

export function NotificationItem({ notification, onClose }: Props) {
  const t = useTranslations('Notifications');
  const format = useFormatter();

  const timeAgo = format.relativeTime(new Date(notification.createdAt));

  // Rounded row inside the panel (redesign): hover panel, subtle tint for unread
  const baseClass = cn(
    'relative flex items-start gap-3 rounded-lg px-2.5 py-2.5 pr-7 transition-colors hover:bg-accent dark:hover:bg-white/[0.06]',
    !notification.isRead && 'bg-primary/[0.06]',
  );

  const unreadDot = !notification.isRead && (
    <span className="absolute right-3 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-primary" />
  );

  const avatarClass =
    'flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted dark:bg-white/[0.08]';

  // System notification — no actor, no navigation
  if (notification.type === 'system') {
    return (
      <div className={baseClass}>
        <div className={avatarClass}>
          <Bell className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        </div>
        <div className="min-w-0 flex-1">
          {notification.data.title && (
            <p className="text-sm font-medium leading-snug text-foreground">{notification.data.title}</p>
          )}
          {notification.data.message && (
            <p className="mt-0.5 whitespace-pre-wrap text-sm leading-snug text-muted-foreground">
              {notification.data.message}
            </p>
          )}
          <p className="mt-1 text-xs text-muted-foreground/80">{timeAgo}</p>
        </div>
        {unreadDot}
      </div>
    );
  }

  // User-triggered notifications
  const href =
    notification.type === 'new_follower' || notification.type === 'wishlist_saved'
      ? `/profile/${notification.actor?.id}`
      : `/plants/${notification.data.plantId}`;

  const actionKey = notification.type as
    | 'new_follower'
    | 'new_bookmark_plant'
    | 'new_bookmark_history'
    | 'wishlist_saved';

  return (
    <Link href={href} onClick={onClose} className={baseClass}>
      <div className={avatarClass}>
        {notification.actor?.avatar ? (
          <Image
            src={getAvatarUrl(notification.actor.avatar)!}
            alt={notification.actor.name}
            width={32}
            height={32}
            className="h-full w-full object-cover"
            unoptimized
          />
        ) : (
          <User className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug text-muted-foreground">
          <span className="font-medium text-foreground">{notification.actor?.name}</span>{' '}
          {t(`actions.${actionKey}`)}
        </p>
        <p className="mt-1 text-xs text-muted-foreground/80">{timeAgo}</p>
      </div>

      {unreadDot}
    </Link>
  );
}
