'use client';

import { useState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Layers, Search, X, GripVertical, Check, Loader2 } from 'lucide-react';
import {
  softEmptyIconClass,
  softEmptyPanelButtonClass,
  softEmptyPanelClass,
  softEmptyTextClass,
  softEmptyTitleClass,
} from '@/components/ui/soft-styles';
import { shelvesApi, Shelf } from '@/lib/api';
import { AddShelfModal } from '@/components/shelves/AddShelfModal';
import { ShelfCard } from '@/components/shelves/ShelfCard';
import { SortableShelfCard } from '@/components/shelves/SortableShelfCard';
import { sortableOverlayClass } from '@/components/ui/sortable-card';
import { toast } from 'sonner';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable';

export default function ShelvesPage() {
  const t = useTranslations('ShelvesPage');
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFiltering, setIsFiltering] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const searchRef = useRef('');

  const [isReorderMode, setIsReorderMode] = useState(false);
  const [isReorderSaving, setIsReorderSaving] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  );

  useEffect(() => {
    loadShelves();
  }, []);

  const loadShelves = async () => {
    setIsLoading(true);
    try {
      const data = await shelvesApi.getAll();
      setShelves(data);
    } catch (error) {
      toast.error(t('messages.loadError'));
      console.error('Failed to load shelves:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const applySearch = async (search: string) => {
    setIsFiltering(true);
    try {
      const data = await shelvesApi.getAll({ search: search || undefined });
      setShelves(data);
    } catch (error) {
      toast.error(t('messages.loadError'));
      console.error('Failed to search shelves:', error);
    } finally {
      setIsFiltering(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    searchRef.current = value;
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      applySearch(searchRef.current);
    }, 400);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    searchRef.current = '';
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    applySearch('');
  };

  const handleSuccess = () => {
    handleClearSearch();
    loadShelves();
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = shelves.findIndex((s) => s._id === active.id);
    const newIndex = shelves.findIndex((s) => s._id === over.id);
    setShelves(arrayMove(shelves, oldIndex, newIndex));
  };

  const handleSaveOrder = async () => {
    setIsReorderSaving(true);
    try {
      await shelvesApi.reorder(shelves.map((s) => s._id));
      setIsReorderMode(false);
      toast.success(t('messages.orderSaved'));
    } catch {
      toast.error(t('messages.saveOrderError'));
    } finally {
      setIsReorderSaving(false);
    }
  };

  const handleCancelReorder = () => {
    setIsReorderMode(false);
    loadShelves();
  };

  return (
    <div className="space-y-5 pt-6 animate-in fade-in slide-in-from-bottom-2 duration-700">
      {/* Header: title and actions share one row on every screen size */}
      <div className="flex items-start justify-between gap-3 sm:items-end">
        <div className="min-w-0">
          <h1 className="font-serif text-3xl font-normal tracking-tight">{t('header.title')}</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">{t('header.description')}</p>
        </div>
        {isReorderMode ? (
          <div className="flex shrink-0 gap-2">
            <Button
              variant="soft"
              size="field"
              onClick={handleCancelReorder}
              disabled={isReorderSaving}
              className="w-10 gap-2 px-0 sm:w-auto sm:px-4"
              title={t('buttons.cancelReorder')}
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">{t('buttons.cancelReorder')}</span>
            </Button>
            <Button
              variant="flat"
              size="field"
              onClick={handleSaveOrder}
              disabled={isReorderSaving}
              className="w-10 gap-2 px-0 sm:w-auto sm:px-4"
              title={t('buttons.saveOrder')}
            >
              <Check className="h-4 w-4" />
              <span className="hidden sm:inline">{t('buttons.saveOrder')}</span>
            </Button>
          </div>
        ) : (
          <div className="flex shrink-0 gap-2">
            {shelves.length > 1 && !searchQuery && (
              <Button
                variant="soft"
                size="field"
                onClick={() => setIsReorderMode(true)}
                className="w-10 shrink-0 px-0 sm:w-auto sm:gap-2 sm:px-4"
                title={t('buttons.reorder')}
              >
                <GripVertical className="h-4 w-4" />
                <span className="hidden sm:inline">{t('buttons.reorder')}</span>
              </Button>
            )}
            <Button variant="flat" size="field" onClick={() => setIsModalOpen(true)} className="gap-1.5 px-3.5 sm:gap-2 sm:px-4">
              <Plus className="h-4 w-4" />
              {/* Short label on phones so it fits next to the title */}
              <span className="sm:hidden">{t('buttons.createShelfShort')}</span>
              <span className="hidden sm:inline">{t('buttons.createShelf')}</span>
            </Button>
          </div>
        )}
      </div>

      {/* Search */}
      {!isReorderMode && !isLoading && shelves.length > 0 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            variant="soft"
            placeholder={t('search.placeholder')}
            value={searchQuery}
            onChange={handleSearchChange}
            className="pl-9 pr-9"
          />
          {searchQuery && (
            <button
              onClick={handleClearSearch}
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground dark:hover:bg-white/10"
              aria-label={t('empty.noResults.button')}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Shelves Grid */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" strokeWidth={1.75} />
          <span className="sr-only">{t('messages.loading')}</span>
        </div>
      ) : shelves.length === 0 && !searchQuery ? (
        <div className={softEmptyPanelClass}>
          <Layers className={softEmptyIconClass} strokeWidth={1.5} />
          <h3 className={softEmptyTitleClass}>{t('empty.noShelves.title')}</h3>
          <p className={softEmptyTextClass}>{t('empty.noShelves.description')}</p>
          <Button variant="flat" size="field" onClick={() => setIsModalOpen(true)} className="mt-6 gap-2">
            <Plus className="w-4 h-4" />
            {t('empty.noShelves.button')}
          </Button>
        </div>
      ) : shelves.length === 0 && searchQuery ? (
        <div className={softEmptyPanelClass}>
          <Search className={softEmptyIconClass} strokeWidth={1.5} />
          <h3 className={softEmptyTitleClass}>{t('empty.noResults.title')}</h3>
          <p className={softEmptyTextClass}>{t('empty.noResults.description')}</p>
          <Button variant="soft" size="field" onClick={handleClearSearch} className={softEmptyPanelButtonClass}>
            <X className="w-4 h-4" />
            {t('empty.noResults.button')}
          </Button>
        </div>
      ) : isReorderMode ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={shelves.map((s) => s._id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
              {shelves.map((shelf, index) => (
                <SortableShelfCard key={shelf._id} shelf={shelf} index={index} />
              ))}
            </div>
          </SortableContext>
          <DragOverlay>
            {activeDragId ? (
              <div className={sortableOverlayClass}>
                <ShelfCard
                  shelf={shelves.find((s) => s._id === activeDragId)!}
                  index={shelves.findIndex((s) => s._id === activeDragId)}
                />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        <div className={`grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 transition-opacity duration-200 ${isFiltering ? 'opacity-50' : 'opacity-100'}`}>
          {shelves.map((shelf, index) => (
            <ShelfCard key={shelf._id} shelf={shelf} index={index} />
          ))}
        </div>
      )}

      {/* Add Shelf Modal */}
      <AddShelfModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
