'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, buttonVariants } from '@/components/ui/button';
import { ArrowLeft, Trash2, Pencil, Leaf, Copy, Check, Loader2, Plus } from 'lucide-react';
import { shelvesApi, Shelf, getShelfPhotoUrl } from '@/lib/api';
import { ShelfCover } from '@/components/shelves/ShelfCard';
import { cn } from '@/lib/utils';
import {
  softAlertCancelExtraClass,
  softAlertContentClass,
  softAlertFooterClass,
  softAlertTitleClass,
  softEmptyIconClass,
  softEmptyPanelButtonClass,
  softEmptyPanelClass,
  softEmptyTextClass,
  softEmptyTitleClass,
} from '@/components/ui/soft-styles';
import { toast } from 'sonner';
import { AddShelfModal, ManagePlantsModal } from '@/components/shelves';
import { PlantCard } from '@/components/plants/PlantCard';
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

export default function ShelfDetailPage() {
  const params = useParams();
  const router = useRouter();
  const t = useTranslations('ShelfDetailPage');
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isManagePlantsModalOpen, setIsManagePlantsModalOpen] = useState(false);
  const [isLinkCopied, setIsLinkCopied] = useState(false);
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState(false);

  useEffect(() => {
    if (params.id) {
      loadShelf(params.id as string);
    }
  }, [params.id]);

  const loadShelf = async (id: string) => {
    setIsLoading(true);
    try {
      const data = await shelvesApi.getOne(id);
      setShelf(data);
    } catch (error) {
      toast.error(t('toasts.loadError'));
      console.error('Failed to load shelf:', error);
      router.push('/shelves');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!shelf) return;

    setIsDeleting(true);
    try {
      await shelvesApi.delete(shelf._id);
      toast.success(t('toasts.deleteSuccess'));
      router.push('/shelves');
    } catch (error) {
      toast.error(t('toasts.deleteError'));
      console.error('Failed to delete shelf:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditSuccess = () => {
    if (params.id) {
      loadShelf(params.id as string);
    }
  };

  const handleCopyPublicLink = async () => {
    if (!shelf) return;
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const publicUrl = `${baseUrl}/profile/${shelf.userId}/shelves/${shelf._id}`;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setIsLinkCopied(true);
      toast.success(t('toasts.linkCopied'));
      setTimeout(() => setIsLinkCopied(false), 2000);
    } catch (error) {
      toast.error(t('toasts.linkCopyError'));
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

  if (!shelf) {
    return null;
  }

  const photoUrl = getShelfPhotoUrl(shelf.photo);
  const plants = shelf.plants || [];

  return (
    <div className="mx-auto max-w-6xl space-y-12 pb-4">
      {/* Top bar: equal 16px gap above (shell py-2 + pt-2) and below (space-y-12 offset by -mb-8) */}
      <div className="-mb-8 flex items-center justify-between gap-2 pt-2">
        <Button variant="soft" size="chip" onClick={() => router.push('/shelves')} className="gap-1.5">
          <ArrowLeft />
          {t('header.backButton')}
        </Button>

        <div className="flex gap-1.5">
          <Button variant="soft" size="chip" onClick={() => setIsEditModalOpen(true)} className="gap-1.5" title={t('buttons.edit')}>
            <Pencil />
            <span className="hidden sm:inline">{t('buttons.edit')}</span>
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="soft" size="chip" className="gap-1.5 hover:text-destructive" title={t('buttons.delete')}>
                <Trash2 />
                <span className="hidden sm:inline">{t('buttons.delete')}</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className={softAlertContentClass}>
              <AlertDialogHeader>
                <AlertDialogTitle className={softAlertTitleClass}>{t('deleteDialog.title')}</AlertDialogTitle>
                <AlertDialogDescription className="text-[15px] leading-relaxed">
                  {t('deleteDialog.description')}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className={softAlertFooterClass}>
                <AlertDialogCancel className={cn(buttonVariants({ variant: 'soft', size: 'field' }), softAlertCancelExtraClass)}>
                  {t('deleteDialog.cancel')}
                </AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className={buttonVariants({ variant: 'flat-destructive', size: 'field' })}>
                  {isDeleting ? t('deleteDialog.deleting') : t('deleteDialog.delete')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <AddShelfModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        onSuccess={handleEditSuccess}
        editShelf={{ _id: shelf._id, name: shelf.name, photo: shelf.photo, plants: shelf.plants }}
      />

      <ManagePlantsModal
        open={isManagePlantsModalOpen}
        onOpenChange={setIsManagePlantsModalOpen}
        onSuccess={handleEditSuccess}
        shelf={{ _id: shelf._id, name: shelf.name, plants: shelf.plants }}
      />

      {isPhotoGalleryOpen && photoUrl && (
        <PhotoGallery photos={[photoUrl]} initialIndex={0} onClose={() => setIsPhotoGalleryOpen(false)} />
      )}

      {/* Shelf: cover + name + plant count + "choose plants" */}
      <section className="flex items-center gap-5 sm:gap-6">
        {photoUrl ? (
          <button type="button" onClick={() => setIsPhotoGalleryOpen(true)} className="w-28 shrink-0 sm:w-36">
            <ShelfCover shelf={shelf} className="rounded-2xl" />
          </button>
        ) : (
          <div className="w-28 shrink-0 sm:w-36">
            <ShelfCover shelf={shelf} className="rounded-2xl" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1">
            <h1 className="min-w-0 break-words font-serif text-[26px] font-normal leading-tight tracking-tight sm:text-3xl">
              {shelf.name}
            </h1>
            <button
              type="button"
              onClick={handleCopyPublicLink}
              title={t('buttons.copyLink')}
              aria-label={t('buttons.copyLink')}
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]"
            >
              {isLinkCopied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" strokeWidth={1.75} />}
            </button>
          </div>
          <p className="mt-1 text-[15px] text-muted-foreground">
            {plants.length > 0 ? t('plantsCount', { count: plants.length }) : t('plants.empty')}
          </p>
          {plants.length > 0 && (
            <Button variant="soft" size="chip" onClick={() => setIsManagePlantsModalOpen(true)} className="mt-3 gap-1.5">
              <Leaf />
              {t('plants.manageButton')}
            </Button>
          )}
        </div>
      </section>

      {/* Plants on the shelf */}
      {plants.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
          {plants.map((plant, index) => (
            <PlantCard key={plant._id} plant={plant} index={index} />
          ))}
        </div>
      ) : (
        <div className={softEmptyPanelClass}>
          <Leaf className={softEmptyIconClass} strokeWidth={1.5} />
          <h3 className={softEmptyTitleClass}>{t('plants.emptyState.title')}</h3>
          <p className={softEmptyTextClass}>{t('plants.emptyState.description')}</p>
          <Button variant="soft" size="field" onClick={() => setIsManagePlantsModalOpen(true)} className={softEmptyPanelButtonClass}>
            <Plus className="h-4 w-4" />
            {t('plants.emptyState.button')}
          </Button>
        </div>
      )}
    </div>
  );
}
