'use client';

import { useState, useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { FileInput } from '@/components/ui/file-input';
import { shelvesApi, plantsApi, Plant, getPlantPhotoUrl } from '@/lib/api';
import { toast } from 'sonner';
import { trackEvent } from '@/lib/analytics';
import { Loader2 } from 'lucide-react';
import { PlantPickList } from './PlantPickList';
import {
  softDialogContentClass,
  softDialogFooterClass,
  softDialogHeaderClass,
  softDialogTitleClass,
  softLabelClass,
} from '@/components/ui/soft-styles';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/lib/store/authStore';
import { getDisplayName } from '@/lib/utils/language';

interface AddShelfModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  editShelf?: {
    _id: string;
    name: string;
    photo?: string;
    plants?: Plant[];
  };
}

interface ShelfFormData {
  name: string;
}

export function AddShelfModal({ open, onOpenChange, onSuccess, editShelf }: AddShelfModalProps) {
  const t = useTranslations('AddShelfModal');
  const user = useAuthStore((state) => state.user);
  const language = user?.preferredLanguage || 'ru';
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingPlants, setIsLoadingPlants] = useState(false);
  const initialPhotoPreview = editShelf?.photo
    ? `${process.env.NEXT_PUBLIC_API_URL}/shelves/photo/${editShelf.photo}`
    : null;
  const [photoPreview, setPhotoPreview] = useState<string | null>(initialPhotoPreview);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [selectedPlantIds, setSelectedPlantIds] = useState<string[]>([]);
  const [plantSearch, setPlantSearch] = useState('');

  const { register, handleSubmit, reset, control, formState: { errors } } = useForm<ShelfFormData>({
    defaultValues: {
      name: editShelf?.name || '',
    },
  });

  const nameValue = useWatch({ control, name: 'name', defaultValue: editShelf?.name || '' });

  // Загрузка растений при открытии модального окна
  useEffect(() => {
    if (open) {
      trackEvent(editShelf ? 'shelf_edit_modal_opened' : 'shelf_create_modal_opened');
      loadPlants();
      // Always start from the shelf's current cover (it may have changed since the last open)
      setPhotoPreview(initialPhotoPreview);
      // Если редактирование - устанавливаем уже добавленные растения
      if (editShelf?.plants) {
        const validIds = editShelf.plants
          .map(p => p._id)
          .filter(id => id && id !== 'undefined' && id !== 'null');
        setSelectedPlantIds(validIds);
      }
    }
  }, [open, editShelf]);

  const loadPlants = async () => {
    setIsLoadingPlants(true);
    try {
      const data = await plantsApi.getAll();
      if (editShelf) {
        // При редактировании показываем растения без полки + растения текущей полки
        const availablePlants = data.filter(
          plant => plant.shelfIds.length === 0 || plant.shelfIds.includes(editShelf._id)
        );
        setPlants(availablePlants);
      } else {
        // При создании показываем все растения (они могут быть на других полках)
        setPlants(data);
      }
    } catch (error) {
      toast.error(t('plants.loadError'));
      console.error('Failed to load plants:', error);
    } finally {
      setIsLoadingPlants(false);
    }
  };

  const onSubmit = async (data: ShelfFormData) => {
    setIsLoading(true);
    try {
      if (editShelf) {
        // Обновляем информацию о полке
        await shelvesApi.update(editShelf._id, {
          name: data.name,
          photo: selectedFile || undefined,
          removePhoto,
        });

        // Управление растениями при редактировании
        const currentPlantIds = editShelf.plants?.map(p => p._id).filter(id => id && id !== 'undefined') || [];
        const validSelectedIds = selectedPlantIds.filter(id => id && id !== 'undefined' && id !== 'null');

        const plantsToAdd = validSelectedIds.filter(id => !currentPlantIds.includes(id));
        const plantsToRemove = currentPlantIds.filter(id => !validSelectedIds.includes(id));

        // Добавляем новые растения
        if (plantsToAdd.length > 0) {
          await Promise.all(
            plantsToAdd.map(plantId => shelvesApi.addPlant(editShelf._id, plantId))
          );
        }

        // Убираем растения
        if (plantsToRemove.length > 0) {
          await Promise.all(
            plantsToRemove.map(plantId => shelvesApi.removePlant(editShelf._id, plantId))
          );
        }

        trackEvent('shelf_updated', { has_photo: !!selectedFile, plants_count: selectedPlantIds.length });
        toast.success(t('toasts.editSuccess'));
      } else {
        const shelf = await shelvesApi.create({
          name: data.name,
          photo: selectedFile || undefined,
        });

        // Привязываем выбранные растения к новой полке
        const validPlantIds = selectedPlantIds.filter(id => id && id !== 'undefined' && id !== 'null');
        if (validPlantIds.length > 0) {
          await Promise.all(
            validPlantIds.map(plantId =>
              shelvesApi.addPlant(shelf._id, plantId)
            )
          );
        }

        trackEvent('shelf_created', { has_photo: !!selectedFile, plants_count: selectedPlantIds.length });
        toast.success(t('toasts.createSuccess'));
      }

      reset();
      setPhotoPreview(null);
      setSelectedFile(null);
      setRemovePhoto(false);
      setSelectedPlantIds([]);
      setPlantSearch('');
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      toast.error(editShelf ? t('toasts.editError') : t('toasts.createError'));
      console.error('Failed to save shelf:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      setPhotoPreview(null);
      return;
    }

    if (!file.type.match(/image\/(jpg|jpeg|png|gif|webp)/)) {
      toast.error(t('invalidFileType'));
      return;
    }

    trackEvent('shelf_photo_selected');
    setSelectedFile(file);
    setRemovePhoto(false);

    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    trackEvent('shelf_photo_removed');
    setSelectedFile(null);
    setPhotoPreview(null);
    if (editShelf?.photo) {
      setRemovePhoto(true);
    }
  };

  const handlePlantToggle = (plantId: string) => {
    setSelectedPlantIds(prev =>
      prev.includes(plantId)
        ? prev.filter(id => id !== plantId)
        : [...prev, plantId]
    );
  };

  const getPlantDisplayName = (plant: Plant) => {
    const genus = typeof plant.genusId === 'object' ? plant.genusId : null;
    const variety = typeof plant.varietyId === 'object' ? plant.varietyId : null;

    const genusName = getDisplayName(genus, language);
    const varietyName = getDisplayName(variety, language);

    return [genusName, varietyName].filter(Boolean).join(' - ') || 'Noname';
  };

  // Фильтрация растений по поисковому запросу
  const filteredPlants = plants.filter(plant => {
    if (!plantSearch) return true;
    const displayName = getPlantDisplayName(plant).toLowerCase();
    return displayName.includes(plantSearch.toLowerCase());
  });

  // Any close (×, overlay, Esc) discards unsaved edits; edit mode gets its original photo back
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      reset();
      setPhotoPreview(initialPhotoPreview);
      setSelectedFile(null);
      setRemovePhoto(false);
      setSelectedPlantIds([]);
      setPlantSearch('');
    }
    onOpenChange(next);
  };

  const nameLength = nameValue?.length || 0;
  const isNameFilled = nameLength > 0;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={softDialogContentClass} aria-describedby={undefined}>
        <DialogHeader className={softDialogHeaderClass}>
          <DialogTitle className={softDialogTitleClass}>
            {editShelf ? t('titleEdit') : t('titleCreate')}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 gap-4 py-3">
            {/* Cover photo tile + name. Phone: name first, then a wide photo band */}
            <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
              <div className="order-last h-24 w-full shrink-0 sm:order-first sm:h-24 sm:w-24">
                <Label htmlFor="photo" className="sr-only">{t('fields.photo.label')}</Label>
                <FileInput
                  id="photo"
                  variant="soft"
                  className="h-full"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                  onFileChange={handleFileChange}
                  preview={photoPreview}
                  onRemove={handleRemovePhoto}
                  maxSize={5 * 1024 * 1024}
                  acceptedFormats={['JPG', 'PNG', 'GIF', 'WebP']}
                />
              </div>
              <div className="grid min-w-0 content-start gap-2 sm:flex-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor="name" className={softLabelClass}>{t('fields.name.label')}</Label>
                  <span className={cn('text-xs tabular-nums', nameLength > 30 ? 'text-destructive' : 'text-muted-foreground')}>
                    {nameLength}/30
                  </span>
                </div>
                <Input
                  id="name"
                  variant="soft"
                  placeholder={t('fields.name.placeholder')}
                  {...register('name', { required: true, maxLength: 30 })}
                />
                {errors.name?.type === 'required' && (
                  <p className="text-[13px] text-destructive">{t('fields.name.required')}</p>
                )}
                {errors.name?.type === 'maxLength' && (
                  <p className="text-[13px] text-destructive">{t('fields.name.maxLength')}</p>
                )}
                <p className="text-[13px] leading-snug text-muted-foreground">{t('fields.photo.helper')}</p>
              </div>
            </div>

            {/* Plants on this shelf */}
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label className={softLabelClass}>
                  {editShelf ? t('plants.manageLabel') : t('plants.addLabel')}
                </Label>
                {selectedPlantIds.length > 0 && (
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {t('plants.selectedCount', { count: selectedPlantIds.length })}
                  </span>
                )}
              </div>
              {isLoadingPlants ? (
                <div className="flex justify-center py-6">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" strokeWidth={1.75} />
                  <span className="sr-only">{t('plants.loadingText')}</span>
                </div>
              ) : plants.length === 0 ? (
                <p className="rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground dark:bg-white/[0.04]">
                  {t('plants.noPlants')}
                </p>
              ) : (
                <PlantPickList
                  plants={filteredPlants}
                  selectedIds={selectedPlantIds}
                  onToggle={handlePlantToggle}
                  getName={getPlantDisplayName}
                  search={plantSearch}
                  onSearchChange={setPlantSearch}
                  searchPlaceholder={t('plants.search.placeholder')}
                  notFoundText={t('plants.notFound')}
                  maxHeightClass="max-h-56"
                />
              )}
            </div>
          </div>

          {/* Closing is via ×, overlay click or Esc — no separate cancel button */}
          <DialogFooter className={softDialogFooterClass}>
            <Button
              type="submit"
              variant={isNameFilled ? 'flat' : 'flat-muted'}
              size="field"
              // flat-muted already reads as "not ready"; don't fade it twice
              className={cn('w-full', !isNameFilled && 'disabled:opacity-100')}
              disabled={isLoading || !isNameFilled}
            >
              {isLoading
                ? (editShelf ? t('buttons.editing') : t('buttons.creating'))
                : (editShelf ? t('buttons.editButton') : t('buttons.createButton'))}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
