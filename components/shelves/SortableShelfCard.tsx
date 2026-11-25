'use client';

import { Shelf } from '@/lib/api';
import { SortableCard } from '@/components/ui/sortable-card';
import { ShelfCard } from './ShelfCard';

interface SortableShelfCardProps {
  shelf: Shelf;
  index?: number;
}

export function SortableShelfCard({ shelf, index }: SortableShelfCardProps) {
  return (
    <SortableCard id={shelf._id}>
      <ShelfCard shelf={shelf} index={index} />
    </SortableCard>
  );
}
