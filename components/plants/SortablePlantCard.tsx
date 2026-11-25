'use client';

import { Plant } from '@/lib/api';
import { SortableCard } from '@/components/ui/sortable-card';
import { PlantCard } from './PlantCard';

interface SortablePlantCardProps {
  plant: Plant;
}

export function SortablePlantCard({ plant }: SortablePlantCardProps) {
  return (
    <SortableCard id={plant._id}>
      <PlantCard plant={plant} />
    </SortableCard>
  );
}
