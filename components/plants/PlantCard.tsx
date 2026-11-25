'use client';

import { Plant, Genus, Variety, getPlantPhotoUrl } from '@/lib/api';
import { useAuthStore } from '@/lib/store/authStore';
import { useLocale } from 'next-intl';
import { getDisplayName } from '@/lib/utils/language';
import { Leaf, Archive } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface PlantCardProps {
  plant: Plant;
  index?: number;
  href?: string;
}

export function PlantCard({ plant, index = 0, href }: PlantCardProps) {
  const user = useAuthStore((state) => state.user);
  const locale = useLocale();
  const language = user?.preferredLanguage || locale;

  const genus = typeof plant.genusId === 'object' ? plant.genusId : null;
  const variety = typeof plant.varietyId === 'object' ? plant.varietyId : null;

  const genusName = getDisplayName(genus, language);
  const varietyName = getDisplayName(variety, language);

  const photoUrl = getPlantPhotoUrl(plant.photo);

  return (
    <Link href={href ?? `/plants/${plant._id}`} className="group block">
      {/* Photo (redesign): rounded, no shadow, gentle zoom on hover — same as wishlist cards */}
      <div className="relative mb-2.5 aspect-square overflow-hidden rounded-xl bg-muted dark:bg-white/[0.06]">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={genusName || 'Noname'}
            className={cn(
              'h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]',
              plant.isArchived && 'opacity-50 grayscale',
            )}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Leaf
              className={cn('h-10 w-10', plant.isArchived ? 'text-muted-foreground/15' : 'text-muted-foreground/30')}
              strokeWidth={1.25}
            />
          </div>
        )}
        {plant.isArchived && (
          <div className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-background/85 shadow-sm backdrop-blur-sm dark:bg-black/55">
            <Archive className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
          </div>
        )}
      </div>
      <div className="min-w-0 space-y-0.5 px-0.5">
        <h3 className={cn('truncate text-sm font-medium', plant.isArchived ? 'text-muted-foreground' : 'text-foreground')}>
          {genusName || 'Noname'}
        </h3>
        {varietyName && <p className="truncate text-[13px] text-muted-foreground">{varietyName}</p>}
      </div>
    </Link>
  );
}
