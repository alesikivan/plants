'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ComboBox, comboboxSoftTriggerClass } from '@/components/ui/combobox';
import { Plus, Leaf, Search, X, SlidersHorizontal, Archive, GripVertical, Check, Bookmark, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  softEmptyIconClass,
  softEmptyPanelButtonClass,
  softEmptyPanelClass,
  softEmptyTextClass,
  softEmptyTitleClass,
} from '@/components/ui/soft-styles';
import { plantsApi, Plant, shelvesApi, Shelf, Genus } from '@/lib/api';
import { bookmarksApi } from '@/lib/api/bookmarks';
import { AddPlantModal } from '@/components/plants/AddPlantModal';
import { trackEvent } from '@/lib/analytics';
import { PlantCard } from '@/components/plants/PlantCard';
import { SortablePlantCard } from '@/components/plants/SortablePlantCard';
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

const COMBOBOX_CLASS = comboboxSoftTriggerClass;

// Segmented tabs (redesign): active segment on a white pill
const tabClass = 'flex h-9 items-center gap-2 rounded-lg px-3.5 text-[15px] transition-colors';
const tabActiveClass = 'bg-background font-medium text-foreground shadow-sm dark:bg-white/[0.12]';
const tabIdleClass = 'text-muted-foreground hover:text-foreground';

// Empty states share the soft-styles look
const emptyPanelClass = softEmptyPanelClass;
const emptyIconClass = softEmptyIconClass;
const emptyTitleClass = softEmptyTitleClass;
const emptyTextClass = softEmptyTextClass;

export function PlantsPageContent() {
  const t = useTranslations('PlantsPage');
  const locale = useLocale();
  const searchParams = useSearchParams();
  type TabMode = 'active' | 'archive' | 'saved';
  const initialTab: TabMode = searchParams.get('tab') === 'archive' ? 'archive' : searchParams.get('tab') === 'saved' ? 'saved' : 'active';

  const [plants, setPlants] = useState<Plant[]>([]);
  const [genera, setGenera] = useState<Genus[]>([]);
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [isLoading, setIsLoading] = useState(initialTab !== 'saved');
  const [isFiltering, setIsFiltering] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tabMode, setTabMode] = useState<TabMode>(initialTab);
  const showArchived = tabMode === 'archive';
  const [savedPlants, setSavedPlants] = useState<Plant[]>([]);
  const [isSavedLoading, setIsSavedLoading] = useState(false);
  const [isSavedFiltering, setIsSavedFiltering] = useState(false);
  const [savedGenera, setSavedGenera] = useState<Genus[]>([]);
  const [savedSearchQuery, setSavedSearchQuery] = useState('');
  const [savedGenusFilter, setSavedGenusFilter] = useState('');
  const [savedGenusSearch, setSavedGenusSearch] = useState('');
  const savedFiltersRef = useRef({ search: '', genusId: '' });
  const savedSearchDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [genusFilter, setGenusFilter] = useState('');
  const [genusSearch, setGenusSearch] = useState('');
  const [shelfFilter, setShelfFilter] = useState('');
  const [shelfSearch, setShelfSearch] = useState('');

  const [isReorderMode, setIsReorderMode] = useState(false);
  const [isReorderSaving, setIsReorderSaving] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  );

  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const filtersRef = useRef({ search: '', genusId: '', shelfId: '' });

  useEffect(() => {
    if (tabMode === 'saved') {
      loadSavedPlants();
    } else {
      initialLoad(tabMode === 'archive');
    }
  }, []);

  const loadSavedPlants = async (filters?: { search?: string; genusId?: string }) => {
    const hasFilters = filters && (filters.search || filters.genusId);
    if (hasFilters) {
      setIsSavedFiltering(true);
    } else {
      setIsSavedLoading(true);
    }
    try {
      const data = await bookmarksApi.getPlants(filters);
      setSavedPlants(data);
      if (!hasFilters) {
        const genusMap = new Map<string, Genus>();
        data.forEach((p) => {
          if (typeof p.genusId === 'object' && p.genusId) {
            genusMap.set(p.genusId._id, p.genusId as Genus);
          }
        });
        setSavedGenera(Array.from(genusMap.values()).sort((a, b) => a.nameRu.localeCompare(b.nameRu)));
      }
    } catch {
      toast.error(t('toasts.loadError'));
    } finally {
      setIsSavedLoading(false);
      setIsSavedFiltering(false);
    }
  };

  const initialLoad = async (archived = false) => {
    setIsLoading(true);
    try {
      const [plantsData, shelvesData] = await Promise.all([
        plantsApi.getAll({ showArchived: archived }),
        shelvesApi.getAll(),
      ]);
      setPlants(plantsData);
      setShelves(shelvesData);

      const genusMap = new Map<string, Genus>();
      plantsData.forEach((p) => {
        if (typeof p.genusId === 'object' && p.genusId) {
          genusMap.set(p.genusId._id, p.genusId as Genus);
        }
      });
      setGenera(
        Array.from(genusMap.values()).sort((a, b) => a.nameRu.localeCompare(b.nameRu))
      );
    } catch (error) {
      toast.error(t('toasts.loadError'));
      console.error('Failed to load plants:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Client-side filtering of dropdown options by search text
  const genusOptions = useMemo(() => {
    const q = genusSearch.toLowerCase();
    const getDisplayName = (nameRu: string, nameEn: string) => {
      return locale === 'ru' ? `${nameRu} / ${nameEn}` : nameEn;
    };
    return genera
      .filter(
        (g) =>
          !q ||
          g.nameRu.toLowerCase().includes(q) ||
          g.nameEn.toLowerCase().includes(q)
      )
      .map((g) => ({ value: g._id, label: getDisplayName(g.nameRu, g.nameEn) }));
  }, [genera, genusSearch, locale]);

  const savedGenusOptions = useMemo(() => {
    const q = savedGenusSearch.toLowerCase();
    const getDisplayName = (nameRu: string, nameEn: string) => {
      return locale === 'ru' ? `${nameRu} / ${nameEn}` : nameEn;
    };
    return savedGenera
      .filter((g) => !q || g.nameRu.toLowerCase().includes(q) || g.nameEn.toLowerCase().includes(q))
      .map((g) => ({ value: g._id, label: getDisplayName(g.nameRu, g.nameEn) }));
  }, [savedGenera, savedGenusSearch, locale]);

  const shelfOptions = useMemo(() => {
    const q = shelfSearch.toLowerCase();
    return shelves
      .filter((s) => !q || s.name.toLowerCase().includes(q))
      .map((s) => ({ value: s._id, label: s.name }));
  }, [shelves, shelfSearch]);

  const applyFilters = async (
    search: string,
    genusId: string,
    shelfId: string,
    archived = showArchived,
  ) => {
    setIsFiltering(true);
    try {
      const data = await plantsApi.getAll({
        search: search || undefined,
        genusId: genusId || undefined,
        shelfId: shelfId || undefined,
        showArchived: archived,
      });
      setPlants(data);
    } catch (error) {
      toast.error(t('toasts.loadError'));
      console.error('Failed to filter plants:', error);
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
      const { search, genusId, shelfId } = filtersRef.current;
      if (search) trackEvent('plants_searched', { query_length: search.length });
      applyFilters(search, genusId, shelfId);
    }, 400);
  };

  const handleGenusChange = (value: string) => {
    setGenusFilter(value);
    setGenusSearch('');
    filtersRef.current.genusId = value;
    if (value) trackEvent('plants_filtered_genus');
    applyFilters(filtersRef.current.search, value, filtersRef.current.shelfId);
  };

  const handleShelfChange = (value: string) => {
    setShelfFilter(value);
    setShelfSearch('');
    filtersRef.current.shelfId = value;
    if (value) trackEvent('plants_filtered_shelf');
    applyFilters(
      filtersRef.current.search,
      filtersRef.current.genusId,
      value,
    );
  };

  const handleSavedSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSavedSearchQuery(value);
    savedFiltersRef.current.search = value;
    if (savedSearchDebounceRef.current) clearTimeout(savedSearchDebounceRef.current);
    savedSearchDebounceRef.current = setTimeout(() => {
      const { search, genusId } = savedFiltersRef.current;
      loadSavedPlants(search || genusId ? { search: search || undefined, genusId: genusId || undefined } : undefined);
    }, 400);
  };

  const handleSavedGenusChange = (value: string) => {
    setSavedGenusFilter(value);
    setSavedGenusSearch('');
    savedFiltersRef.current.genusId = value;
    const { search } = savedFiltersRef.current;
    loadSavedPlants(search || value ? { search: search || undefined, genusId: value || undefined } : undefined);
  };

  const clearSavedFilters = () => {
    setSavedSearchQuery('');
    setSavedGenusFilter('');
    setSavedGenusSearch('');
    savedFiltersRef.current = { search: '', genusId: '' };
    if (savedSearchDebounceRef.current) clearTimeout(savedSearchDebounceRef.current);
    loadSavedPlants();
  };

  const handleTabChange = (tab: TabMode) => {
    trackEvent('plants_tab_switched', { tab });
    setTabMode(tab);
    setSearchQuery('');
    setGenusFilter('');
    setGenusSearch('');
    setShelfFilter('');
    setShelfSearch('');
    filtersRef.current = { search: '', genusId: '', shelfId: '' };
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    if (tab === 'saved') {
      setSavedSearchQuery('');
      setSavedGenusFilter('');
      setSavedGenusSearch('');
      savedFiltersRef.current = { search: '', genusId: '' };
      if (savedSearchDebounceRef.current) clearTimeout(savedSearchDebounceRef.current);
      loadSavedPlants();
    } else {
      applyFilters('', '', '', tab === 'archive');
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setGenusFilter('');
    setGenusSearch('');
    setShelfFilter('');
    setShelfSearch('');
    filtersRef.current = { search: '', genusId: '', shelfId: '' };
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    applyFilters('', '', '');
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = plants.findIndex((p) => p._id === active.id);
    const newIndex = plants.findIndex((p) => p._id === over.id);
    setPlants(arrayMove(plants, oldIndex, newIndex));
  };

  const handleSaveOrder = async () => {
    setIsReorderSaving(true);
    try {
      await plantsApi.reorder(plants.map((p) => p._id));
      setIsReorderMode(false);
      trackEvent('plants_reorder_saved', { count: plants.length });
      toast.success(t('toasts.orderSaved'));
    } catch {
      toast.error(t('toasts.saveError'));
    } finally {
      setIsReorderSaving(false);
    }
  };

  const handleCancelReorder = () => {
    setIsReorderMode(false);
    applyFilters(
      filtersRef.current.search,
      filtersRef.current.genusId,
      filtersRef.current.shelfId,
    );
  };

  const handleSuccess = () => {
    clearFilters();
    initialLoad();
  };

  const [showFilters, setShowFilters] = useState(false);

  const hasFilters =
    searchQuery !== '' || genusFilter !== '' || shelfFilter !== '';
  const hasSavedFilters = savedSearchQuery !== '' || savedGenusFilter !== '';
  const isBusy = isLoading || isFiltering;
  const isSavedBusy = isSavedLoading || isSavedFiltering;
  const canShowAdvancedFilters = tabMode === 'active' && (genera.length > 1 || shelves.length > 0);
  const canShowSavedAdvancedFilters = savedGenera.length > 1;

  return (
    <div className="space-y-5 pt-6 animate-in fade-in slide-in-from-bottom-2 duration-700">
      {/* Header */}
      {/* Title and actions share one row on every screen size */}
      <div className="flex items-start justify-between gap-3 sm:items-end">
        <div className="min-w-0">
          <h1 className="font-serif text-3xl font-normal tracking-tight">{t('header.title')}</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">{t('header.description')}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          {isReorderMode ? (
            <>
              <Button
                onClick={handleCancelReorder}
                variant="soft"
                size="field"
                className="w-10 gap-2 px-0 sm:w-auto sm:px-4"
                disabled={isReorderSaving}
                title={t('buttons.cancel')}
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline">{t('buttons.cancel')}</span>
              </Button>
              <Button
                onClick={handleSaveOrder}
                variant="flat"
                size="field"
                className="w-10 gap-2 px-0 sm:w-auto sm:px-4"
                disabled={isReorderSaving}
                title={t('buttons.save')}
              >
                <Check className="w-4 h-4" />
                <span className="hidden sm:inline">{isReorderSaving ? t('buttons.saving') : t('buttons.save')}</span>
              </Button>
            </>
          ) : (
            <>
              {tabMode === 'active' && !hasFilters && plants.length > 1 && (
                <Button
                  variant="soft"
                  size="field"
                  onClick={() => { setIsReorderMode(true); trackEvent('plants_reorder_started'); }}
                  className="w-10 shrink-0 px-0 sm:w-auto sm:gap-2 sm:px-4"
                  title={t('buttons.reorder')}
                >
                  <GripVertical className="w-4 h-4" />
                  <span className="hidden sm:inline">{t('buttons.reorder')}</span>
                </Button>
              )}
              <Button
                variant="flat"
                size="field"
                onClick={() => { setIsModalOpen(true); trackEvent('plant_add_modal_opened', { source: 'list' }); }}
                className="gap-1.5 px-3.5 sm:gap-2 sm:px-4"
              >
                <Plus className="w-4 h-4" />
                {/* Short label on phones so it fits next to the title */}
                <span className="sm:hidden">{t('buttons.addPlantShort')}</span>
                <span className="hidden sm:inline">{t('buttons.addPlant')}</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Tabs + search/filters: one row on desktop (expanded filters sit inline between search
          and the toggle), stacked rows on phones; all controls 40px tall */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-start">
        {/* Tabs: active / archived / saved */}
        {!isLoading && (
          <div className="flex h-10 w-fit shrink-0 gap-0.5 rounded-[10px] bg-muted p-0.5 dark:bg-white/[0.06]">
            <button
              onClick={() => tabMode !== 'active' && handleTabChange('active')}
              className={cn(tabClass, tabMode === 'active' ? tabActiveClass : tabIdleClass)}
            >
              <Leaf className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span className={`overflow-hidden transition-all duration-300 ease-in-out whitespace-nowrap sm:max-w-none sm:opacity-100 ${tabMode === 'active' ? 'max-w-24 opacity-100' : 'max-w-0 opacity-0'}`}>{t('tabs.active')}</span>
            </button>
            <button
              onClick={() => tabMode !== 'archive' && handleTabChange('archive')}
              className={cn(tabClass, tabMode === 'archive' ? tabActiveClass : tabIdleClass)}
            >
              <Archive className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span className={`overflow-hidden transition-all duration-300 ease-in-out whitespace-nowrap sm:max-w-none sm:opacity-100 ${tabMode === 'archive' ? 'max-w-24 opacity-100' : 'max-w-0 opacity-0'}`}>{t('tabs.archive')}</span>
            </button>
            <button
              onClick={() => tabMode !== 'saved' && handleTabChange('saved')}
              className={cn(tabClass, tabMode === 'saved' ? tabActiveClass : tabIdleClass)}
            >
              <Bookmark className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span className={`overflow-hidden transition-all duration-300 ease-in-out whitespace-nowrap sm:max-w-none sm:opacity-100 ${tabMode === 'saved' ? 'max-w-24 opacity-100' : 'max-w-0 opacity-0'}`}>{t('tabs.saved')}</span>
            </button>
          </div>
        )}

        {/* Filters for saved tab */}
        {!isLoading && tabMode === 'saved' && (
          <div className="flex min-w-0 flex-col gap-2 lg:flex-1 lg:flex-row lg:items-center">
            <div className="flex items-center gap-2 lg:contents">
              <div className="relative flex-1 lg:order-1 lg:min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder={t('search.placeholder')}
                  value={savedSearchQuery}
                  onChange={handleSavedSearchChange}
                  variant="soft"
                  className="pl-9"
                />
              </div>
              {canShowSavedAdvancedFilters ? (
                <Button
                  variant={hasSavedFilters ? 'flat-muted' : 'soft'}
                  size="field"
                  onClick={() => setShowFilters((v) => !v)}
                  className="relative w-10 shrink-0 px-0 lg:order-3"
                  title={t('filters.title')}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  {hasSavedFilters && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-primary border-2 border-background" />
                  )}
                </Button>
              ) : (
                savedSearchQuery && (
                  <Button
                    variant="soft"
                    size="field"
                    onClick={clearSavedFilters}
                    className="w-10 shrink-0 px-0 lg:order-3"
                    title={t('buttons.clearSearchMobile')}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )
              )}
            </div>

            {showFilters && canShowSavedAdvancedFilters && (
              <div className="flex flex-col gap-2 animate-in fade-in slide-in-from-top-1 duration-200 sm:flex-row sm:items-center lg:order-2 lg:flex-none">
                <div className="w-full sm:flex-1 lg:w-60 lg:flex-none xl:w-64">
                  <ComboBox
                    options={savedGenusOptions}
                    value={savedGenusFilter}
                    onValueChange={handleSavedGenusChange}
                    placeholder={t('search.allGenus')}
                    searchPlaceholder={t('search.genusPlaceholder')}
                    emptyText={t('search.emptyText')}
                    onSearchChange={setSavedGenusSearch}
                    className={COMBOBOX_CLASS}
                  />
                </div>

                {hasSavedFilters && (
                  <>
                    <Button
                      variant="soft"
                      size="field"
                      onClick={clearSavedFilters}
                      className="hidden w-10 shrink-0 items-center justify-center px-0 sm:flex"
                      title={t('buttons.clearFilters')}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="soft"
                      size="field"
                      onClick={clearSavedFilters}
                      className="w-full gap-2 sm:hidden"
                    >
                      <X className="w-4 h-4" />
                      {t('buttons.clearSearch')}
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Filters */}
        {!isLoading && tabMode !== 'saved' && (
          <div className="flex min-w-0 flex-col gap-2 lg:flex-1 lg:flex-row lg:items-center">
            {/* Row 1: search + filter toggle */}
            <div className="flex items-center gap-2 lg:contents">
              <div className="relative flex-1 lg:order-1 lg:min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder={t('search.placeholder')}
                  value={searchQuery}
                  onChange={handleSearchChange}
                  variant="soft"
                  className="pl-9"
                />
              </div>
              {canShowAdvancedFilters ? (
                <Button
                  variant={hasFilters ? 'flat-muted' : 'soft'}
                  size="field"
                  onClick={() => setShowFilters((v) => !v)}
                  className="relative w-10 shrink-0 px-0 lg:order-3"
                  title={t('filters.title')}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  {hasFilters && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-primary border-2 border-background" />
                  )}
                </Button>
              ) : (
                searchQuery && (
                  <Button
                    variant="soft"
                    size="field"
                    onClick={clearFilters}
                    className="w-10 shrink-0 px-0 lg:order-3"
                    title={t('buttons.clearSearchMobile')}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )
              )}
            </div>

            {/* Row 2: filter comboboxes (collapsible) */}
            {showFilters && canShowAdvancedFilters && (
              <div className="flex flex-col gap-2 animate-in fade-in slide-in-from-top-1 duration-200 sm:flex-row sm:items-center lg:order-2 lg:flex-none">
                {genera.length > 1 && (
                  <div className="w-full sm:flex-1 lg:w-60 lg:flex-none xl:w-64">
                    <ComboBox
                      options={genusOptions}
                      value={genusFilter}
                      onValueChange={handleGenusChange}
                      placeholder={t('search.allGenus')}
                      searchPlaceholder={t('search.genusPlaceholder')}
                      emptyText={t('search.emptyText')}
                      onSearchChange={setGenusSearch}
                      className={COMBOBOX_CLASS}
                    />
                  </div>
                )}

                {!showArchived && shelves.length > 0 && (
                  <div className="w-full sm:flex-1 lg:w-60 lg:flex-none xl:w-64">
                    <ComboBox
                      options={shelfOptions}
                      value={shelfFilter}
                      onValueChange={handleShelfChange}
                      placeholder={t('search.allShelves')}
                      searchPlaceholder={t('search.shelfPlaceholder')}
                      emptyText={t('search.emptyText')}
                      onSearchChange={setShelfSearch}
                      className={COMBOBOX_CLASS}
                    />
                  </div>
                )}

                {hasFilters && (
                  <>
                    {/* Desktop: icon only */}
                    <Button
                      variant="soft"
                      size="field"
                      onClick={clearFilters}
                      className="hidden w-10 shrink-0 items-center justify-center px-0 sm:flex"
                      title={t('buttons.clearFilters')}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                    {/* Mobile: full width with text */}
                    <Button
                      variant="soft"
                      size="field"
                      onClick={clearFilters}
                      className="w-full gap-2 sm:hidden"
                    >
                      <X className="w-4 h-4" />
                      {t('buttons.clearSearch')}
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Saved plants */}
      {tabMode === 'saved' && (
        isSavedLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" strokeWidth={1.75} />
            <span className="sr-only">{t('messages.loading')}</span>
          </div>
        ) : savedPlants.length === 0 && !hasSavedFilters ? (
          <div className={emptyPanelClass}>
            <Bookmark className={emptyIconClass} strokeWidth={1.5} />
            <h3 className={emptyTitleClass}>{t('empty.noSaved.title')}</h3>
            <p className={emptyTextClass}>{t('empty.noSaved.description')}</p>
          </div>
        ) : savedPlants.length === 0 && hasSavedFilters ? (
          <div className={emptyPanelClass}>
            <Search className={emptyIconClass} strokeWidth={1.5} />
            <h3 className={emptyTitleClass}>{t('empty.noResults.title')}</h3>
            <p className={emptyTextClass}>{t('empty.noResults.description')}</p>
            <Button variant="soft" size="field" onClick={clearSavedFilters} className={softEmptyPanelButtonClass}>
              <X className="w-4 h-4" />
              {t('empty.noResults.button')}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {hasSavedFilters && !isSavedBusy && (
              <p className="text-sm text-muted-foreground">{t('messages.found', { count: savedPlants.length })}</p>
            )}
            <div className={`grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 transition-opacity duration-200 ${isSavedFiltering ? 'opacity-50' : 'opacity-100'}`}>
              {savedPlants.map((plant) => (
                <PlantCard
                  key={plant._id}
                  plant={plant}
                  href={`/profile/${plant.userId}/plants/${plant._id}`}
                />
              ))}
            </div>
          </div>
        )
      )}

      {/* Content */}
      {tabMode !== 'saved' && (isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" strokeWidth={1.75} />
          <span className="sr-only">{t('messages.loading')}</span>
        </div>
      ) : plants.length === 0 && !hasFilters ? (
        <div className={emptyPanelClass}>
          {showArchived ? (
            <>
              <Archive className={emptyIconClass} strokeWidth={1.5} />
              <h3 className={emptyTitleClass}>{t('empty.emptyArchive.title')}</h3>
              <p className={emptyTextClass}>{t('empty.emptyArchive.description')}</p>
            </>
          ) : (
            <>
              <Leaf className={emptyIconClass} strokeWidth={1.5} />
              <h3 className={emptyTitleClass}>{t('empty.noPlants.title')}</h3>
              <p className={emptyTextClass}>{t('empty.noPlants.description')}</p>
              <Button variant="flat" size="field" onClick={() => setIsModalOpen(true)} className="mt-6 gap-2">
                <Plus className="w-4 h-4" />
                {t('empty.noPlants.button')}
              </Button>
            </>
          )}
        </div>
      ) : plants.length === 0 && hasFilters ? (
        <div className={emptyPanelClass}>
          <Search className={emptyIconClass} strokeWidth={1.5} />
          <h3 className={emptyTitleClass}>{t('empty.noResults.title')}</h3>
          <p className={emptyTextClass}>{t('empty.noResults.description')}</p>
          <Button variant="soft" size="field" onClick={clearFilters} className={softEmptyPanelButtonClass}>
            <X className="w-4 h-4" />
            {t('empty.noResults.button')}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {hasFilters && !isBusy && (
            <p className="text-sm text-muted-foreground">{t('messages.found', { count: plants.length })}</p>
          )}
          {isReorderMode && (
            <p className="text-sm text-muted-foreground animate-in fade-in duration-200">
              {t('messages.dragging')}
            </p>
          )}
          {isReorderMode ? (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <SortableContext items={plants.map((p) => p._id)} strategy={rectSortingStrategy}>
                <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
                  {plants.map((plant) => (
                    <SortablePlantCard key={plant._id} plant={plant} />
                  ))}
                </div>
              </SortableContext>
              <DragOverlay>
                {activeDragId ? (
                  <div className={sortableOverlayClass}>
                    <PlantCard plant={plants.find((p) => p._id === activeDragId)!} />
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          ) : (
            <div
              className={`grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 transition-opacity duration-200 ${isBusy ? 'opacity-50' : 'opacity-100'}`}
            >
              {plants.map((plant, index) => (
                <PlantCard
                  key={plant._id}
                  plant={plant}
                  index={index}
                  href={showArchived ? `/plants/${plant._id}?from=archive` : undefined}
                />
              ))}
            </div>
          )}
        </div>
      ))}

      <AddPlantModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
