'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { shelvesApi, plantsApi, Plant, getPlantPhotoUrl } from '@/lib/api';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { PlantPickList } from './PlantPickList';
import {
  softDialogContentClass,
  softDialogDescriptionClass,
  softDialogFooterClass,
  softDialogHeaderClass,
  softDialogTitleClass,
} from '@/components/ui/soft-styles';
import { useAuthStore } from '@/lib/store/authStore';
import { getDisplayName } from '@/lib/utils/language';

interface ManagePlantsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  shelf: {
    _id: string;
    name: string;
    plants?: Plant[];
  };
}

export function ManagePlantsModal({ open, onOpenChange, onSuccess, shelf }: ManagePlantsModalProps) {
  const t = useTranslations('ManagePlantsModal');
  const user = useAuthStore((state) => state.user);
  const language = user?.preferredLanguage || 'ru';
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingPlants, setIsLoadingPlants] = useState(false);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [selectedPlantIds, setSelectedPlantIds] = useState<string[]>([]);
  const [plantSearch, setPlantSearch] = useState('');

  // Загрузка растений при открытии модального окна
  useEffect(() => {
    if (open) {
      loadPlants();
      // Устанавливаем уже добавленные растения
      if (shelf.plants) {
        const validIds = shelf.plants
          .map(p => p._id)
          .filter(id => id && id !== 'undefined' && id !== 'null');
        setSelectedPlantIds(validIds);
      }
    }
  }, [open, shelf]);

  const loadPlants = async () => {
    setIsLoadingPlants(true);
    try {
      const data = await plantsApi.getAll();
      // Теперь все растения могут быть на нескольких полках, показываем все
      setPlants(data);
    } catch (error) {
      toast.error(t('loadingText'));
      console.error('Failed to load plants:', error);
    } finally {
      setIsLoadingPlants(false);
    }
  };

  const onSubmit = async () => {
    setIsLoading(true);
    try {
      // Фильтруем только валидные ID перед отправкой
      const validPlantIds = selectedPlantIds.filter(id => id && id !== 'undefined' && id !== 'null');

      // Используем новый метод для массового обновления
      await shelvesApi.updatePlants(shelf._id, validPlantIds);

      const currentPlantIds = shelf.plants?.map(p => p._id).filter(id => id && id !== 'undefined') || [];
      const totalChanges =
        validPlantIds.filter(id => !currentPlantIds.includes(id)).length +
        currentPlantIds.filter(id => !validPlantIds.includes(id)).length;

      if (totalChanges > 0) {
        toast.success(t('toasts.updated', { count: totalChanges }));
      } else {
        toast.info(t('toasts.noChanges'));
      }

      setSelectedPlantIds([]);
      setPlantSearch('');
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      toast.error(t('toasts.updateError'));
      console.error('Failed to update plants:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlantToggle = (plantId: string) => {
    // Проверяем валидность ID перед добавлением
    if (!plantId || plantId === 'undefined' || plantId === 'null') {
      console.error('Invalid plant ID:', plantId);
      return;
    }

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

  // Any close (×, overlay, Esc) discards the unsaved selection; it is restored from the shelf on open
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setSelectedPlantIds([]);
      setPlantSearch('');
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={softDialogContentClass}>
        <DialogHeader className={softDialogHeaderClass}>
          <DialogTitle className={softDialogTitleClass}>{t('title')}</DialogTitle>
          <DialogDescription className={softDialogDescriptionClass}>
            {t('description', { shelfName: shelf.name })}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-2 py-3">
          {isLoadingPlants ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" strokeWidth={1.75} />
              <span className="sr-only">{t('loadingText')}</span>
            </div>
          ) : plants.length === 0 ? (
            <p className="rounded-xl bg-muted/60 px-4 py-6 text-center text-sm text-muted-foreground dark:bg-white/[0.04]">
              {t('noPlants')}
            </p>
          ) : (
            <>
              <PlantPickList
                plants={filteredPlants}
                selectedIds={selectedPlantIds}
                onToggle={handlePlantToggle}
                getName={getPlantDisplayName}
                search={plantSearch}
                onSearchChange={setPlantSearch}
                searchPlaceholder={t('search.placeholder')}
                notFoundText={t('notFound')}
                maxHeightClass="max-h-[50svh]"
              />
              <p className="text-right text-xs tabular-nums text-muted-foreground">
                {t('stats.summary', { selected: selectedPlantIds.length, total: plants.length })}
              </p>
            </>
          )}
        </div>

        {/* Closing is via ×, overlay click or Esc — no separate cancel button */}
        <DialogFooter className={softDialogFooterClass}>
          <Button type="button" variant="flat" size="field" className="w-full" onClick={onSubmit} disabled={isLoading}>
            {isLoading ? t('buttons.saving') : t('buttons.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
