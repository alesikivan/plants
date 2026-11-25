'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { followsApi, FollowUser } from '@/lib/api/follows';
import { getAvatarUrl } from '@/lib/api/users';
import { Search, Loader2 } from 'lucide-react';
import { ProfileAvatar } from '@/components/profile/profile-ui';
import { softDialogContentClass, softDialogHeaderClass, softDialogTitleClass } from '@/components/ui/soft-styles';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const PAGE_SIZE = 20;

interface FollowersDialogProps {
  userId: string;
  type: 'followers' | 'following';
  isOpen: boolean;
  onClose: () => void;
}

export function FollowersDialog({ userId, type, isOpen, onClose }: FollowersDialogProps) {
  const t = useTranslations('FollowersDialog');
  const [users, setUsers] = useState<FollowUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [search, setSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchPage = useCallback(async (q: string, p: number, append: boolean) => {
    const setter = append ? setLoadingMore : setLoading;
    setter(true);
    try {
      const fn = type === 'followers' ? followsApi.getFollowers : followsApi.getFollowing;
      const result = await fn(userId, { q: q || undefined, page: p, limit: PAGE_SIZE });
      setUsers((prev) => (append ? [...prev, ...result.items] : result.items));
      setTotal(result.total);
      setPage(p);
    } catch {
      // ignore
    } finally {
      setter(false);
    }
  }, [userId, type]);

  // Initial load when dialog opens
  useEffect(() => {
    if (!isOpen) return;
    setSearch('');
    setUsers([]);
    setTotal(0);
    setPage(1);
    fetchPage('', 1, false);
  }, [isOpen, userId, type]);

  // Debounced search
  const handleSearch = (value: string) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setUsers([]);
      setTotal(0);
      fetchPage(value, 1, false);
    }, 350);
  };

  const handleLoadMore = () => {
    fetchPage(search, page + 1, true);
  };

  const hasMore = users.length < total;
  const title = type === 'followers' ? t('titleFollowers') : t('titleFollowing');

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={cn(softDialogContentClass, 'max-h-[80vh]')}
        aria-describedby={undefined}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader className={softDialogHeaderClass}>
          <DialogTitle className={softDialogTitleClass}>
            {title}
            {total > 0 && <span className="ml-2 font-sans text-base text-muted-foreground">{total}</span>}
          </DialogTitle>
        </DialogHeader>

        <div className="relative mt-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            variant="soft"
            placeholder={t('searchPlaceholder')}
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9"
            autoFocus={false}
          />
        </div>

        <div className="-mx-2 mt-3 min-h-0 flex-1 space-y-0.5">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : users.length === 0 ? (
            <div className="py-10 text-center text-[15px] text-muted-foreground">
              {search
                ? t('noResults')
                : type === 'followers'
                  ? t('emptyFollowers')
                  : t('emptyFollowing')}
            </div>
          ) : (
            <>
              {users.map((u) => (
                <Link
                  key={u.id}
                  href={`/profile/${u.id}`}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted dark:hover:bg-white/[0.05]"
                >
                  <ProfileAvatar src={u.avatar ? getAvatarUrl(u.avatar) : null} name={u.name} size={36} />
                  <span className="min-w-0 truncate text-[15px]">{u.name}</span>
                </Link>
              ))}

              {hasMore && (
                <div className="px-2 pb-1 pt-2">
                  <Button
                    variant="soft"
                    size="field"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="w-full"
                  >
                    {loadingMore ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      t('loadMore', { count: total - users.length })
                    )}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
