'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { User, Leaf, Layers, Search, Users as UsersIcon, X, ArrowUpDown, Clock, History, TrendingUp, Loader2 } from 'lucide-react';
import { usersApi, UserProfileWithStats } from '@/lib/api';
import { getAvatarUrl } from '@/lib/api/users';
import Image from 'next/image';
import { toast } from 'sonner';
import { trackEvent } from '@/lib/analytics';
import { Button, buttonVariants } from '@/components/ui/button';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import {
  softEmptyIconClass,
  softEmptyPanelClass,
  softEmptyTextClass,
  softEmptyTitleClass,
} from '@/components/ui/soft-styles';
import { Pagination } from '@/components/ui/pagination';

type SortOption = 'newest' | 'oldest' | 'mostPlants';

const PAGE_SIZE = 24;

const SORT_OPTIONS = [
  { value: 'mostPlants', icon: TrendingUp },
  { value: 'newest', icon: Clock },
  { value: 'oldest', icon: History },
] as const;

export default function UsersPage() {
  const t = useTranslations('UsersPage');
  const [users, setUsers] = useState<UserProfileWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('mostPlants');
  const [isSearching, setIsSearching] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    loadUsers(undefined, undefined, 1);
  }, []);

  const loadUsers = async (query?: string, sort?: SortOption, pageVal: number = 1) => {
    setIsLoading(true);
    try {
      const data = await usersApi.searchUsers(query, sort || sortBy, pageVal, PAGE_SIZE);
      setUsers(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch (error) {
      toast.error(t('error'));
      console.error('Failed to load users:', error);
    } finally {
      setIsLoading(false);
      setIsSearching(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery) trackEvent('users_searched', { query_length: searchQuery.length });
    setIsSearching(true);
    loadUsers(searchQuery, sortBy, 1);
  };

  const handleClearSearch = () => {
    trackEvent('users_search_cleared');
    setSearchQuery('');
    setIsSearching(true);
    loadUsers(undefined, sortBy, 1);
  };

  const handleSortChange = (value: SortOption) => {
    setSortBy(value);
    trackEvent('users_sorted', { sort: value });
    loadUsers(searchQuery, value, 1);
  };

  const handlePageChange = (nextPage: number) => {
    trackEvent('users_page_changed', { page: nextPage });
    loadUsers(searchQuery, sortBy, nextPage);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (isLoading && users.length === 0) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" strokeWidth={1.75} />
        <span className="sr-only">{t('search.loading')}</span>
      </div>
    );
  }

  const activeSort = SORT_OPTIONS.find((option) => option.value === sortBy) ?? SORT_OPTIONS[0];

  return (
    <div className="space-y-5 pt-6">
      {/* Header */}
      <div>
        <h1 className="font-serif text-3xl font-normal tracking-tight">{t('header.title')}</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t('header.description')}</p>
      </div>

      {/* Search + sort: one 40px row */}
      <div className="flex gap-2">
        <form onSubmit={handleSearch} className="flex min-w-0 flex-1 gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              variant="soft"
              placeholder={t('search.placeholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-10"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground dark:hover:bg-white/10"
                aria-label={t('search.clear')}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button
            type="submit"
            variant="soft"
            size="field"
            disabled={isSearching}
            className="w-10 shrink-0 px-0 sm:w-auto sm:gap-2 sm:px-4"
            title={t('search.submit')}
          >
            {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span className="hidden sm:inline">{t('search.submit')}</span>
          </Button>
        </form>

        <Select value={sortBy} onValueChange={(v) => handleSortChange(v as SortOption)}>
          <SelectTrigger
            className={cn(
              buttonVariants({ variant: 'soft', size: 'field' }),
              'w-10 shrink-0 justify-center gap-2 border-0 px-0 shadow-none sm:w-auto sm:px-4 [&>svg:last-child]:hidden sm:[&>svg:last-child]:block',
            )}
            aria-label={t('sort.label')}
          >
            <ArrowUpDown className="h-4 w-4" />
            {/* div, not span: SelectTrigger's [&>span]:line-clamp-1 would override `hidden` on phones */}
            <div className="hidden sm:block">{t(`sort.${activeSort.value}`)}</div>
          </SelectTrigger>
          <SelectContent align="end">
            {SORT_OPTIONS.map(({ value, icon: Icon }) => (
              <SelectItem key={value} value={value} textValue={t(`sort.${value}`)}>
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  {t(`sort.${value}`)}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Users */}
      {users.length === 0 ? (
        <div className={softEmptyPanelClass}>
          <UsersIcon className={softEmptyIconClass} strokeWidth={1.5} />
          <h3 className={softEmptyTitleClass}>{searchQuery ? t('empty.notFound') : t('empty.noUsers')}</h3>
          {searchQuery && <p className={softEmptyTextClass}>{t('empty.tryChanging')}</p>}
        </div>
      ) : (
        <div className={cn('grid grid-cols-1 gap-2 transition-opacity duration-200 md:grid-cols-2 lg:grid-cols-3', isLoading && 'opacity-50')}>
          {users.map((user) => (
            <Link
              key={user.id}
              href={`/profile/${user.id}`}
              onClick={() => trackEvent('user_profile_visited', { from: 'users_page' })}
              className="group flex items-center gap-3 rounded-xl bg-muted/60 px-3.5 py-3 transition-colors hover:bg-muted dark:bg-white/[0.04] dark:hover:bg-white/[0.07]"
            >
              {/* Brand-tinted circle so avatars don't melt into the gray row */}
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/15 dark:bg-primary/20">
                {user.avatar ? (
                  <Image
                    src={getAvatarUrl(user.avatar)!}
                    alt={user.name}
                    width={40}
                    height={40}
                    className="h-full w-full object-cover"
                    unoptimized
                  />
                ) : (
                  <User className="h-4 w-4 text-primary" strokeWidth={1.75} />
                )}
              </div>
              <p className="min-w-0 flex-1 truncate text-[15px] font-medium" title={user.name}>{user.name}</p>

              {/* Stats: plants · shelves · followers */}
              <div className="flex shrink-0 items-center gap-3 text-[13px] tabular-nums text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Leaf className="h-4 w-4" strokeWidth={1.75} />
                  {user.stats.totalPlants}
                </span>
                <span className="flex items-center gap-1.5">
                  <Layers className="h-4 w-4" strokeWidth={1.75} />
                  {user.stats.totalShelves}
                </span>
                <span className="flex items-center gap-1">
                  <User className="h-4 w-4" strokeWidth={1.75} />
                  {user.stats.followersCount}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {users.length > 0 && (
        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  );
}
