'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';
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
import { plantsApi, Plant, shelvesApi, Shelf, getPlantPhotoUrl } from '@/lib/api';
import { toast } from 'sonner';
import { PlantSelector } from './PlantSelector';
import { comboboxSoftTriggerClass } from '@/components/ui/combobox';
import {
  softDialogContentClass,
  softDialogFooterClass,
  softDialogHeaderClass,
  softDialogTitleClass,
  softLabelClass,
} from '@/components/ui/soft-styles';
import { cn } from '@/lib/utils';
import { trackEvent } from '@/lib/analytics';

interface EditPlantModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plant: Plant | null;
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

export function EditPlantModal({ open, onOpenChange, plant, onSuccess }: EditPlantModalProps) {
  const t = useTranslations('EditPlantModal');
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [selectedGenusId, setSelectedGenusId] = useState<string>('');
  const [selectedVarietyId, setSelectedVarietyId] = useState<string>('');
  const [selectedShelfIds, setSelectedShelfIds] = useState<string[]>([]);
  const [purchaseDate, setPurchaseDate] = useState<Date | undefined>(new Date());
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingShelves, setIsLoadingShelves] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<PlantFormData>();
  const description = watch('description') ?? '';

  useEffect(() => {
    if (open) {
      trackEvent('plant_edit_modal_opened');
    }
  }, [open]);

  // Инициализация формы при открытии модального окна
  useEffect(() => {
    if (open && plant) {
      setSelectedGenusId(typeof plant.genusId === 'object' ? plant.genusId._id : plant.genusId);
      setSelectedVarietyId(typeof plant.varietyId === 'object' ? plant.varietyId?._id || '' : plant.varietyId || '');
      setSelectedShelfIds(plant.shelfIds || []);
      setPurchaseDate(plant.purchaseDate ? new Date(plant.purchaseDate) : new Date());
      if (plant.photo) {
        setPhotoPreview(getPlantPhotoUrl(plant.photo) ?? null);
      }
      loadShelves();
    }
  }, [open, plant]);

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
    }
  }, [open, reset]);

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
    if (!plant) return;

    setIsLoading(true);
    try {
      await plantsApi.update(plant._id, {
        genusId: selectedGenusId,
        varietyId: selectedVarietyId || undefined,
        shelfIds: selectedShelfIds.length > 0 ? selectedShelfIds : undefined,
        purchaseDate: purchaseDate ? purchaseDate.toISOString() : undefined,
        photo: selectedFile || undefined,
        description: data.description || undefined,
      });
      trackEvent('plant_updated', {
        has_photo: !!selectedFile,
        has_variety: !!selectedVarietyId,
        has_shelves: selectedShelfIds.length > 0,
        has_description: !!(data.description),
      });
      toast.success(t('toasts.success'));
      reset();
      setSelectedGenusId('');
      setSelectedVarietyId('');
      setSelectedShelfIds([]);
      setPurchaseDate(new Date());
      setPhotoPreview(null);
      setSelectedFile(null);
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      toast.error(t('toasts.error'));
      console.error('Failed to update plant:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      return;
    }

    trackEvent('plant_photo_selected', { modal: 'edit' });
    setSelectedFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    trackEvent('plant_photo_removed', { modal: 'edit' });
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

  if (!plant) return null;

  return (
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
                defaultValue={plant.description || ''}
              />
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
              {isLoading ? t('buttons.saving') : t('buttons.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
