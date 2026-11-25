'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { DatePicker } from '@/components/ui/date-picker';
import { FileInput } from '@/components/ui/file-input';
import { MultiComboBox } from '@/components/ui/multi-combobox';
import { plantsApi, plantHistoryApi, shelvesApi, Shelf } from '@/lib/api';
import { toast } from 'sonner';
import { Checkbox } from '@/components/ui/checkbox';
import { PlantSelector } from './PlantSelector';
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
import { cn } from '@/lib/utils';
import { trackEvent } from '@/lib/analytics';
import { useAuthStore } from '@/lib/store/authStore';
import { Send } from 'lucide-react';

interface AddPlantModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

interface PlantFormData {
  genusId: string;
  varietyId?: string;
  shelfIds?: string[];
  purchaseDate?: Date;
  photo?: FileList;
  description?: string;
}

export function AddPlantModal({ open, onOpenChange, onSuccess }: AddPlantModalProps) {
  const t = useTranslations('AddPlantModal');
  const locale = useLocale();
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [selectedGenusId, setSelectedGenusId] = useState<string>('');
  const [selectedVarietyId, setSelectedVarietyId] = useState<string>('');
  const [selectedShelfIds, setSelectedShelfIds] = useState<string[]>([]);
  const [purchaseDate, setPurchaseDate] = useState<Date | undefined>(new Date());
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingShelves, setIsLoadingShelves] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [createFirstHistory, setCreateFirstHistory] = useState(false);
  const telegramPublishEnabled = useAuthStore((state) => !!state.user?.telegramPublishPlants && (state.user?.showPlants ?? true));
  const [publishToTelegram, setPublishToTelegram] = useState(true);
  const [historyComment, setHistoryComment] = useState('');

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<PlantFormData>();
  const description = watch('description') ?? '';

  useEffect(() => {
    if (open) {
      trackEvent('plant_add_modal_opened');
    }
  }, [open]);

  // Сброс состояния при закрытии модального окна
  useEffect(() => {
    if (!open) {
      reset();
      setSelectedGenusId('');
      setSelectedVarietyId('');
      setSelectedShelfIds([]);
      setPurchaseDate(new Date());
      setPhotoPreview(null);
      setSelectedFile(null);
      setCreateFirstHistory(false);
      setHistoryComment('');
      setPublishToTelegram(true);
    }
  }, [open]);

  // Загрузка полок при открытии модального окна
  useEffect(() => {
    if (open) {
      loadShelves();
    }
  }, [open]);

  const loadShelves = async () => {
    setIsLoadingShelves(true);
    try {
      const data = await shelvesApi.getAll();
      setShelves(data);
    } catch (error) {
      toast.error(t('toasts.shelvesError'));
      console.error('Failed to load shelves:', error);
    } finally {
      setIsLoadingShelves(false);
    }
  };

  const onSubmit = async (data: PlantFormData) => {
    setIsLoading(true);
    try {
      const plant = await plantsApi.create({
        genusId: data.genusId,
        varietyId: data.varietyId || undefined,
        shelfIds: selectedShelfIds.length > 0 ? selectedShelfIds : undefined,
        purchaseDate: purchaseDate ? purchaseDate.toISOString() : undefined,
        photo: selectedFile || undefined,
        description: data.description || undefined,
        withFirstHistory: createFirstHistory && !!selectedFile,
        publishToTelegram: telegramPublishEnabled ? publishToTelegram : undefined,
      });
      trackEvent('plant_created', {
        has_photo: !!selectedFile,
        has_variety: !!data.varietyId,
        has_shelves: selectedShelfIds.length > 0,
        has_description: !!(data.description),
        telegram_publish: telegramPublishEnabled ? publishToTelegram : null,
      });

      if (createFirstHistory && selectedFile) {
        try {
          await plantHistoryApi.create(plant._id, {
            date: (purchaseDate ?? new Date()).toISOString(),
            comment: historyComment || undefined,
            photos: [selectedFile],
            skipNotification: true,
          });
        } catch {
          toast.error(t('toasts.historyError'));
        }
      }

      toast.success(t('toasts.success'));
      reset();
      setSelectedGenusId('');
      setSelectedVarietyId('');
      setSelectedShelfIds([]);
      setPurchaseDate(new Date());
      setPhotoPreview(null);
      setSelectedFile(null);
      setCreateFirstHistory(false);
      setHistoryComment('');
      setPublishToTelegram(true);
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      toast.error(t('toasts.error'));
      console.error('Failed to create plant:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDateFound = (date: Date | null) => {
    setPurchaseDate(date ?? new Date());
    if (date) {
      const dateLocale = locale === 'ru' ? 'ru-RU' : 'en-US';
      toast.info(t('toasts.dateFound', { date: date.toLocaleDateString(dateLocale) }));
    }
  };

  const handleFileChange = (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      setPhotoPreview(null);
      return;
    }

    trackEvent('plant_photo_selected', { modal: 'add' });
    setSelectedFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    trackEvent('plant_photo_removed', { modal: 'add' });
    setSelectedFile(null);
    setPhotoPreview(null);
  };

  const handleGenusChange = (genusId: string) => {
    setSelectedGenusId(genusId);
    setValue('genusId', genusId);
    setSelectedVarietyId('');
    setValue('varietyId', '');
  };

  const handleVarietyChange = (varietyId: string) => {
    setSelectedVarietyId(varietyId);
    setValue('varietyId', varietyId);
  };

  const disableFutureDates = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date > today;
  };

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={softDialogContentClass} aria-describedby={undefined}>
        <DialogHeader className={softDialogHeaderClass}>
          <DialogTitle className={softDialogTitleClass}>{t('title')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 gap-4 py-3">
            {/* Desktop: photo tile left, genus/variety right. Phone: fields first, then a wide photo band */}
            <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
              <div className="order-last h-28 w-full shrink-0 sm:order-first sm:h-auto sm:w-28">
                <Label htmlFor="photo" className="sr-only">{t('photo')}</Label>
                <FileInput
                  id="photo"
                  variant="soft"
                  className="h-full"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/heic,image/heif"
                  onFileChange={handleFileChange}
                  onDateFound={handleDateFound}
                  preview={photoPreview}
                  onRemove={handleRemovePhoto}
                  maxSize={5 * 1024 * 1024}
                  acceptedFormats={['JPG', 'PNG', 'GIF', 'WebP', 'HEIC']}
                />
              </div>
              <div className="grid min-w-0 grid-cols-1 gap-3 sm:flex-1">
                <PlantSelector
                  selectedGenusId={selectedGenusId}
                  selectedVarietyId={selectedVarietyId}
                  onGenusChange={handleGenusChange}
                  onVarietyChange={handleVarietyChange}
                  allowCreate
                  required
                  genusError={!!errors.genusId}
                  variant="soft"
                />
              </div>
            </div>

            {/* Shelves + purchase date: side by side on wider screens */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid min-w-0 gap-2">
                <Label className={softLabelClass}>{t('shelves')}</Label>
                <MultiComboBox
                  options={shelves.map((s) => ({ value: s._id, label: s.name }))}
                  values={selectedShelfIds}
                  onValuesChange={setSelectedShelfIds}
                  placeholder={t('shelvesPlaceholder')}
                  searchPlaceholder={t('shelvesSearchPlaceholder')}
                  emptyText={t('shelvesEmpty')}
                  isLoading={isLoadingShelves}
                  className={cn(comboboxSoftTriggerClass, 'h-auto min-h-10 py-1.5')}
                />
              </div>
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="purchaseDate" className={softLabelClass}>{t('purchaseDate')}</Label>
                <DatePicker
                  date={purchaseDate}
                  onDateChange={setPurchaseDate}
                  placeholder={t('purchaseDatePlaceholder')}
                  disabledMatcher={disableFutureDates}
                  className={cn(comboboxSoftTriggerClass, 'justify-start gap-2 [&_svg]:mr-0 [&_svg]:text-muted-foreground')}
                />
              </div>
            </div>

            {/* Описание */}
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="description" className={softLabelClass}>{t('description')}</Label>
                <span className={cn('text-xs tabular-nums', description.length >= 600 ? 'text-destructive' : 'text-muted-foreground')}>
                  {description.length}/600
                </span>
              </div>
              <Textarea
                id="description"
                variant="soft"
                placeholder={t('descriptionPlaceholder')}
                {...register('description', { maxLength: 600 })}
                rows={3}
              />
            </div>

            {/* Options as one grouped list */}
            <div className={softGroupClass}>
              <div className={cn('px-4 py-3.5', !selectedFile && 'opacity-60')}>
                <label
                  htmlFor="createFirstHistory"
                  className={cn('flex items-start gap-3', selectedFile ? 'cursor-pointer' : 'cursor-default')}
                >
                  <Checkbox
                    id="createFirstHistory"
                    checked={createFirstHistory}
                    disabled={!selectedFile}
                    onCheckedChange={(checked) => setCreateFirstHistory(!!checked)}
                    className={softCheckboxClass}
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[15px] leading-snug">{t('firstHistory')}</span>
                    <span className="text-[13px] leading-snug text-muted-foreground">
                      {selectedFile ? t('firstHistoryHint') : t('firstHistoryNoPhoto')}
                    </span>
                  </span>
                </label>
                {createFirstHistory && selectedFile && (
                  <Textarea
                    variant="soft"
                    placeholder={t('historyCommentPlaceholder')}
                    value={historyComment}
                    onChange={(e) => setHistoryComment(e.target.value)}
                    rows={2}
                    maxLength={600}
                    className="mt-3 bg-background dark:bg-white/[0.06]"
                  />
                )}
              </div>

              {/* Публикация в Telegram-сообщество (только если включена автопубликация) */}
              {telegramPublishEnabled && (
                <label htmlFor="publishToTelegram" className="flex cursor-pointer items-start gap-3 px-4 py-3.5">
                  <Checkbox
                    id="publishToTelegram"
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
              )}
            </div>
          </div>

          {/* Closing is via ×, overlay click or Esc — no separate cancel button */}
          <DialogFooter className={softDialogFooterClass}>
            <Button
              type="submit"
              variant={selectedGenusId ? 'flat' : 'flat-muted'}
              size="field"
              // flat-muted already reads as "not ready"; don't fade it twice
              className={cn('w-full', !selectedGenusId && 'disabled:opacity-100')}
              disabled={isLoading || !selectedGenusId}
            >
              {isLoading ? t('buttons.adding') : t('buttons.add')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    </>
  );
}
