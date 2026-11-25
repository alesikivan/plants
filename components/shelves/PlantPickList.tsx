'use client';

import { Leaf, Search } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Plant, getPlantPhotoUrl } from '@/lib/api';
import { cn } from '@/lib/utils';
import { softCheckboxClass } from '@/components/ui/soft-styles';

interface PlantPickListProps {
  plants: Plant[];
  selectedIds: string[];
  onToggle: (plantId: string) => void;
  getName: (plant: Plant) => string;
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  notFoundText: string;
  /** Tailwind max-height class for the scrollable list */
  maxHeightClass?: string;
}

// Shared plant picker for shelf modals: soft search + grouped, fully clickable rows
export function PlantPickList({
  plants,
  selectedIds,
  onToggle,
  getName,
  search,
  onSearchChange,
  searchPlaceholder,
  notFoundText,
  maxHeightClass = 'max-h-64',
}: PlantPickListProps) {
  return (
    <div className="grid gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          variant="soft"
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className={cn('overflow-y-auto rounded-xl bg-muted/60 p-1.5 dark:bg-white/[0.04]', maxHeightClass)}>
        {plants.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">{notFoundText}</p>
        ) : (
          <div className="space-y-0.5">
            {plants.map((plant) => {
              const photoUrl = getPlantPhotoUrl(plant.photo);
              const checked = selectedIds.includes(plant._id);
              return (
                <label
                  key={plant._id}
                  htmlFor={`pick-plant-${plant._id}`}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 transition-colors',
                    checked
                      ? 'bg-background dark:bg-white/[0.08]'
                      : 'hover:bg-background/60 dark:hover:bg-white/[0.05]',
                  )}
                >
                  <Checkbox
                    id={`pick-plant-${plant._id}`}
                    checked={checked}
                    onCheckedChange={() => onToggle(plant._id)}
                    className={cn(softCheckboxClass, 'mt-0')}
                  />
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-muted dark:bg-white/[0.06]">
                    {photoUrl ? (
                      <img src={photoUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Leaf className="h-4 w-4 text-muted-foreground/50" strokeWidth={1.5} />
                      </div>
                    )}
                  </div>
                  <span className="min-w-0 flex-1 truncate text-[15px]">{getName(plant)}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
