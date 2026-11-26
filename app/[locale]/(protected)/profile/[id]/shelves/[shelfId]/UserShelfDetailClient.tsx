'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ArrowLeft, EyeOff, Leaf, Copy, Check, Loader2 } from 'lucide-react';
import { usersApi, Shelf } from '@/lib/api';
import Link from 'next/link';
import { ShelfCover } from '@/components/shelves/ShelfCard';
import {
  softEmptyIconClass,
  softEmptyPanelClass,
  softEmptyTextClass,
  softEmptyTitleClass,
} from '@/components/ui/soft-styles';
import { useAuthStore } from '@/lib/store/authStore';
import { PlantCard } from '@/components/plants/PlantCard';
import { ShelfDiscoverBanner } from '@/components/public/ShelfDiscoverBanner';
import { toast } from 'sonner';

interface UserShelfDetailClientProps {
  initialShelf?: Shelf | null;
  initialHidden?: boolean;
}

export default function UserShelfDetailClient({
  initialShelf = null,
  initialHidden = false,
}: UserShelfDetailClientProps) {
  const t = useTranslations('UserShelfDetailPage');
  const params = useParams();
  const router = useRouter();
  const userId = params.id as string;
  const shelfId = params.shelfId as string;
  const user = useAuthStore((state) => state.user);

  const [shelf, setShelf] = useState<Shelf | null>(initialShelf);
  const [isLoading, setIsLoading] = useState(!initialShelf && !initialHidden);
  const [isHidden, setIsHidden] = useState(initialHidden);
  const [isMounted, setIsMounted] = useState(false);
  const [isLinkCopied, setIsLinkCopied] = useState(false);
  const [owner, setOwner] = useState<any>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!userId || !shelfId) return;
    if (initialShelf || initialHidden) return;

    Promise.all([
      usersApi.getUserShelf(userId, shelfId),
      usersApi.getUserProfile(userId),
    ])
      .then(([shelfData, userData]) => {
        setShelf(shelfData);
        setOwner(userData);
      })
      .catch((error) => {
        if (error?.response?.status === 403) {
          setIsHidden(true);
          return;
        }
        toast.error(t('loadError'));
        router.back();
      })
      .finally(() => setIsLoading(false));
  }, [initialHidden, initialShelf, router, shelfId, userId]);

  const handleCopyShelfLink = async () => {
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const shelfUrl = `${baseUrl}/profile/${userId}/shelves/${shelfId}`;

    try {
      await navigator.clipboard.writeText(shelfUrl);
      setIsLinkCopied(true);
      toast.success(t('copyLinkSuccess'));

      setTimeout(() => setIsLinkCopied(false), 2000);
    } catch (error) {
      toast.error(t('copyLinkError'));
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

  if (isHidden) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        {backChip}
        <div className={softEmptyPanelClass}>
          <EyeOff className={softEmptyIconClass} strokeWidth={1.5} />
          <h1 className={softEmptyTitleClass}>{t('shelfHidden.title')}</h1>
          <p className={softEmptyTextClass}>{t('shelfHidden.description')}</p>
        </div>
      </div>
    );
  }

  if (!shelf) return null;

  const plants = shelf.plants || [];

  return (
    <div className="mx-auto max-w-6xl space-y-12 pb-4">
      {/* Equal 16px gap above and below the back button */}
      {backChip && <div className="-mb-8">{backChip}</div>}

      {/* Shelf: cover + name + author + plant count (same layout as the owner's shelf page) */}
      <section className="flex items-center gap-5 sm:gap-6">
        <div className="w-28 shrink-0 sm:w-36">
          <ShelfCover shelf={shelf} className="rounded-2xl" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1">
            <h1 className="min-w-0 break-words font-serif text-[26px] font-normal leading-tight tracking-tight sm:text-3xl">
              {shelf.name}
            </h1>
            <button
              type="button"
              onClick={handleCopyShelfLink}
              title={t('copyLinkTooltip')}
              aria-label={t('copyLinkTooltip')}
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]"
            >
              {isLinkCopied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" strokeWidth={1.75} />}
            </button>
          </div>
          <p className="mt-1 text-[15px] text-muted-foreground">
            {plants.length > 0 ? t('plantsCount', { count: plants.length }) : t('plants.empty')}
            {owner && (
              <>
                {' · '}
                <Link
                  href={`/profile/${userId}`}
                  className="text-primary transition-colors hover:text-primary/80 hover:underline hover:underline-offset-4"
                >
                  {owner.name}
                </Link>
              </>
            )}
          </p>
        </div>
      </section>

      {isMounted && !user && <ShelfDiscoverBanner />}

      {plants.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
          {plants.map((plant, index) => (
            <PlantCard key={plant._id} plant={plant} index={index} href={`/profile/${userId}/plants/${plant._id}`} />
          ))}
        </div>
      ) : (
        <div className={softEmptyPanelClass}>
          <Leaf className={softEmptyIconClass} strokeWidth={1.5} />
          <h3 className={softEmptyTitleClass}>{t('plants.emptyTitle')}</h3>
        </div>
      )}
    </div>
  );
}
