'use client';

import { Wishlist } from '@/lib/api';
import { SortableCard } from '@/components/ui/sortable-card';
import { WishlistCard } from './WishlistCard';

interface SortableWishlistCardProps {
  wishlistItem: Wishlist;
  onUpdate: () => void;
}

export function SortableWishlistCard({ wishlistItem, onUpdate }: SortableWishlistCardProps) {
  return (
    <SortableCard id={wishlistItem._id}>
      <WishlistCard wishlistItem={wishlistItem} onUpdate={onUpdate} />
    </SortableCard>
  );
}
