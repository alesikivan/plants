'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, X, Download } from 'lucide-react';
import { toast } from 'sonner';

interface PhotoGalleryProps {
  photos: string[];
  initialIndex: number;
  onClose: () => void;
}

export function PhotoGallery({ photos, initialIndex, onClose }: PhotoGalleryProps) {
  const t = useTranslations('PhotoGallery');
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex]);

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : photos.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < photos.length - 1 ? prev + 1 : 0));
  };

  const handleDownload = () => {
    try {
      const photoUrl = photos[currentIndex];

      // Определяем расширение из URL
      const urlParts = photoUrl.split('.');
      const extension = urlParts.length > 1 ? urlParts[urlParts.length - 1].split('?')[0] : 'jpg';

      // Создаем временную ссылку для скачивания
      const link = document.createElement('a');
      link.href = photoUrl;
      link.download = `plant-photo-${Date.now()}.${extension}`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success(t('downloadSuccess'));
    } catch (error) {
      toast.error(t('downloadError'));
      console.error('Failed to download photo:', error);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        handlePrevious();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Round translucent control on top of the photo (same as the avatar viewer)
  const controlClass =
    'flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65';

  return (
    <Dialog open={true} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        aria-describedby={undefined}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-[calc(100%-1.5rem)] max-w-4xl overflow-visible border-0 bg-transparent shadow-none sm:rounded-2xl [&>button:last-child]:hidden [&>div]:overflow-visible [&>div]:p-0"
      >
        <DialogTitle className="sr-only">{`Photo ${currentIndex + 1}`}</DialogTitle>
        {/* The frame hugs the photo (no black bars around portrait/square shots) */}
        <div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-2xl bg-black">
          <img
            src={photos[currentIndex]}
            alt={`Photo ${currentIndex + 1}`}
            className="block max-h-[80vh] w-auto max-w-full object-contain"
          />

          <div className="absolute right-3 top-3 z-10 flex gap-2">
            <button type="button" onClick={handleDownload} className={controlClass} title={t('downloadTooltip')} aria-label={t('downloadTooltip')}>
              <Download className="h-4 w-4" />
            </button>
            <button type="button" onClick={onClose} className={controlClass} aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>

          {photos.length > 1 && (
            <>
              <button type="button" onClick={handlePrevious} className={cn(controlClass, 'absolute left-3 top-1/2 z-10 h-10 w-10 -translate-y-1/2')} aria-label="Previous">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button type="button" onClick={handleNext} className={cn(controlClass, 'absolute right-3 top-1/2 z-10 h-10 w-10 -translate-y-1/2')} aria-label="Next">
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-black/45 px-3 py-1 text-[13px] tabular-nums text-white backdrop-blur-sm">
                {currentIndex + 1} / {photos.length}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
