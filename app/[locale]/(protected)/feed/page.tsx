'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useQueryClient, InfiniteData } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import { FeedItem, FeedFilters, FeedResponse } from '@/lib/api/feed';
import { bookmarksApi } from '@/lib/api/bookmarks';
import { genusApi, Genus } from '@/lib/api/genus';
import { varietyApi, Variety } from '@/lib/api/variety';
import { FeedCard } from '@/components/feed/FeedCard';
import { useAuthStore } from '@/lib/store/authStore';
import { useFeed, feedKeys, FeedMode } from '@/lib/hooks/useFeed';
import { useNewItemsProbe } from '@/lib/hooks/useNewItemsProbe';
import { Globe, Users, Rss, RefreshCw, Bookmark, ArrowUp, SlidersHorizontal, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { comboboxSoftTriggerClass } from '@/components/ui/combobox';
import {
  softEmptyIconClass,
  softEmptyPanelButtonClass,
  softEmptyPanelClass,
  softEmptyTextClass,
  softEmptyTitleClass,
} from '@/components/ui/soft-styles';
import { trackEvent } from '@/lib/analytics';
import { Button, buttonVariants } from '@/components/ui/button';
import { ComboBox } from '@/components/ui/combobox';

const STORAGE_KEY = (mode: FeedMode) => `feedLastSeen_${mode}`;

// Same segmented-control look as the tabs on /plants
const tabClass = 'flex h-9 items-center gap-2 rounded-lg px-3.5 text-[15px] transition-colors';
const tabActiveClass = 'bg-background font-medium text-foreground shadow-sm dark:bg-white/[0.12]';
const tabIdleClass = 'text-muted-foreground hover:text-foreground';

export default function FeedPage() {
  const t = useTranslations('FeedPage');
  const user = useAuthStore((state) => state.user);
  const language = user?.preferredLanguage || 'ru';
  const locale = useLocale();
  const queryClient = useQueryClient();

  // Mode state
  const [mode, setMode] = useState<FeedMode>('global');
  const [lastSeenDate, setLastSeenDate] = useState<Date | null>(null);

  // Filters
  const [showFilters, setShowFilters] = useState(false);
  const [genusFilter, setGenusFilter] = useState('');
  const [varietyFilter, setVarietyFilter] = useState('');
  const [genusSearch, setGenusSearch] = useState('');
  const [varietySearch, setVarietySearch] = useState('');
  const [genera, setGenera] = useState<Genus[]>([]);
  const [varieties, setVarieties] = useState<Variety[]>([]);
  const [generaLoading, setGeneraLoading] = useState(false);

  // Pull-to-refresh state
  const [pullY, setPullY] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const touchStartYRef = useRef(0);
  const newItemIdsRef = useRef<Set<string>>(new Set());
  const isLoadingNewItemsRef = useRef(false);
  const PULL_THRESHOLD = 70;

  const [showScrollTop, setShowScrollTop] = useState(false);

  // Build active filters
  const activeFilters: FeedFilters = useMemo(
    () => ({
      genusId: genusFilter || undefined,
      varietyId: varietyFilter || undefined,
    }),
    [genusFilter, varietyFilter],
  );

  // Infinite queries for each mode
  const globalQuery = useFeed('global', activeFilters);
  const followingQuery = useFeed('following', activeFilters);
  const savedQuery = useFeed('saved', activeFilters);

  // Select active query based on mode
  const activeQuery = mode === 'global' ? globalQuery : mode === 'following' ? followingQuery : savedQuery;

  // Derive flat items list from pages
  const items = useMemo(
    () => activeQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [activeQuery.data],
  );

  // New items probe (disabled for 'saved' mode)
  const probe = useNewItemsProbe(mode, activeFilters, mode !== 'saved');

  // Scroll top button handler
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const scrollingUp = y < lastY;
      setShowScrollTop(scrollingUp && y > 400);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Save scroll position continuously and on visibility change
  useEffect(() => {
    const saveScroll = () => {
      sessionStorage.setItem(`feedScroll_${mode}`, String(window.scrollY));
    };

    // Save on page visibility change (tab switching, before Back)
    document.addEventListener('visibilitychange', saveScroll);

    // Save before navigation
    window.addEventListener('beforeunload', saveScroll);

    // Save periodically to ensure capture on fast navigation
    const interval = setInterval(saveScroll, 1000);

    return () => {
      document.removeEventListener('visibilitychange', saveScroll);
      window.removeEventListener('beforeunload', saveScroll);
      clearInterval(interval);
    };
  }, [mode]);

  // Restore scroll position on mount or mode switch
  useEffect(() => {
    // Small delay to let DOM render
    const timer = setTimeout(() => {
      const cachedData = queryClient.getQueryData(feedKeys.tab(mode, activeFilters));
      const savedY = sessionStorage.getItem(`feedScroll_${mode}`);

      if (cachedData && savedY) {
        window.scrollTo({ top: parseInt(savedY, 10), behavior: 'instant' });
        sessionStorage.removeItem(`feedScroll_${mode}`);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [mode]); // intentionally omit activeFilters — restore only on mode switch

  // Initialize lastSeenDate from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY(mode));
    if (stored) {
      setLastSeenDate(new Date(stored));
    }
  }, []);

  // Reset on mode switch and read last-seen timestamp
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY(mode));
    setLastSeenDate(stored ? new Date(stored) : null);
    // Reset filters on tab switch
    setGenusFilter('');
    setVarietyFilter('');
    setGenusSearch('');
    setVarietySearch('');
    setShowFilters(false);
    probe.reset();
  }, [mode]);

  // Update last-seen timestamp 3 seconds after landing on the page
  useEffect(() => {
    if (mode === 'saved') return;
    const timer = setTimeout(() => {
      localStorage.setItem(STORAGE_KEY(mode), new Date().toISOString());
    }, 3000);
    return () => clearTimeout(timer);
  }, [mode]);

  // Pull-to-refresh handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (window.scrollY === 0) {
      touchStartYRef.current = e.touches[0].clientY;
      setIsPulling(true);
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isPulling) return;
    const delta = e.touches[0].clientY - touchStartYRef.current;
    if (delta > 0) {
      setPullY(Math.min(delta * 0.5, PULL_THRESHOLD + 20));
    }
  }, [isPulling]);

  const handleTouchEnd = useCallback(() => {
    if (!isPulling) return;
    setIsPulling(false);
    if (pullY >= PULL_THRESHOLD) {
      setPullY(0);
      handleRefresh();
    } else {
      setPullY(0);
    }
  }, [isPulling, pullY]);

  const handleRefresh = useCallback(async () => {
    if (activeQuery.isFetching) return;
    setIsRefreshing(true);
    // Save current item IDs before refresh
    const oldItemIds = new Set(items.map(i => i._id));
    await queryClient.invalidateQueries({ queryKey: ['feed', mode] });
    window.scrollTo({ top: 0, behavior: 'instant' });
    probe.reset();

    // After items load, find new ones
    if (mode !== 'saved') {
      setTimeout(() => {
        const newIds = new Set<string>();
        const newItems = queryClient.getQueryData<InfiniteData<FeedResponse>>(
          feedKeys.tab(mode, activeFilters)
        );
        newItems?.pages[0]?.items.forEach(item => {
          if (!oldItemIds.has(item._id)) {
            newIds.add(item._id);
          }
        });
        newItemIdsRef.current = newIds;

        const now = new Date();
        localStorage.setItem(STORAGE_KEY(mode), now.toISOString());
        setLastSeenDate(now);

        // Clear new items after 3 seconds
        setTimeout(() => {
          newItemIdsRef.current.clear();
        }, 3000);
      }, 100);
    }
    trackEvent('feed_refreshed', { mode });
    setIsRefreshing(false);
  }, [mode, activeQuery.isFetching, queryClient, probe, items, activeFilters]);

  // Handle "New items" button click
  const handleNewItems = useCallback(async () => {
    // Prevent multiple clicks
    if (isLoadingNewItemsRef.current) return;
    isLoadingNewItemsRef.current = true;

    // Scroll to top first (synchronous, no await)
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Then load new items
    const oldItemIds = new Set(items.map(i => i._id));

    await queryClient.invalidateQueries({ queryKey: ['feed', mode] });
    probe.reset();

    // After items load, find new ones
    if (mode !== 'saved') {
      setTimeout(() => {
        const newIds = new Set<string>();
        const newItems = queryClient.getQueryData<InfiniteData<FeedResponse>>(
          feedKeys.tab(mode, activeFilters)
        );
        newItems?.pages[0]?.items.forEach(item => {
          if (!oldItemIds.has(item._id)) {
            newIds.add(item._id);
          }
        });
        newItemIdsRef.current = newIds;

        const now = new Date();
        localStorage.setItem(STORAGE_KEY(mode), now.toISOString());
        setLastSeenDate(now);

        // Unblock button and clear new items after 3 seconds
        setTimeout(() => {
          newItemIdsRef.current.clear();
          isLoadingNewItemsRef.current = false;
        }, 3000);
      }, 100);
    }
  }, [mode, queryClient, probe, items, activeFilters]);

  // Infinite scroll
  const loaderRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = loaderRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && activeQuery.hasNextPage && !activeQuery.isFetchingNextPage) {
          activeQuery.fetchNextPage();
        }
      },
      { rootMargin: '400px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [activeQuery.hasNextPage, activeQuery.isFetchingNextPage, activeQuery.fetchNextPage]);

  // Load genera when filter panel opens
  useEffect(() => {
    if (showFilters && genera.length === 0 && !generaLoading) {
      setGeneraLoading(true);
      genusApi
        .getAll()
        .then((data) => {
          setGenera(data);
          setGeneraLoading(false);
        })
        .catch(() => setGeneraLoading(false));
    }
  }, [showFilters]);

  // Load varieties when genus is selected
  useEffect(() => {
    if (genusFilter) {
      varietyApi.getAll(genusFilter).then(setVarieties).catch(() => {});
    } else {
      setVarieties([]);
      if (varietyFilter) {
        setVarietyFilter('');
      }
    }
  }, [genusFilter]);

  const genusOptions = useMemo(() => {
    const q = genusSearch.toLowerCase();
    const getDisplayName = (nameRu: string, nameEn: string) =>
      locale === 'ru' ? `${nameRu} / ${nameEn}` : nameEn;
    return genera
      .filter((g) => !q || g.nameRu.toLowerCase().includes(q) || g.nameEn.toLowerCase().includes(q))
      .map((g) => ({ value: g._id, label: getDisplayName(g.nameRu, g.nameEn) }));
  }, [genera, genusSearch, locale]);

  const varietyOptions = useMemo(() => {
    const q = varietySearch.toLowerCase();
    const getDisplayName = (nameRu: string, nameEn: string) =>
      locale === 'ru' ? `${nameRu} / ${nameEn}` : nameEn;
    return varieties
      .filter((v) => !q || v.nameRu.toLowerCase().includes(q) || v.nameEn.toLowerCase().includes(q))
      .map((v) => ({ value: v._id, label: getDisplayName(v.nameRu, v.nameEn) }));
  }, [varieties, varietySearch, locale]);

  const handleGenusChange = (value: string) => {
    setGenusFilter(value);
    setGenusSearch('');
    setVarietyFilter('');
    setVarietySearch('');
  };

  const handleVarietyChange = (value: string) => {
    setVarietyFilter(value);
    setVarietySearch('');
  };

  const clearFilters = () => {
    setGenusFilter('');
    setVarietyFilter('');
    setGenusSearch('');
    setVarietySearch('');
  };

  const hasActiveFilters = genusFilter !== '' || varietyFilter !== '';

  const isNew = (item: FeedItem): boolean => {
    // If this item was marked as new during refresh, show it as new
    if (newItemIdsRef.current.has(item._id)) {
      return true;
    }
    // Otherwise check against lastSeenDate
    if (!lastSeenDate) return false;
    return new Date(item.createdAt) > lastSeenDate;
  };

  const handleBookmarkToggle = useCallback(
    async (itemId: string, itemType: 'plant' | 'plant_history') => {
      const queryKey = feedKeys.tab(mode, activeFilters);
      const current = items.find((i) => i._id === itemId && i.type === itemType);

      if (current) {
        trackEvent(current.isBookmarked ? 'feed_item_unbookmarked' : 'feed_item_bookmarked', { type: itemType });
      }

      // Snapshot for rollback
      const previous = queryClient.getQueryData(queryKey);

      // Optimistic update
      queryClient.setQueryData<InfiniteData<FeedResponse>>(queryKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            items: page.items.map((item) =>
              item._id === itemId && item.type === itemType
                ? { ...item, isBookmarked: !item.isBookmarked }
                : item,
            ),
          })),
        };
      });

      try {
        await bookmarksApi.toggle(itemType, itemId);

        // If we're in saved mode and unbookmarked, remove from list
        if (mode === 'saved') {
          queryClient.setQueryData<InfiniteData<FeedResponse>>(queryKey, (old) => {
            if (!old) return old;
            return {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                items: page.items.filter((item) => !(item._id === itemId && item.type === itemType)),
              })),
            };
          });
        }
      } catch {
        // Revert optimistic update on error
        queryClient.setQueryData(queryKey, previous);
      }
    },
    [mode, activeFilters, items, queryClient],
  );

  const tabs: { mode: FeedMode; icon: typeof Globe; label: string }[] = [
    { mode: 'global', icon: Globe, label: t('tabs.global') },
    { mode: 'following', icon: Users, label: t('tabs.following') },
    { mode: 'saved', icon: Bookmark, label: t('tabs.saved') },
  ];
  const isEmpty = !activeQuery.isLoading && !activeQuery.isFetchingNextPage && !activeQuery.hasNextPage && items.length === 0;

  return (
    <>
      {/* Floating pill: "N new" when the probe found fresh posts, otherwise "back to top" while scrolling up */}
      {probe.newCount > 0 ? (
        <button
          onClick={handleNewItems}
          aria-label={t('newItems', { count: probe.newCount })}
          className={cn(
            buttonVariants({ variant: 'flat', size: 'field' }),
            'fixed bottom-[95px] left-1/2 z-50 -translate-x-1/2 gap-1.5 rounded-full pl-3.5 pr-4 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)] animate-in slide-in-from-bottom-2 sm:bottom-8 sm:left-4 sm:translate-x-0',
          )}
        >
          <ArrowUp />
          {t('newItems', { count: probe.newCount })}
        </button>
      ) : (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={t('scrollTop')}
          className={cn(
            'fixed bottom-[95px] left-1/2 z-50 flex h-10 -translate-x-1/2 items-center justify-center gap-1.5 rounded-full bg-background px-3 text-[15px] text-foreground/80 shadow-[0_8px_24px_-10px_rgba(0,0,0,0.3)] ring-1 ring-border/70 transition-all duration-300 hover:text-foreground sm:bottom-8 sm:left-4 sm:translate-x-0 sm:pl-3 sm:pr-4 dark:bg-neutral-800 dark:ring-white/10',
            showScrollTop ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0',
          )}
        >
          <ArrowUp className="h-4 w-4" />
          <span className="hidden sm:inline">{t('scrollTop')}</span>
        </button>
      )}

      <div
        className="mx-auto max-w-xl"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Pull-to-refresh indicator */}
        <div
          className="flex items-center justify-center overflow-hidden"
          style={{
            height: isRefreshing ? 48 : pullY > 0 ? pullY : 0,
            transition: isPulling ? 'none' : 'height 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
          }}
        >
          <RefreshCw
            className={cn('h-5 w-5 text-muted-foreground', isRefreshing && 'animate-spin')}
            style={{
              transform: !isRefreshing ? `rotate(${(pullY / PULL_THRESHOLD) * 360}deg)` : undefined,
              transition: isPulling ? 'none' : 'transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
              opacity: isRefreshing ? 1 : Math.min(pullY / PULL_THRESHOLD, 1),
            }}
          />
        </div>

        {/* Header */}
        <h1 className="mb-5 font-serif text-3xl font-normal tracking-tight">{t('header.title')}</h1>

        {/* Mode tabs + filter toggle (same 40px segmented control as on /plants) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex h-10 w-fit gap-0.5 rounded-[10px] bg-muted p-0.5 dark:bg-white/[0.06]">
            {tabs.map(({ mode: tabMode, icon: Icon, label }) => (
              <button
                key={tabMode}
                onClick={() => {
                  setMode(tabMode);
                  trackEvent('feed_tab_switched', { tab: tabMode });
                }}
                className={cn(tabClass, mode === tabMode ? tabActiveClass : tabIdleClass)}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span
                  className={cn(
                    'overflow-hidden whitespace-nowrap transition-all duration-300 ease-in-out sm:max-w-none sm:opacity-100',
                    mode === tabMode ? 'max-w-28 opacity-100' : 'max-w-0 opacity-0',
                  )}
                >
                  {label}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            title={t('filters.title')}
            aria-label={t('filters.title')}
            aria-expanded={showFilters}
            className={cn(
              'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] transition-colors',
              hasActiveFilters
                ? 'bg-primary/15 text-primary hover:bg-primary/20'
                : showFilters
                ? 'bg-accent text-foreground dark:bg-white/10'
                : 'bg-muted text-foreground/80 hover:bg-accent hover:text-foreground dark:bg-white/[0.06] dark:hover:bg-white/10',
            )}
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
            {hasActiveFilters && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-background" />
            )}
          </button>
        </div>

        {/* Filter panel */}
        {showFilters && (
          <div className="mt-2 grid grid-cols-1 gap-2 animate-in fade-in slide-in-from-top-1 duration-200">
            <ComboBox
              options={genusOptions}
              value={genusFilter}
              onValueChange={handleGenusChange}
              placeholder={generaLoading ? t('filters.loading') : t('filters.allGenus')}
              searchPlaceholder={t('filters.genusPlaceholder')}
              emptyText={t('filters.emptyText')}
              onSearchChange={setGenusSearch}
              className={comboboxSoftTriggerClass}
            />
            {genusFilter && varieties.length > 0 && (
              <ComboBox
                options={varietyOptions}
                value={varietyFilter}
                onValueChange={handleVarietyChange}
                placeholder={t('filters.allVariety')}
                searchPlaceholder={t('filters.varietyPlaceholder')}
                emptyText={t('filters.emptyText')}
                onSearchChange={setVarietySearch}
                className={comboboxSoftTriggerClass}
              />
            )}
            {hasActiveFilters && (
              <Button variant="soft" size="field" onClick={clearFilters} className="gap-2">
                <X className="h-4 w-4" />
                {t('filters.clear')}
              </Button>
            )}
          </div>
        )}

        {/* Feed: one card per post */}
        <div className="mt-4 space-y-4">
          {items.map((item) => (
            <FeedCard
              key={`${item.type}_${item._id}`}
              item={item}
              isNew={isNew(item)}
              language={language}
              onBookmarkToggle={() => handleBookmarkToggle(item._id, item.type as 'plant' | 'plant_history')}
            />
          ))}
        </div>

        {/* Empty states */}
        {isEmpty && (
          <div className={cn(softEmptyPanelClass, 'mt-4')}>
            {mode === 'following' ? (
              <>
                <Users className={softEmptyIconClass} strokeWidth={1.5} />
                <h3 className={softEmptyTitleClass}>{t('emptyFollowing.title')}</h3>
                <p className={softEmptyTextClass}>{t('emptyFollowing.description')}</p>
                <Button variant="soft" size="field" asChild className={softEmptyPanelButtonClass}>
                  <Link href="/users">
                    <Users className="h-4 w-4" />
                    {t('emptyFollowing.linkText')}
                  </Link>
                </Button>
              </>
            ) : mode === 'saved' ? (
              <>
                <Bookmark className={softEmptyIconClass} strokeWidth={1.5} />
                <h3 className={softEmptyTitleClass}>{t('emptySaved.title')}</h3>
                <p className={softEmptyTextClass}>{t('emptySaved.description')}</p>
              </>
            ) : (
              <>
                <Rss className={softEmptyIconClass} strokeWidth={1.5} />
                <h3 className={softEmptyTitleClass}>{t('emptyGlobal.title')}</h3>
              </>
            )}
          </div>
        )}

        {/* Loader sentinel (infinite scroll) */}
        <div ref={loaderRef} className="py-10 text-center text-[13px] text-muted-foreground">
          {(activeQuery.isFetchingNextPage || (activeQuery.isLoading && items.length === 0)) && (
            <Loader2 className="mx-auto h-5 w-5 animate-spin" />
          )}
          {!activeQuery.isFetchingNextPage && !activeQuery.hasNextPage && items.length > 0 && (
            <p>{t('endOfFeed')}</p>
          )}
        </div>
      </div>
    </>
  );
}
