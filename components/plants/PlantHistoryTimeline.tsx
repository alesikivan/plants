'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Loader2, NotebookPen, Plus } from 'lucide-react';
import {
  softEmptyIconClass,
  softEmptyPanelButtonClass,
  softEmptyPanelClass,
  softEmptyTextClass,
  softEmptyTitleClass,
} from '@/components/ui/soft-styles';
import { PlantHistory, plantHistoryApi } from '@/lib/api';
import { toast } from 'sonner';
import { AddHistoryModal } from './AddHistoryModal';
import { PlantHistoryItem } from './PlantHistoryItem';

interface PlantHistoryTimelineProps {
  plantId: string;
  isPublic?: boolean;
  initialHistory?: PlantHistory[];
}

export function PlantHistoryTimeline({
  plantId,
  isPublic = false,
  initialHistory = [],
}: PlantHistoryTimelineProps) {
  const t = useTranslations('PlantHistoryTimeline');
  const [history, setHistory] = useState<PlantHistory[]>(initialHistory);
  const [isLoading, setIsLoading] = useState(initialHistory.length === 0);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    if (initialHistory.length > 0) return;
    loadHistory();
  }, [initialHistory.length, plantId]);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const data = isPublic
        ? await plantHistoryApi.getPublic(plantId)
        : await plantHistoryApi.getAll(plantId);
      setHistory(data);
    } catch (error) {
      toast.error(t('loadError'));
      console.error('Failed to load history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddSuccess = () => {
    loadHistory();
  };

  const handleEditSuccess = () => {
    loadHistory();
  };

  const handleDelete = async (historyId: string) => {
    try {
      await plantHistoryApi.delete(plantId, historyId);
      toast.success(t('deleteSuccess'));
      loadHistory();
    } catch (error) {
      toast.error(t('deleteError'));
      console.error('Failed to delete history:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <section className="space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl font-normal tracking-tight">{t('title')}</h2>
          {history.length > 0 && (
            <p className="mt-1 text-[15px] text-muted-foreground">{t('total', { count: history.length })}</p>
          )}
        </div>
        {!isPublic && history.length > 0 && (
          <Button variant="flat" size="field" onClick={() => setIsAddModalOpen(true)} className="shrink-0 gap-1.5">
            <Plus />
            <span className="hidden sm:inline">{t('addButton')}</span>
            <span className="sm:hidden">{t('addButtonShort')}</span>
          </Button>
        )}
      </div>

      {history.length === 0 ? (
        <div className={softEmptyPanelClass}>
          <NotebookPen className={softEmptyIconClass} strokeWidth={1.5} />
          <h3 className={softEmptyTitleClass}>{t('empty')}</h3>
          {!isPublic && (
            <>
              <p className={softEmptyTextClass}>{t('emptyMessage')}</p>
              <Button variant="soft" size="field" onClick={() => setIsAddModalOpen(true)} className={softEmptyPanelButtonClass}>
                <Plus className="h-4 w-4" />
                {t('addButton')}
              </Button>
            </>
          )}
        </div>
      ) : (
        <div>
          {history.map((item, index) => (
            <PlantHistoryItem
              key={item._id}
              historyItem={item}
              plantId={plantId}
              onEditSuccess={handleEditSuccess}
              onDelete={() => handleDelete(item._id)}
              isLast={index === history.length - 1}
              isPublic={isPublic}
            />
          ))}
        </div>
      )}

      {!isPublic && (
        <AddHistoryModal
          open={isAddModalOpen}
          onOpenChange={setIsAddModalOpen}
          onSuccess={handleAddSuccess}
          plantId={plantId}
        />
      )}
    </section>
  );
}
