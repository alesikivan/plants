'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Copy, EyeOff, Heart, Leaf, Loader2, Search, X } from 'lucide-react';
import {
  softEmptyIconClass,
  softEmptyPanelClass,
  softEmptyTextClass,
  softEmptyTitleClass,
} from '@/components/ui/soft-styles';
import { usersApi } from '@/lib/api';
import { Wishlist, getWishlistPhotoUrl } from '@/lib/api/wishlist';
import { getDisplayName } from '@/lib/utils/language';
import { useAuthStore } from '@/lib/store/authStore';
import { WishlistDiscoverBanner } from '@/components/public/WishlistDiscoverBanner';
import { PhotoGallery } from '@/components/plants/PhotoGallery';
import Link from 'next/link';
import { toast } from 'sonner';

const PAGE_SIZE = 20;

interface UserWishlistClientProps {
  initialWishlist?: Wishlist[];
  initialHidden?: boolean;
  initialTotal?: number;
  initialTotalPages?: number;
  initialSearch?: string;
  initialPage?: number;
  profileName?: string;
  profileId?: string;
}

export default function UserWishlistClient({
  initialWishlist = [],
  initialHidden = false,
  initialTotal = 0,
  initialTotalPages = 0,
  initialSearch = '',
  initialPage = 1,
  profileName = '',
  profileId = '',
}: UserWishlistClientProps) {
  const t = useTranslations('UserWishlistPage');
  const locale = useLocale();
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const userId = params.id as string;

  const currentUser = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const isGuest = initialized && !currentUser;

  const [wishlist, setWishlist] = useState<Wishlist[]>(initialWishlist);
  const [photoDialogUrl, setPhotoDialogUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isHidden, setIsHidden] = useState(initialHidden);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(initialPage);
  const [copied, setCopied] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchWishlist = useCallback(
    async (searchVal: string, pageVal: number) => {
      setIsLoading(true);
      try {
        const result = await usersApi.getUserWishlistPaginated(userId, {
          search: searchVal || undefined,
          page: pageVal,
          limit: PAGE_SIZE,
        });
        setWishlist(result.items);
        setTotal(result.total);
        setTotalPages(result.totalPages);
        setPage(result.page);
      } catch (error: any) {
        if (error?.response?.status === 403) {
          setIsHidden(true);
          return;
        }
        toast.error(t('errors.loadError'));
      } finally {
        setIsLoading(false);
      }
    },
    [userId, t],
  );

  const updateUrl = useCallback(
    (searchVal: string, pageVal: number) => {
      const sp = new URLSearchParams(searchParams.toString());
      if (searchVal) {
        sp.set('search', searchVal);
      } else {
        sp.delete('search');
      }
      if (pageVal > 1) {
        sp.set('page', String(pageVal));
      } else {
        sp.delete('page');
      }
      const query = sp.toString();
      router.replace(`${pathname}${query ? `?${query}` : ''}`, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      updateUrl(value, 1);
      fetchWishlist(value, 1);
    }, 400);
  };

  const handlePageChange = (newPage: number) => {
    updateUrl(search, newPage);
    fetchWishlist(search, newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (initialHidden) return;
    if (initialWishlist.length === 0 && !initialSearch && initialPage === 1 && !isHidden) {
      fetchWishlist('', 1);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const profileHref = profileId ? `/profile/${profileId}` : '#';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-4">
        {!isGuest && (
          <Button variant="soft" size="chip" onClick={() => router.back()} className="mt-2 gap-1.5">
            <ArrowLeft />
            {t('header.backButton')}
          </Button>
        )}
        <div>
          <div className="flex items-center gap-1">
            <h1 className="font-serif text-3xl font-normal tracking-tight">{t('header.title')}</h1>
            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]"
              title={t('header.copyLink')}
              aria-label={t('header.copyLink')}
            >
              {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" strokeWidth={1.75} />}
            </button>
          </div>
          <p className="mt-1 text-[15px] text-muted-foreground">
            {profileName ? (
              <>
                {t('header.descriptionGuest')}{' '}
                <Link href={profileHref} className="text-primary transition-colors hover:text-primary/80 hover:underline hover:underline-offset-4">
                  {profileName}
                </Link>
              </>
            ) : (
              t('header.description')
            )}
          </p>
        </div>
      </div>

      {isGuest && <WishlistDiscoverBanner />}

      {/* Search */}
      {!isHidden && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchInputRef}
            variant="soft"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={t('search.placeholder')}
            className="h-10 pl-9 pr-9"
          />
          {search && (
            <button
              onClick={() => handleSearchChange('')}
              aria-label={t('search.clear')}
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : isHidden ? (
        <div className={softEmptyPanelClass}>
          <EyeOff className={softEmptyIconClass} strokeWidth={1.5} />
          <h3 className={softEmptyTitleClass}>{t('hidden.title')}</h3>
          <p className={softEmptyTextClass}>{t('hidden.description')}</p>
        </div>
      ) : wishlist.length === 0 ? (
        <div className={softEmptyPanelClass}>
          {search ? (
            <>
              <Search className={softEmptyIconClass} strokeWidth={1.5} />
              <h3 className={softEmptyTitleClass}>{t('emptySearch.title')}</h3>
              <p className={softEmptyTextClass}>{t('emptySearch.description')}</p>
            </>
          ) : (
            <>
              <Heart className={softEmptyIconClass} strokeWidth={1.5} />
              <h3 className={softEmptyTitleClass}>{t('empty.title')}</h3>
              <p className={softEmptyTextClass}>{t('empty.description')}</p>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
            {wishlist.map((item) => {
              const genus = typeof item.genusId === 'object' ? item.genusId : null;
              const variety = typeof item.varietyId === 'object' ? item.varietyId : null;
              const genusName = getDisplayName(genus, locale);
              const varietyName = getDisplayName(variety, locale);
              const photoUrl = getWishlistPhotoUrl(item.photo);
              return (
                <div key={item._id}>
                  <div className="mb-2.5 aspect-square overflow-hidden rounded-xl bg-muted dark:bg-white/[0.06]">
                    {photoUrl ? (
                      <button type="button" onClick={() => setPhotoDialogUrl(photoUrl)} className="h-full w-full">
                        <img
                          src={photoUrl}
                          alt={genusName || ''}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
                        />
                      </button>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Leaf className="h-10 w-10 text-muted-foreground/30" strokeWidth={1.25} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 space-y-0.5 px-0.5">
                    <p className="truncate text-sm font-medium">{genusName}</p>
                    {varietyName ? (
                      <p className="truncate text-[13px] text-muted-foreground">{varietyName}</p>
                    ) : item.note ? (
                      <p className="line-clamp-2 text-[13px] text-muted-foreground">{item.note}</p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button variant="soft" size="chip" onClick={() => handlePageChange(page - 1)} disabled={page <= 1 || isLoading} className="w-8 px-0" aria-label={t('pagination.prev')}>
                <ChevronLeft />
              </Button>
              <span className="px-2 text-[13px] tabular-nums text-muted-foreground">
                {t('pagination.page', { page, total: totalPages })}
              </span>
              <Button variant="soft" size="chip" onClick={() => handlePageChange(page + 1)} disabled={page >= totalPages || isLoading} className="w-8 px-0" aria-label={t('pagination.next')}>
                <ChevronRight />
              </Button>
            </div>
          )}
        </>
      )}

      {photoDialogUrl && (
        <PhotoGallery photos={[photoDialogUrl]} initialIndex={0} onClose={() => setPhotoDialogUrl(null)} />
      )}
    </div>
  );
}
