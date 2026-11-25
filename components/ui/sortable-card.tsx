'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

// Lifted look for the card inside <DragOverlay>: the card sits on its own solid tile
// (so the shadow wraps photo + caption, not empty space), slight scale, no tilt
export const sortableOverlayClass =
  '-m-2 scale-[1.02] cursor-grabbing rounded-2xl bg-background p-2 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.35)] ring-1 ring-border/60 dark:bg-neutral-900 dark:ring-white/10';

interface SortableCardProps {
  id: string;
  children: React.ReactNode;
}

/**
 * Reorder-mode wrapper for grid cards (plants, shelves, wishlist).
 * The whole card is the drag handle: pointer drag starts after a few px, touch after a
 * long-press (see the page's sensors), so normal scrolling on phones keeps working.
 * The card's own links/buttons are disabled while sorting.
 */
export function SortableCard({ id, children }: SortableCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      className="relative cursor-grab touch-manipulation select-none rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-foreground/15 focus-visible:ring-offset-4 focus-visible:ring-offset-background active:cursor-grabbing"
    >
      {/* Keep the real card for layout; while dragging it turns into an empty dashed slot */}
      <div className={cn('pointer-events-none', isDragging && 'opacity-0')}>{children}</div>

      {isDragging ? (
        <div className="absolute inset-x-0 top-0 aspect-square rounded-xl border-2 border-dashed border-border bg-muted/40 dark:border-white/15 dark:bg-white/[0.03]" />
      ) : (
        <div className="pointer-events-none absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-background/85 text-muted-foreground shadow-sm backdrop-blur-sm dark:bg-black/55 dark:text-white/80">
          <GripVertical className="h-3.5 w-3.5" />
        </div>
      )}
    </div>
  );
}
