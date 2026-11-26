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
import { Send } from 'lucide-react';
import { plantHistoryApi, CreatePlantHistoryDto } from '@/lib/api';
import { toast } from 'sonner';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuthStore } from '@/lib/store/authStore';
import { cn } from '@/lib/utils';
import { comboboxSoftTriggerClass } from '@/components/ui/combobox';
import {
  softCheckboxClass,
  softDialogContentClass,
  softDialogFooterClass,
  softDialogHeaderClass,
  softDialogTitleClass,
  softGroupClass,
  softLabelClass,
} from '@/components/ui/soft-styles';

interface AddHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  plantId: string;
}

export function AddHistoryModal({
  open,
  onOpenChange,
  onSuccess,
  plantId,
}: AddHistoryModalProps) {
  const t = useTranslations('AddHistoryModal');
  const locale = useLocale();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const telegramPublishEnabled = useAuthStore(
    (state) => !!state.user?.telegramPublishHistory && (state.user?.showPlants ?? true) && (state.user?.showPlantHistory ?? true),
  );
  const [publishToTelegram, setPublishToTelegram] = useState(true);

  useEffect(() => {
    if (!open) {
      photoPreviews.forEach(url => URL.revokeObjectURL(url));
      setDate(new Date());
      setComment('');
      setPhotos([]);
      setPhotoPreviews([]);
      setPublishToTelegram(true);
    }
  }, [open]);

  const handleDateFound = (date: Date | null) => {
    setDate(date ?? new Date());
    if (date) {
      toast.info(t('toasts.dateFound', { date: date.toLocaleDateString(locale) }));
    }
  };

  const handlePhotosChange = (files: File[]) => {
    setPhotos(files);
    const previews = files.map(file => URL.createObjectURL(file));
    setPhotoPreviews(previews);
  };

  const handleRemovePhoto = (index: number) => {
    const newPhotos = photos.filter((_, i) => i !== index);
    setPhotos(newPhotos);

    const newPreviews = photoPreviews.filter((_, i) => i !== index);
    // Clean up old preview URL
    URL.revokeObjectURL(photoPreviews[index]);
    setPhotoPreviews(newPreviews);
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

    const hasPhotos = photos.length > 0;
    const hasComment = comment.trim().length > 0;

    if (comment.length > 600) {
      toast.error(t('commentMaxLength'));
      return;
    }

    if (!hasComment && !hasPhotos) {
      toast.error(t('commentLabel'));
      return;
    }

    setIsSubmitting(true);
    try {
      const historyData: CreatePlantHistoryDto = {
        date: date.toISOString(),
        comment: comment.trim() || undefined,
        photos,
        publishToTelegram: telegramPublishEnabled ? publishToTelegram : undefined,
      };

      await plantHistoryApi.create(plantId, historyData);
      toast.success(t('toasts.success'));
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      toast.error(t('toasts.error'));
      console.error('Failed to add history:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = !!comment.trim() || photos.length > 0;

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
            <MultiFileInput
              variant="soft"
              id="photos"
              accept="image/*"
              onFilesChange={handlePhotosChange}
              onDateFound={handleDateFound}
              previews={photoPreviews}
              onRemove={handleRemovePhoto}
              maxSize={5 * 1024 * 1024}
              acceptedFormats={['JPG', 'PNG', 'GIF', 'WebP', 'HEIC']}
              maxFiles={3}
            />
          </div>

          {/* Публикация в Telegram-сообщество (только если включена автопубликация) */}
          {telegramPublishEnabled && (
            <div className={softGroupClass}>
              <label htmlFor="historyPublishToTelegram" className="flex cursor-pointer items-start gap-3 px-4 py-3.5">
                <Checkbox
                  id="historyPublishToTelegram"
                  checked={publishToTelegram}
                  onCheckedChange={(checked) => setPublishToTelegram(!!checked)}
                  className={softCheckboxClass}
                />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex items-center gap-1.5 text-[15px] leading-snug">
                    <Send className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
                    {t('publishToTelegram')}
                  </span>
                  <span className="text-[13px] leading-snug text-muted-foreground">{t('publishToTelegramHint')}</span>
                </span>
              </label>
            </div>
          )}

          {/* Closing is via ×, overlay click or Esc — no separate cancel button */}
          <DialogFooter className={softDialogFooterClass}>
            <Button
              type="submit"
              variant={canSubmit ? 'flat' : 'flat-muted'}
              size="field"
              disabled={isSubmitting || !canSubmit}
              className={cn('w-full', !canSubmit && 'disabled:opacity-100')}
            >
              {isSubmitting ? t('buttons.adding') : t('buttons.add')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
