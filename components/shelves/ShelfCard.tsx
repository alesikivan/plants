'use client';

import { Shelf, getShelfPhotoUrl, getPlantPhotoUrl } from '@/lib/api';
import { Layers, Leaf } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface ShelfCardProps {
  shelf: Shelf;
  index?: number;
  href?: string;
}

export function ShelfCard({ shelf, index = 0, href }: ShelfCardProps) {
  const plantsCount = shelf.plantsCount || (shelf.plants || []).length;

  return (
    <Link href={href ?? `/shelves/${shelf._id}`} className="group block">
      <ShelfCover shelf={shelf} className="mb-2.5" count={plantsCount} />

      <div className="min-w-0 px-0.5">
        <h3 className="truncate text-sm font-medium text-foreground">{shelf.name}</h3>
      </div>
    </Link>
  );
}

interface ShelfCoverProps {
  shelf: Pick<Shelf, 'name' | 'photo' | 'plants'>;
  className?: string;
  /** Plant count badge in the corner (as before the redesign); hidden when 0/undefined */
  count?: number;
}

// Square shelf cover: its own photo, otherwise a small fan of the first plant photos, otherwise an icon
export function ShelfCover({ shelf, className, count }: ShelfCoverProps) {
  const shelfPhotoUrl = getShelfPhotoUrl(shelf.photo);
  const plantPhotos = (shelf.plants || [])
    .map(plant => getPlantPhotoUrl(plant.photo))
    .filter(Boolean)
    .slice(0, 3);

  return (
    <div className={cn('relative aspect-square overflow-hidden rounded-xl bg-muted dark:bg-white/[0.06]', className)}>
        {shelfPhotoUrl ? (
          <img
            src={shelfPhotoUrl}
            alt={shelf.name}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : plantPhotos.length > 0 ? (
          // No cover: a small fan of the first plant photos
          <div className="relative h-full w-full p-2">
            {plantPhotos.map((photoUrl, idx) => {
              const totalCards = plantPhotos.length;
              // Центральная карта прямо, остальные веером по бокам
              const rotationAngle = totalCards === 1 ? 0 :
                totalCards === 2 ? (idx === 0 ? -10 : 10) :
                (idx - 1) * 12;

              const horizontalOffset = totalCards === 1 ? 50 :
                totalCards === 2 ? (idx === 0 ? 36 : 64) :
                [32, 50, 68][idx];

              const verticalOffset = totalCards === 1 ? 50 :
                Math.abs(idx - (totalCards - 1) / 2) * 6 + 47;

              return (
                <div
                  key={idx}
                  className="absolute overflow-hidden rounded-lg border-[3px] border-background shadow-md transition-transform duration-300 group-hover:scale-[1.03] dark:border-neutral-800"
                  style={{
                    width: '52%',
                    height: '70%',
                    left: `${horizontalOffset}%`,
                    top: `${verticalOffset}%`,
                    transform: `translate(-50%, -50%) rotate(${rotationAngle}deg)`,
                    zIndex: totalCards === 3 && idx === 1 ? 10 : totalCards - idx,
                  }}
                >
                  <img src={photoUrl} alt="" className="h-full w-full object-cover" />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Layers className="h-10 w-10 text-muted-foreground/30" strokeWidth={1.25} />
          </div>
        )}
      {!!count && count > 0 && (
        <div className="absolute bottom-2 right-2 z-10 flex items-center gap-1 rounded-full bg-background/90 px-3 py-1 text-xs font-medium shadow-sm backdrop-blur-sm">
          <Leaf className="h-3 w-3" />
          {count}
        </div>
      )}
    </div>
  );
}
