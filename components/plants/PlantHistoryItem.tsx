'use client';

import { useState } from 'react';
import { useTranslations, useFormatter } from 'next-intl';
import { buttonVariants } from '@/components/ui/button';
import { Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  softAlertCancelExtraClass,
  softAlertContentClass,
  softAlertFooterClass,
  softAlertTitleClass,
} from '@/components/ui/soft-styles';
import { PlantHistory, getPlantHistoryPhotoUrl } from '@/lib/api';
import { EditHistoryModal } from './EditHistoryModal';
import { PhotoGallery } from './PhotoGallery';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface PlantHistoryItemProps {
  historyItem: PlantHistory;
  plantId: string;
  onEditSuccess: () => void;
  onDelete: () => void;
  isLast?: boolean;
  isPublic?: boolean;
}

export function PlantHistoryItem({
  historyItem,
  plantId,
  onEditSuccess,
  onDelete,
  isLast = false,
  isPublic = false,
}: PlantHistoryItemProps) {
  const t = useTranslations('PlantHistoryTimeline');
  const format = useFormatter();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);

  const photoUrls = historyItem.photos.map(photo => getPlantHistoryPhotoUrl(photo)!);

  const formattedDate = format.dateTime(new Date(historyItem.date), { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <>
      <div className="group relative flex gap-4">
        {/* Timeline: small dot + hairline down to the next entry */}
        <div className="relative flex w-3 shrink-0 justify-center pt-[7px]">
          <span className="relative z-10 h-2.5 w-2.5 rounded-full bg-primary/70 ring-4 ring-background" />
          {!isLast && <span className="absolute bottom-0 top-[18px] w-px bg-border dark:bg-white/10" />}
        </div>

        <div className={cn('min-w-0 flex-1', isLast ? 'pb-2' : 'pb-9')}>
          <div className="flex min-h-[24px] items-center justify-between gap-2">
            <span className="text-[14px] font-medium text-foreground/80">{formattedDate}</span>
            {!isPublic && (
              <div className="-my-1 flex gap-0.5">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(true)}
                  aria-label={t('edit')}
                  title={t('edit')}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]"
                >
                  <Pencil className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button
                      type="button"
                      aria-label={t('deleteDialog.delete')}
                      title={t('deleteDialog.delete')}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-destructive dark:hover:bg-white/[0.06]"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className={softAlertContentClass}>
                    <AlertDialogHeader>
                      <AlertDialogTitle className={softAlertTitleClass}>{t('deleteDialog.title')}</AlertDialogTitle>
                      <AlertDialogDescription className="text-[15px] leading-relaxed">
                        {t('deleteDialog.description')}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className={softAlertFooterClass}>
                      <AlertDialogCancel className={cn(buttonVariants({ variant: 'soft', size: 'field' }), softAlertCancelExtraClass)}>
                        {t('deleteDialog.cancel')}
                      </AlertDialogCancel>
                      <AlertDialogAction onClick={onDelete} className={buttonVariants({ variant: 'flat-destructive', size: 'field' })}>
                        {t('deleteDialog.delete')}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>

          {historyItem.comment && (
            <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{historyItem.comment}</p>
          )}

          {historyItem.photos.length > 0 && (
            <div className="mt-3 grid max-w-md grid-cols-3 gap-2">
              {historyItem.photos.map((photo, index) => (
                <button
                  key={photo}
                  type="button"
                  onClick={() => setSelectedPhotoIndex(index)}
                  className="aspect-square overflow-hidden rounded-xl bg-muted"
                >
                  <img
                    src={getPlantHistoryPhotoUrl(photo)}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.04]"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {!isPublic && (
        <EditHistoryModal
          open={isEditModalOpen}
          onOpenChange={setIsEditModalOpen}
          onSuccess={onEditSuccess}
          plantId={plantId}
          historyItem={historyItem}
        />
      )}

      {selectedPhotoIndex !== null && (
        <PhotoGallery
          photos={photoUrls}
          initialIndex={selectedPhotoIndex}
          onClose={() => setSelectedPhotoIndex(null)}
        />
      )}
    </>
  );
}
