'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations, useLocale, useFormatter } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ArrowLeft, EyeOff, Leaf, NotebookPen, Copy, Check, Bookmark, Loader2 } from 'lucide-react';
import { usersApi, Plant, PlantHistory, Genus, Variety, getPlantPhotoUrl } from '@/lib/api';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { PlantHistoryItem } from '@/components/plants/PlantHistoryItem';
import {
  softEmptyIconClass,
  softEmptyPanelClass,
  softEmptyTextClass,
  softEmptyTitleClass,
  softGroupClass,
} from '@/components/ui/soft-styles';
import { bookmarksApi } from '@/lib/api/bookmarks';
import { useAuthStore } from '@/lib/store/authStore';
import { getDisplayName } from '@/lib/utils/language';
import { toast } from 'sonner';
import { PhotoGallery } from '@/components/plants/PhotoGallery';
import { PublicPlantMenu } from '@/components/plants/PublicPlantMenu';
import { DiscoverBanner } from '@/components/public/DiscoverBanner';

interface UserPlantDetailClientProps {
  initialPlant?: Plant | null;
  initialHistory?: PlantHistory[];
  initialProfile?: any;
  initialPlantHidden?: boolean;
  initialHistoryHidden?: boolean;
  userId?: string;
}

export default function UserPlantDetailClient({
  initialPlant = null,
  initialHistory = [],
  initialProfile = null,
  initialPlantHidden = false,
  initialHistoryHidden = false,
  userId: propsUserId,
}: UserPlantDetailClientProps) {
  const t = useTranslations('UserPlantDetailPage');
  const locale = useLocale();
  const format = useFormatter();
  const params = useParams();
  const router = useRouter();
  const userId = (params.id as string) || propsUserId;
  const plantId = params.plantId as string;

  const user = useAuthStore((state) => state.user);
  const language = user?.preferredLanguage || locale;

  const [plant, setPlant] = useState<Plant | null>(initialPlant);
  const [history, setHistory] = useState<PlantHistory[]>(initialHistory);
  const [profile, setProfile] = useState(initialProfile);
  const [plantHidden, setPlantHidden] = useState(initialPlantHidden);
  const [historyHidden, setHistoryHidden] = useState(initialHistoryHidden);
  const [isLoading, setIsLoading] = useState(!initialPlant && !initialPlantHidden);
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);
  const [isLinkCopied, setIsLinkCopied] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isBookmarkLoading, setIsBookmarkLoading] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isOwnPlant = user && plant && user.id === plant.userId;

  useEffect(() => {
    if (!user || !plantId || isOwnPlant) return;
    bookmarksApi.getStatus('plant', plantId)
      .then((res) => setIsBookmarked(res.isBookmarked))
      .catch(() => {});
  }, [user, plantId, isOwnPlant]);

  const handleBookmarkToggle = async () => {
    if (!user || !plantId || isBookmarkLoading) return;
    setIsBookmarkLoading(true);
    const prev = isBookmarked;
    setIsBookmarked(!prev);
    try {
      const res = await bookmarksApi.toggle('plant', plantId);
      setIsBookmarked(res.bookmarked);
      toast.success(res.bookmarked ? t('bookmark.saved') : t('bookmark.removed'));
    } catch {
      setIsBookmarked(prev);
      toast.error(t('bookmark.error'));
    } finally {
      setIsBookmarkLoading(false);
    }
  };


  useEffect(() => {
    if (!userId || !plantId) return;
    if (initialPlant || initialPlantHidden) return;

    setIsLoading(true);
    Promise.all([
      usersApi.getUserPlant(userId, plantId).catch((err) => {
        if (err?.response?.status === 403) {
          setPlantHidden(true);
          return null;
        }
        throw err;
      }),
      usersApi.getUserPlantHistory(userId, plantId).catch((err) => {
        if (err?.response?.status === 403) setHistoryHidden(true);
        return [];
      }),
    ])
      .then(([plantData, historyData]) => {
        setPlant(plantData);
        setHistory(historyData as PlantHistory[]);
      })
      .catch(() => {
        toast.error(t('errors.loadError'));
        router.back();
      })
      .finally(() => setIsLoading(false));
  }, [initialPlant, initialPlantHidden, plantId, router, userId]);

  const handleCopyPlantLink = async () => {
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const plantUrl = `${baseUrl}/profile/${userId}/plants/${plantId}`;

    try {
      await navigator.clipboard.writeText(plantUrl);
      setIsLinkCopied(true);
      toast.success(t('errors.copyLinkSuccess'));

      setTimeout(() => setIsLinkCopied(false), 2000);
    } catch (error) {
      toast.error(t('errors.copyLinkError'));
      console.error('Failed to copy link:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const backChip = user && (
    <Button variant="soft" size="chip" onClick={() => router.back()} className="mt-2 gap-1.5">
      <ArrowLeft />
      {t('back')}
    </Button>
  );

  if (plantHidden) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        {backChip}
        <div className={softEmptyPanelClass}>
          <EyeOff className={softEmptyIconClass} strokeWidth={1.5} />
          <h1 className={softEmptyTitleClass}>{t('plantHidden.title')}</h1>
          <p className={softEmptyTextClass}>{t('plantHidden.description')}</p>
        </div>
      </div>
    );
  }

  if (!plant) return null;

  const genus = typeof plant.genusId === 'object' ? plant.genusId as Genus : null;
  const variety = typeof plant.varietyId === 'object' ? plant.varietyId as Variety : null;
  const genusName = getDisplayName(genus, language);
  const varietyName = getDisplayName(variety, language);
  const plantName = [genusName, varietyName].filter(Boolean).join(' - ');
  const photoUrl = getPlantPhotoUrl(plant.photo);
  const hasDetails = !!profile || !!plant.purchaseDate;

  const iconButtonClass =
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50 dark:hover:bg-white/[0.06]';

  return (
    <div className="mx-auto max-w-4xl space-y-12 pb-4">
      {/* Equal 16px gap above and below the back button */}
      {backChip && <div className="-mb-8">{backChip}</div>}

      {/* Plant: photo + name + details */}
      <section className="flex flex-col gap-6 sm:flex-row sm:gap-8">
        <div className="w-full shrink-0 sm:w-60 md:w-72">
          <div className="aspect-square overflow-hidden rounded-2xl bg-muted dark:bg-white/[0.06]">
            {photoUrl ? (
              <button type="button" onClick={() => setIsPhotoGalleryOpen(true)} className="h-full w-full">
                <img
                  src={photoUrl}
                  alt={plantName}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
                />
              </button>
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Leaf className="h-16 w-16 text-muted-foreground/30" strokeWidth={1.25} />
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-6">
          <div>
            <div className="flex items-start gap-1">
              <h1 className="min-w-0 break-words font-serif text-[26px] font-normal leading-tight tracking-tight sm:text-3xl">
                {genusName || t('plantInfo.genusEmpty')}
              </h1>
              <div className="mt-0.5 flex shrink-0 items-center">
                {user && !isOwnPlant && (
                  <button
                    type="button"
                    onClick={handleBookmarkToggle}
                    disabled={isBookmarkLoading}
                    title={isBookmarked ? t('bookmark.remove') : t('bookmark.save')}
                    aria-label={isBookmarked ? t('bookmark.remove') : t('bookmark.save')}
                    aria-pressed={isBookmarked}
                    className={iconButtonClass}
                  >
                    <Bookmark className={cn('h-4 w-4', isBookmarked && 'fill-current text-primary')} strokeWidth={1.75} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopyPlantLink}
                  title={t('plantInfo.copyLinkTooltip')}
                  aria-label={t('plantInfo.copyLinkTooltip')}
                  className={iconButtonClass}
                >
                  {isLinkCopied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" strokeWidth={1.75} />}
                </button>
                {user && !isOwnPlant && profile && (
                  <PublicPlantMenu plant={plant} userId={userId} username={profile.name} />
                )}
              </div>
            </div>
            {varietyName && <p className="mt-1 text-[17px] text-muted-foreground">{varietyName}</p>}
          </div>

          {hasDetails && (
            <dl className={softGroupClass}>
              {profile && (
                <div className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <dt className="text-[15px] text-muted-foreground">{t('plantInfo.owner')}</dt>
                  <dd className="min-w-0">
                    <Link
                      href={`/profile/${userId}`}
                      className="block truncate text-right text-[15px] text-primary transition-colors hover:text-primary/80 hover:underline hover:underline-offset-4"
                    >
                      {profile.name}
                    </Link>
                  </dd>
                </div>
              )}
              {plant.purchaseDate && (
                <div className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <dt className="text-[15px] text-muted-foreground">{t('plantInfo.purchaseDate')}</dt>
                  <dd className="text-right text-[15px]">
                    {format.dateTime(new Date(plant.purchaseDate), { year: 'numeric', month: 'long', day: 'numeric' })}
                  </dd>
                </div>
              )}
            </dl>
          )}

          {plant.description && (
            <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{plant.description}</p>
          )}
        </div>
      </section>

      {isMounted && !user && <DiscoverBanner />}

      {/* History (read-only) — same timeline as on the owner's page */}
      <section className="space-y-5">
        <div>
          <h2 className="font-serif text-2xl font-normal tracking-tight">{t('history.title')}</h2>
          {!historyHidden && history.length > 0 && (
            <p className="mt-1 text-[15px] text-muted-foreground">{t('history.total', { count: history.length })}</p>
          )}
        </div>

        {historyHidden ? (
          <div className={cn(softEmptyPanelClass, 'flex-row justify-center gap-2 py-8 text-[15px] text-muted-foreground')}>
            <EyeOff className="h-4 w-4" strokeWidth={1.75} />
            <span>{t('history.hiddenMessage')}</span>
          </div>
        ) : history.length === 0 ? (
          <div className={cn(softEmptyPanelClass, 'flex-row justify-center gap-2 py-8 text-[15px] text-muted-foreground')}>
            <NotebookPen className="h-4 w-4" strokeWidth={1.75} />
            <span>{t('history.emptyState')}</span>
          </div>
        ) : (
          <div>
            {history.map((item, index) => (
              <PlantHistoryItem
                key={item._id}
                historyItem={item}
                plantId={plant._id}
                onEditSuccess={() => {}}
                onDelete={() => {}}
                isLast={index === history.length - 1}
                isPublic
              />
            ))}
          </div>
        )}
      </section>

      {isPhotoGalleryOpen && photoUrl && (
        <PhotoGallery photos={[photoUrl]} initialIndex={0} onClose={() => setIsPhotoGalleryOpen(false)} />
      )}
    </div>
  );
}
