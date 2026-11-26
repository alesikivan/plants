'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslations, useLocale, useFormatter } from 'next-intl';
import { Leaf, AlertCircle, EyeOff, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  softEmptyIconClass,
  softEmptyPanelClass,
  softEmptyTitleClass,
  softGroupClass,
} from '@/components/ui/soft-styles';
import { plantsApi, Plant, Genus, Variety, getPlantPhotoUrl } from '@/lib/api';
import { getDisplayName } from '@/lib/utils/language';
import { PlantHistoryTimeline } from '@/components/plants/PlantHistoryTimeline';
import { PhotoGallery } from '@/components/plants/PhotoGallery';
import { DiscoverBanner } from '@/components/public/DiscoverBanner';
import { PlantHistory } from '@/lib/api';

type PublicPlant = Plant & {
  showPlantHistory: boolean;
  owner?: { _id: string; name: string };
};

interface PublicPlantDetailClientProps {
  initialPlant?: PublicPlant | null;
  initialHistory?: PlantHistory[];
}

export default function PublicPlantDetailClient({
  initialPlant = null,
  initialHistory = [],
}: PublicPlantDetailClientProps) {
  const t = useTranslations('PublicPlantDetailPage');
  const locale = useLocale();
  const format = useFormatter();
  const params = useParams();
  const [plant, setPlant] = useState<PublicPlant | null>(initialPlant);
  const [isLoading, setIsLoading] = useState(!initialPlant);
  const [error, setError] = useState<string | null>(null);
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);

  useEffect(() => {
    if (initialPlant) return;
    if (params.plantId) {
      loadPlant(params.plantId as string);
    }
  }, [initialPlant, params.plantId]);

  const loadPlant = async (id: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await plantsApi.getPublic(id);
      setPlant(data);
    } catch (error: any) {
      if (error.response?.status === 404) {
        setError(t('errors.notFound'));
      } else {
        setError(t('errors.loadError'));
      }
      console.error('Failed to load plant:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className={softEmptyPanelClass}>
        <AlertCircle className={softEmptyIconClass} strokeWidth={1.5} />
        <h1 className={softEmptyTitleClass}>{error}</h1>
      </div>
    );
  }

  if (!plant) {
    return null;
  }

  const lang = locale === 'ru' ? 'ru' : 'en';
  const genus = typeof plant.genusId === 'object' ? (plant.genusId as Genus) : null;
  const variety = typeof plant.varietyId === 'object' ? (plant.varietyId as Variety) : null;
  const genusName = getDisplayName(genus, lang);
  const varietyName = getDisplayName(variety, lang);
  const plantName = [genusName, varietyName].filter(Boolean).join(' - ');
  const photoUrl = getPlantPhotoUrl(plant.photo);
  const hasDetails = !!plant.owner || !!plant.purchaseDate;

  return (
    <div className="mx-auto max-w-4xl space-y-12">
      {/* Plant: photo + name + details (same layout as the in-app plant page) */}
      <section className="flex flex-col gap-6 sm:flex-row sm:gap-8">
        <div className="w-full shrink-0 sm:w-60 md:w-72">
          <div className="aspect-square overflow-hidden rounded-2xl bg-muted dark:bg-white/[0.06]">
            {photoUrl ? (
              <button type="button" onClick={() => setIsPhotoGalleryOpen(true)} className="h-full w-full">
                <img src={photoUrl} alt={plantName} className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]" />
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
            <h1 className="break-words font-serif text-[26px] font-normal leading-tight tracking-tight sm:text-3xl">{genusName}</h1>
            {varietyName && <p className="mt-1 text-[17px] text-muted-foreground">{varietyName}</p>}
          </div>

          {hasDetails && (
            <dl className={softGroupClass}>
              {plant.owner && (
                <div className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <dt className="text-[15px] text-muted-foreground">{t('plantInfo.owner')}</dt>
                  <dd className="min-w-0">
                    <Link
                      href={`/profile/${plant.owner._id}`}
                      className="block truncate text-right text-[15px] text-primary transition-colors hover:text-primary/80 hover:underline hover:underline-offset-4"
                    >
                      {plant.owner.name}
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

      {isPhotoGalleryOpen && photoUrl && (
        <PhotoGallery photos={[photoUrl]} initialIndex={0} onClose={() => setIsPhotoGalleryOpen(false)} />
      )}

      <DiscoverBanner />

      {plant.showPlantHistory ? (
        <PlantHistoryTimeline plantId={plant._id} isPublic={true} initialHistory={initialHistory} />
      ) : (
        <section className="space-y-5">
          <h2 className="font-serif text-2xl font-normal tracking-tight">{t('history.title')}</h2>
          <div className={cn(softEmptyPanelClass, 'flex-row justify-center gap-2 py-8 text-[15px] text-muted-foreground')}>
            <EyeOff className="h-4 w-4" strokeWidth={1.75} />
            <span>{t('history.hidden')}</span>
          </div>
        </section>
      )}
    </div>
  );
}
