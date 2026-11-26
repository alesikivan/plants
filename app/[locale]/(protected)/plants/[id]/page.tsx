'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations, useFormatter } from 'next-intl';
import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
import { ArrowLeft, Leaf, Trash2, Pencil, Layers, Archive, ArchiveRestore, Copy, Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  softAlertCancelExtraClass,
  softAlertContentClass,
  softAlertFooterClass,
  softAlertTitleClass,
  softGroupClass,
} from '@/components/ui/soft-styles';
import { plantsApi, Plant, Genus, Variety, Shelf, getPlantPhotoUrl } from '@/lib/api';
import { useAuthStore } from '@/lib/store/authStore';
import { getDisplayName } from '@/lib/utils/language';
import { toast } from 'sonner';
import { EditPlantModal } from '@/components/plants/EditPlantModal';
import { trackEvent } from '@/lib/analytics';
import { PlantHistoryTimeline } from '@/components/plants/PlantHistoryTimeline';
import { PhotoGallery } from '@/components/plants/PhotoGallery';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

export default function PlantDetailPage() {
  const t = useTranslations('PlantDetailPage');
  const format = useFormatter();
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const backUrl = searchParams.get('from') === 'archive' ? '/plants?tab=archive' : '/plants';
  const user = useAuthStore((state) => state.user);
  const language = user?.preferredLanguage || 'ru';
  const [plant, setPlant] = useState<Plant | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);
  const [isLinkCopied, setIsLinkCopied] = useState(false);

  useEffect(() => {
    if (params.id) {
      loadPlant(params.id as string);
    }
  }, [params.id]);

  const loadPlant = async (id: string) => {
    setIsLoading(true);
    try {
      const data = await plantsApi.getOne(id);
      setPlant(data);
    } catch (error) {
      toast.error(t('loadError'));
      console.error('Failed to load plant:', error);
      router.push(backUrl);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!plant) return;

    setIsDeleting(true);
    try {
      await plantsApi.delete(plant._id);
      trackEvent('plant_deleted', { source: 'detail' });
      toast.success(t('deleteSuccess'));
      router.push(backUrl);
    } catch (error) {
      toast.error(t('deleteError'));
      console.error('Failed to delete plant:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleArchive = async () => {
    if (!plant) return;
    setIsArchiving(true);
    try {
      const updated = await plantsApi.archive(plant._id);
      setPlant(updated);
      trackEvent('plant_archived');
      toast.success(t('archiveSuccess'));
    } catch (error) {
      toast.error(t('archiveError'));
    } finally {
      setIsArchiving(false);
    }
  };

  const handleUnarchive = async () => {
    if (!plant) return;
    setIsArchiving(true);
    try {
      const updated = await plantsApi.unarchive(plant._id);
      setPlant(updated);
      trackEvent('plant_unarchived');
      toast.success(t('unarchiveSuccess'));
    } catch (error) {
      toast.error(t('unarchiveError'));
    } finally {
      setIsArchiving(false);
    }
  };

  const handleEditSuccess = () => {
    if (params.id) {
      loadPlant(params.id as string);
    }
  };

  const handleCopyPublicLink = async () => {
    if (!plant) return;
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const publicUrl = `${baseUrl}/profile/${plant.userId}/plants/${plant._id}`;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setIsLinkCopied(true);
      trackEvent('plant_link_copied');
      toast.success(t('linkCopied'));
      setTimeout(() => setIsLinkCopied(false), 2000);
    } catch (error) {
      toast.error(t('linkCopyError'));
      console.error('Failed to copy link:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!plant) {
    return null;
  }

  const genus = typeof plant.genusId === 'object' ? plant.genusId as Genus : null;
  const variety = typeof plant.varietyId === 'object' ? plant.varietyId as Variety : null;
  const genusName = getDisplayName(genus, language);
  const varietyName = getDisplayName(variety, language);
  const plantName = [genusName, varietyName].filter(Boolean).join(' - ');
  const photoUrl = getPlantPhotoUrl(plant.photo);
  const shelves = (plant.shelves || []) as Shelf[];
  const hasDetails = !!plant.purchaseDate || shelves.length > 0;

  const iconButtonClass =
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]';

  return (
    <div className="mx-auto max-w-4xl space-y-12 pb-4">
      {/* Top bar: equal 16px gap above (shell py-2 + pt-2) and below (space-y-12 offset by -mb-8) */}
      <div className="-mb-8 flex items-center justify-between gap-2 pt-2">
        <Button variant="soft" size="chip" onClick={() => router.push(backUrl)} className="gap-1.5">
          <ArrowLeft />
          {t('buttons.back')}
        </Button>

        <div className="flex gap-1.5">
          {!plant.isArchived && (
            <Button variant="soft" size="chip" onClick={() => setIsEditModalOpen(true)} className="gap-1.5" title={t('buttons.edit')}>
              <Pencil />
              <span className="hidden sm:inline">{t('buttons.edit')}</span>
            </Button>
          )}

          {plant.isArchived ? (
            <Button variant="soft" size="chip" onClick={handleUnarchive} disabled={isArchiving} className="gap-1.5" title={t('buttons.restore')}>
              {isArchiving ? <Loader2 className="animate-spin" /> : <ArchiveRestore />}
              <span className="hidden sm:inline">{t('buttons.restore')}</span>
            </Button>
          ) : (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="soft" size="chip" disabled={isArchiving} className="gap-1.5" title={t('buttons.archive')}>
                  {isArchiving ? <Loader2 className="animate-spin" /> : <Archive />}
                  <span className="hidden sm:inline">{t('buttons.archive')}</span>
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className={softAlertContentClass}>
                <AlertDialogHeader>
                  <AlertDialogTitle className={softAlertTitleClass}>{t('dialogs.archiveTitle')}</AlertDialogTitle>
                  <AlertDialogDescription className="text-[15px] leading-relaxed">
                    {t('dialogs.archiveDescription')}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className={softAlertFooterClass}>
                  <AlertDialogCancel className={cn(buttonVariants({ variant: 'soft', size: 'field' }), softAlertCancelExtraClass)}>
                    {t('dialogs.cancel')}
                  </AlertDialogCancel>
                  <AlertDialogAction onClick={handleArchive} disabled={isArchiving} className={buttonVariants({ variant: 'flat', size: 'field' })}>
                    {t('buttons.archive')}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="soft" size="chip" className="gap-1.5 hover:text-destructive" title={t('buttons.delete')}>
                <Trash2 />
                <span className="hidden sm:inline">{t('buttons.delete')}</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className={softAlertContentClass}>
              <AlertDialogHeader>
                <AlertDialogTitle className={softAlertTitleClass}>{t('dialogs.deleteTitle')}</AlertDialogTitle>
                <AlertDialogDescription className="text-[15px] leading-relaxed">
                  {t('dialogs.deleteDescription')}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className={softAlertFooterClass}>
                <AlertDialogCancel className={cn(buttonVariants({ variant: 'soft', size: 'field' }), softAlertCancelExtraClass)}>
                  {t('dialogs.cancel')}
                </AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className={buttonVariants({ variant: 'flat-destructive', size: 'field' })}>
                  {isDeleting ? t('buttons.deleting') : t('buttons.delete')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <EditPlantModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        onSuccess={handleEditSuccess}
        plant={plant}
      />

      {/* Plant: photo + name + details */}
      <section className="flex flex-col gap-6 sm:flex-row sm:gap-8">
        <div className="w-full shrink-0 sm:w-60 md:w-72">
          <div className="aspect-square overflow-hidden rounded-2xl bg-muted dark:bg-white/[0.06]">
            {photoUrl ? (
              <button type="button" onClick={() => setIsPhotoGalleryOpen(true)} className="h-full w-full">
                <img
                  src={photoUrl}
                  alt={plantName}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
                />
              </button>
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Leaf className="h-16 w-16 text-muted-foreground/30" strokeWidth={1.25} />
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-6">
          <div>
            {plant.isArchived && (
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[13px] text-muted-foreground dark:bg-white/[0.06]">
                <Archive className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t('info.archivedBadge')}
              </span>
            )}
            <div className="flex items-start gap-1">
              <h1 className="min-w-0 break-words font-serif text-[26px] font-normal leading-tight tracking-tight sm:text-3xl">
                {genusName || t('info.noName')}
              </h1>
              <button
                type="button"
                onClick={handleCopyPublicLink}
                title={t('buttons.copyLink')}
                aria-label={t('buttons.copyLink')}
                className={cn(iconButtonClass, 'mt-0.5')}
              >
                {isLinkCopied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" strokeWidth={1.75} />}
              </button>
            </div>
            {varietyName && <p className="mt-1 text-[17px] text-muted-foreground">{varietyName}</p>}
          </div>

          {hasDetails && (
            <dl className={softGroupClass}>
              {plant.purchaseDate && (
                <div className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <dt className="text-[15px] text-muted-foreground">{t('info.purchaseDate')}</dt>
                  <dd className="text-right text-[15px]">
                    {format.dateTime(new Date(plant.purchaseDate), { year: 'numeric', month: 'long', day: 'numeric' })}
                  </dd>
                </div>
              )}
              {shelves.length > 0 && (
                <div className="flex flex-col gap-2.5 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <dt className="shrink-0 text-[15px] text-muted-foreground sm:pt-1">{t('info.shelves')}</dt>
                  <dd className="flex flex-wrap gap-1.5 sm:justify-end">
                    {shelves.map((shelf) => (
                      <Link
                        key={shelf._id}
                        href={`/shelves/${shelf._id}`}
                        className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-lg bg-background px-2.5 text-[13px] transition-colors hover:bg-background/70 dark:bg-white/[0.08] dark:hover:bg-white/[0.12]"
                      >
                        <Layers className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                        <span className="truncate">{shelf.name}</span>
                      </Link>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          )}

          {plant.description && (
            <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{plant.description}</p>
          )}
        </div>
      </section>

      <PlantHistoryTimeline plantId={plant._id} />

      {isPhotoGalleryOpen && photoUrl && (
        <PhotoGallery
          photos={[photoUrl]}
          initialIndex={0}
          onClose={() => setIsPhotoGalleryOpen(false)}
        />
      )}
    </div>
  );
}
