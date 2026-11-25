'use client';

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Camera, Trash2, X } from 'lucide-react';

interface AvatarViewerProps {
  avatarUrl: string;
  userName: string;
  onClose: () => void;
  /** Own profile only: actions under the photo */
  onChange?: () => void;
  onRemove?: () => void;
  changeLabel?: string;
  removeLabel?: string;
}

// Full-size avatar: the photo itself is the card; on the own profile — "change / remove" below it
export function AvatarViewer({ avatarUrl, userName, onClose, onChange, onRemove, changeLabel, removeLabel }: AvatarViewerProps) {
  const hasActions = !!(onChange || onRemove);

  return (
    <Dialog open={true} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        aria-describedby={undefined}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-[calc(100%-1.5rem)] max-w-md overflow-visible border-0 bg-transparent shadow-none sm:rounded-2xl [&>button:last-child]:hidden [&>div]:overflow-visible [&>div]:p-0"
      >
        <div className="space-y-3">
        <DialogTitle className="sr-only">{userName}</DialogTitle>

        <div className="relative overflow-hidden rounded-2xl bg-black">
          <img src={avatarUrl} alt={userName} className="max-h-[70vh] w-full object-contain" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {hasActions && (
          <div className="flex gap-2">
            {onChange && (
              <Button variant="soft" size="field" onClick={onChange} className="flex-1 gap-2 bg-background hover:bg-background/85 dark:bg-neutral-800 dark:hover:bg-neutral-700">
                <Camera />
                {changeLabel}
              </Button>
            )}
            {onRemove && (
              <Button variant="soft" size="field" onClick={onRemove} className="flex-1 gap-2 bg-background text-destructive hover:bg-background/85 hover:text-destructive dark:bg-neutral-800 dark:hover:bg-neutral-700">
                <Trash2 />
                {removeLabel}
              </Button>
            )}
          </div>
        )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
