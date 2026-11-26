'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { DatePicker } from '@/components/ui/date-picker';
import { MultiFileInput } from '@/components/ui/multi-file-input';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { comboboxSoftTriggerClass } from '@/components/ui/combobox';
import {
  softDialogContentClass,
  softDialogFooterClass,
  softDialogHeaderClass,
  softDialogTitleClass,
  softLabelClass,
} from '@/components/ui/soft-styles';
import { plantHistoryApi, UpdatePlantHistoryDto, PlantHistory, getPlantHistoryPhotoUrl } from '@/lib/api';
import { toast } from 'sonner';

interface EditHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  plantId: string;
  historyItem: PlantHistory;
}

export function EditHistoryModal({
  open,
  onOpenChange,
  onSuccess,
  plantId,
  historyItem,
}: EditHistoryModalProps) {
  const t = useTranslations('EditHistoryModal');
  const locale = useLocale();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [comment, setComment] = useState('');
  const [existingPhotos, setExistingPhotos] = useState<string[]>([]);
  const [newPhotos, setNewPhotos] = useState<File[]>([]);
  const [newPhotoPreviews, setNewPhotoPreviews] = useState<string[]>([]);
  const [removePhotos, setRemovePhotos] = useState<string[]>([]);

  useEffect(() => {
    if (open && historyItem) {
      setDate(new Date(historyItem.date));
      setComment(historyItem.comment ?? '');
      setExistingPhotos(historyItem.photos);
      setNewPhotoPreviews(prev => { prev.forEach(url => URL.revokeObjectURL(url)); return []; });
      setNewPhotos([]);
      setRemovePhotos([]);
    }
  }, [open, historyItem]);

  const handleNewPhotosChange = (files: File[]) => {
    // Check file type for each file
    const validFiles = files.filter(file => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${t('photosLabel')} ${file.name}`);
        return false;
      }
      return true;
    });

    setNewPhotos(validFiles);

    // Create previews
    const previews = validFiles.map(file => URL.createObjectURL(file));
    setNewPhotoPreviews(previews);
  };

  const handleRemoveExistingPhoto = (photo: string) => {
    setExistingPhotos(existingPhotos.filter(p => p !== photo));
    setRemovePhotos([...removePhotos, photo]);
  };

  const handleDateFound = (date: Date | null) => {
    setDate(date ?? new Date());
    if (date) {
      toast.info(t('toasts.dateFound', { date: date.toLocaleDateString(locale) }));
    }
  };

  const handleRemoveNewPhoto = (index: number) => {
    const newPhotosList = newPhotos.filter((_, i) => i !== index);
    setNewPhotos(newPhotosList);

    const newPreviews = newPhotoPreviews.filter((_, i) => i !== index);
    // Clean up old preview URL
    URL.revokeObjectURL(newPhotoPreviews[index]);
    setNewPhotoPreviews(newPreviews);
  };

  const disableFutureDates = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date > today;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!date) {
      toast.error(t('dateLabel'));
      return;
    }

    const hasPhotos = existingPhotos.length > 0 || newPhotos.length > 0;
    const hasComment = comment.trim().length > 0;

    if (comment.length > 600) {
      toast.error(t('commentMaxLength'));
      return;
    }

    if (!hasComment && !hasPhotos) {
      toast.error(t('commentLabel'));
      return;
    }

    if (existingPhotos.length + newPhotos.length > 3) {
      toast.error(t('toasts.tooManyPhotos'));
      return;
    }

    setIsSubmitting(true);
    try {
      await plantHistoryApi.update(plantId, historyItem._id, {
        date: date.toISOString(),
        comment,
        photos: newPhotos.length > 0 ? newPhotos : undefined,
        removePhotos: removePhotos.length > 0 ? removePhotos : undefined,
      });
      toast.success(t('toasts.success'));
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      toast.error(t('toasts.error'));
      console.error('Failed to update history:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = !!comment.trim() || existingPhotos.length > 0 || newPhotos.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={softDialogContentClass} aria-describedby={undefined} onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader className={softDialogHeaderClass}>
          <DialogTitle className={softDialogTitleClass}>{t('title')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid min-w-0 gap-2">
            <Label htmlFor="date" className={softLabelClass}>{t('dateLabel')}</Label>
            <DatePicker
              date={date}
              onDateChange={setDate}
              placeholder={t('datePlaceholder')}
              disabledMatcher={disableFutureDates}
              className={cn(comboboxSoftTriggerClass, 'justify-start gap-2 [&_svg]:mr-0 [&_svg]:text-muted-foreground')}
            />
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="comment" className={softLabelClass}>{t('commentLabel')}</Label>
              <span className={cn('text-xs tabular-nums', comment.length >= 600 ? 'text-destructive' : 'text-muted-foreground')}>
                {comment.length}/600
              </span>
            </div>
            <Textarea
              id="comment"
              variant="soft"
              placeholder={t('commentPlaceholder')}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
            />
          </div>

          <div className="grid gap-2">
            <Label className={softLabelClass}>{t('photosLabel')}</Label>
            {/* Saved photos and new ones live in one row of tiles (max 3 in total) */}
            <MultiFileInput
              variant="soft"
              id="photos"
              accept="image/*"
              onFilesChange={handleNewPhotosChange}
              onDateFound={handleDateFound}
              previews={newPhotoPreviews}
              onRemove={handleRemoveNewPhoto}
              maxSize={5 * 1024 * 1024}
              acceptedFormats={['JPG', 'PNG', 'GIF', 'WebP', 'HEIC']}
              maxFiles={3 - existingPhotos.length}
              disableDateDetection={true}
              leadingTiles={existingPhotos.map((photo) => (
                <div key={photo} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                  <img src={getPlantHistoryPhotoUrl(photo)} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemoveExistingPhoto(photo)}
                    aria-label={t('buttons.deletePhoto')}
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            />
          </div>

          <DialogFooter className={softDialogFooterClass}>
            <Button
              type="submit"
              variant={canSubmit ? 'flat' : 'flat-muted'}
              size="field"
              disabled={isSubmitting || !canSubmit}
              className={cn('w-full', !canSubmit && 'disabled:opacity-100')}
            >
              {isSubmitting ? t('buttons.saving') : t('buttons.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
