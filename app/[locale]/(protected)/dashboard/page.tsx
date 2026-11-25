'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useAuthStore } from '@/lib/store/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ComboBox, comboboxSoftTriggerClass } from '@/components/ui/combobox';
import {
  softEmptyIconClass,
  softEmptyPanelButtonClass,
  softEmptyPanelClass,
  softEmptyTextClass,
  softEmptyTitleClass,
} from '@/components/ui/soft-styles';
import { Leaf, Heart, Plus, Search, X, SlidersHorizontal, GripVertical, Check, Loader2 } from 'lucide-react';
import { wishlistApi, Wishlist, Genus } from '@/lib/api';
import { WishlistCard, AddWishlistModal, SortableWishlistCard } from '@/components/wishlist';
import { sortableOverlayClass } from '@/components/ui/sortable-card';
import { getDisplayName } from '@/lib/utils/language';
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

const COMBOBOX_CLASS = comboboxSoftTriggerClass;

export default function DashboardPage() {
  const t = useTranslations('DashboardPage');
  const locale = useLocale();
  const user = useAuthStore((state) => state.user);
  const language = user?.preferredLanguage || 'ru';
  const router = useRouter();

  const [wishlist, setWishlist] = useState<Wishlist[]>([]);
  const [genera, setGenera] = useState<Genus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFiltering, setIsFiltering] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [genusFilter, setGenusFilter] = useState('');
  const [genusSearch, setGenusSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [isReorderMode, setIsReorderMode] = useState(false);
  const [isReorderSaving, setIsReorderSaving] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  );

  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const filtersRef = useRef({ search: '', genusId: '' });

  useEffect(() => {
    initialLoad();
  }, []);

  const initialLoad = async () => {
    setIsLoading(true);
    try {
      const data = await wishlistApi.getAll();
      setWishlist(data);

      const genusMap = new Map<string, Genus>();
      data.forEach((item) => {
        if (typeof item.genusId === 'object' && item.genusId) {
          genusMap.set((item.genusId as Genus)._id, item.genusId as Genus);
        }
      });
      setGenera(
        Array.from(genusMap.values()).sort((a, b) =>
          getDisplayName(a, language).localeCompare(getDisplayName(b, language))
        )
      );
    } catch (error) {
      toast.error(t('wishlistLoadError'));
      console.error('Failed to load wishlist:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const genusOptions = useMemo(() => {
    const q = genusSearch.toLowerCase();
    return genera
      .filter((g) => !q || getDisplayName(g, language).toLowerCase().includes(q))
      .map((g) => ({ value: g._id, label: locale === 'ru' ? `${g.nameRu} / ${g.nameEn}` : g.nameEn }));
  }, [genera, genusSearch, language, locale]);

  const applyFilters = async (search: string, genusId: string) => {
    setIsFiltering(true);
    try {
      const data = await wishlistApi.getAll({
        search: search || undefined,
        genusId: genusId || undefined,
      });
      setWishlist(data);
    } catch (error) {
      toast.error(t('wishlistLoadError'));
      console.error('Failed to filter wishlist:', error);
    } finally {
      setIsFiltering(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    filtersRef.current.search = value;
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      const { search, genusId } = filtersRef.current;
      applyFilters(search, genusId);
    }, 400);
  };

  const handleGenusChange = (value: string) => {
    setGenusFilter(value);
    setGenusSearch('');
    filtersRef.current.genusId = value;
    applyFilters(filtersRef.current.search, value);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setGenusFilter('');
    setGenusSearch('');
    filtersRef.current = { search: '', genusId: '' };
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    applyFilters('', '');
  };

  const handleSuccess = () => {
    clearFilters();
    initialLoad();
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = wishlist.findIndex((item) => item._id === active.id);
    const newIndex = wishlist.findIndex((item) => item._id === over.id);
    setWishlist(arrayMove(wishlist, oldIndex, newIndex));
  };

  const handleSaveOrder = async () => {
    setIsReorderSaving(true);
    try {
      await wishlistApi.reorder(wishlist.map((item) => item._id));
      setIsReorderMode(false);
      toast.success(t('orderSaved'));
    } catch {
      toast.error(t('saveOrderError'));
    } finally {
      setIsReorderSaving(false);
    }
  };

  const handleCancelReorder = () => {
    setIsReorderMode(false);
    applyFilters(filtersRef.current.search, filtersRef.current.genusId);
  };

  const hasFilters = searchQuery !== '' || genusFilter !== '';
  const isBusy = isLoading || isFiltering;

  return (
    <div className="mx-auto space-y-8 pt-6 animate-in fade-in slide-in-from-bottom-2 duration-700">
      {/* Quick Actions */}
      {/* <div className="animate-in fade-in slide-in-from-top-2 duration-500">
        <h2 className="text-2xl font-bold mb-4">{t('quickActions')}</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <button
            onClick={() => router.push('/plants')}
            className="p-6 rounded-2xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-accent/50 transition-all duration-200 text-left group active:scale-95"
          >
            <div className="space-y-2">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <Leaf className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold">{t('addPlant')}</h3>
              <p className="text-sm text-muted-foreground">{t('startTracking')}</p>
            </div>
          </button>
        </div>
      </div> */}

      {/* Wishlist Section */}
      <div className="animate-in fade-in slide-in-from-bottom-2 duration-700">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="font-serif text-3xl font-normal tracking-tight">{t('wishlist')}</h2>
          {isReorderMode ? (
            <div className="flex items-center gap-2">
              <Button
                variant="soft"
                size="field"
                onClick={handleCancelReorder}
                disabled={isReorderSaving}
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:block">{t('cancelReorder')}</span>
              </Button>
              <Button
                variant="flat"
                size="field"
                onClick={handleSaveOrder}
                disabled={isReorderSaving}
              >
                <Check className="w-4 h-4" />
                <span className="hidden sm:block">{t('saveOrder')}</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {wishlist.length > 1 && !hasFilters && (
                <Button
                  variant="soft"
                  size="field"
                  onClick={() => setIsReorderMode(true)}
                >
                  <GripVertical className="w-4 h-4" />
                  <span className="hidden sm:block">{t('reorder')}</span>
                </Button>
              )}
              {/* The empty state has its own add button — don't show two */}
              {(isLoading || wishlist.length > 0 || hasFilters) && (
                <Button variant="flat" size="field" onClick={() => setIsAddModalOpen(true)}>
                  <Plus className="w-4 h-4" />
                  <span className='hidden sm:block'>{t('addWishlist')}</span>
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Filters */}
        {!isReorderMode && !isLoading && (genera.length > 0 || wishlist.length > 0 || hasFilters) && (
          <div className="flex flex-col gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  variant="soft"
                  placeholder={t('searchPlaceholder')}
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="pl-9"
                />
              </div>
              {genera.length > 0 && (
                <Button
                  variant={hasFilters ? 'flat-muted' : 'soft'}
                  size="field"
                  onClick={() => setShowFilters((v) => !v)}
                  className="relative w-10 shrink-0 px-0"
                  title={t('filters')}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  {hasFilters && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-primary border-2 border-background" />
                  )}
                </Button>
              )}
            </div>

            {showFilters && genera.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 animate-in fade-in slide-in-from-top-1 duration-200">
                {genera.length > 0 && (
                  <div className="w-full sm:flex-1">
                    <ComboBox
                      options={genusOptions}
                      value={genusFilter}
                      onValueChange={handleGenusChange}
                      placeholder={t('allGenus')}
                      searchPlaceholder={t('genusSearchPlaceholder')}
                      emptyText={t('emptyText')}
                      onSearchChange={setGenusSearch}
                      className={COMBOBOX_CLASS}
                    />
                  </div>
                )}
                {hasFilters && (
                  <>
                    <Button
                      variant="soft"
                      size="field"
                      onClick={clearFilters}
                      className="hidden w-10 shrink-0 items-center justify-center px-0 sm:flex"
                      title={t('clearFilters')}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="soft"
                      size="field"
                      onClick={clearFilters}
                      className="w-full gap-2 sm:hidden"
                    >
                      <X className="w-4 h-4" />
                      {t('clearFiltersButton')}
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" strokeWidth={1.75} />
            <span className="sr-only">{t('loading')}</span>
          </div>
        ) : wishlist.length === 0 && !hasFilters ? (
          <div className={softEmptyPanelClass}>
            <Heart className={softEmptyIconClass} strokeWidth={1.5} />
            <h3 className={softEmptyTitleClass}>{t('emptyWishlist')}</h3>
            <p className={softEmptyTextClass}>
              {t('emptyWishlistDescription')}
            </p>
            <Button variant="flat" size="field" className="mt-6" onClick={() => setIsAddModalOpen(true)}>
              <Plus className="h-4 w-4" />
              {t('addPlantButton')}
            </Button>
          </div>
        ) : wishlist.length === 0 && hasFilters ? (
          <div className={softEmptyPanelClass}>
            <Search className={softEmptyIconClass} strokeWidth={1.5} />
            <h3 className={softEmptyTitleClass}>{t('nothingFound')}</h3>
            <p className={softEmptyTextClass}>{t('tryChangingQuery')}</p>
            <Button variant="soft" size="field" onClick={clearFilters} className={softEmptyPanelButtonClass}>
              <X className="w-4 h-4" />
              {t('clearFilters')}
            </Button>
          </div>
        ) : isReorderMode ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={wishlist.map((item) => item._id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {wishlist.map((item) => (
                  <SortableWishlistCard
                    key={item._id}
                    wishlistItem={item}
                    onUpdate={handleSuccess}
                  />
                ))}
              </div>
            </SortableContext>
            <DragOverlay>
              {activeDragId ? (
                <div className={sortableOverlayClass}>
                  <WishlistCard
                    wishlistItem={wishlist.find((item) => item._id === activeDragId)!}
                    onUpdate={handleSuccess}
                  />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        ) : (
          <div className={`grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 transition-opacity duration-200 ${isBusy ? 'opacity-50' : 'opacity-100'}`}>
            {wishlist.map((item) => (
              <WishlistCard
                key={item._id}
                wishlistItem={item}
                onUpdate={handleSuccess}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add Wishlist Modal */}
      <AddWishlistModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
