'use client';

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Bell, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { menuSurfaceClass } from '@/components/ui/menu-styles';
import { cn } from '@/lib/utils';
import { notificationsApi, NotificationItem as NotificationItemType } from '@/lib/api/notifications';
import { NotificationItem } from './NotificationItem';

export function NotificationBell() {
  const t = useTranslations('Notifications');
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItemType[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click/touch (document-level, bypasses stacking context issues)
  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    // Delay to avoid closing immediately on the same click that opened it
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
    }, 0);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [open]);

  // Poll unread count every 30 seconds
  useEffect(() => {
    let cancelled = false;

    const fetchCount = async () => {
      try {
        const { count } = await notificationsApi.getUnreadCount();
        if (!cancelled) setUnreadCount(count);
      } catch {}
    };

    fetchCount();
    const interval = setInterval(fetchCount, 12_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  // When dropdown opens: load notifications + mark all read
  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const data = await notificationsApi.getAll();
        if (cancelled) return;
        setNotifications(data.items);
        setUnreadCount(0);
        notificationsApi.markAllRead().catch(() => {});
      } catch {
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [open]);

  const handleClearAll = async () => {
    try {
      await notificationsApi.clearAll();
      setNotifications([]);
    } catch {}
  };

  return (
    <div ref={containerRef} className="relative">
      <Button
        variant="soft"
        size="chip"
        className="relative w-8 shrink-0 px-0"
        onClick={() => setOpen((v) => !v)}
      >
        <Bell className="!size-4" strokeWidth={1.75} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-semibold leading-none text-white ring-2 ring-background">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <>
        <div
          className={cn(
            'fixed inset-x-2 top-16 z-50 flex max-h-[calc(100dvh-4rem-5rem)] flex-col overflow-hidden md:absolute md:inset-x-auto md:right-0 md:top-full md:mt-2 md:max-h-[480px] md:w-[380px]',
            menuSurfaceClass,
          )}
        >
          <div className="flex shrink-0 items-center justify-between px-4 pb-1 pt-3">
            <h3 className="text-[15px] font-medium">{t('title')}</h3>
            {notifications.length > 0 && (
              <button
                onClick={handleClearAll}
                className="-mr-1.5 rounded-md px-1.5 py-1 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground dark:hover:bg-white/[0.06]"
              >
                {t('clearAll')}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-1.5">
            {loading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" strokeWidth={1.75} />
                <span className="sr-only">{t('loading')}</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-1.5 px-6 py-10 text-center">
                <Bell className="mb-1 h-6 w-6 text-muted-foreground/60" strokeWidth={1.5} />
                <p className="text-sm text-foreground">{t('empty')}</p>
                <p className="text-[13px] leading-snug text-muted-foreground">{t('emptyHint')}</p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {notifications.map((n) => (
                  <NotificationItem
                    key={n.id}
                    notification={n}
                    onClose={() => setOpen(false)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Mobile only: dim/blur the page under the panel */}
        {createPortal(
          <div
            onClick={() => setOpen(false)}
            className="notifications-bg fixed inset-x-0 top-14 z-10 md:hidden"
          />,
          document.body
        )}
        </>
      )}
    </div>
  );
}
