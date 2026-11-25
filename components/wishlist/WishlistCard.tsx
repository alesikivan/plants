'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { buttonVariants } from '@/components/ui/button';
import {
  softAlertCancelExtraClass,
  softAlertContentClass,
  softAlertFooterClass,
  softAlertTitleClass,
  softDialogContentClass,
  softDialogHeaderClass,
  softDialogTitleClass,
} from '@/components/ui/soft-styles';
import { cn } from '@/lib/utils';
import { menuItemClass, menuItemDestructiveClass, menuPaddingClass, menuSeparatorClass } from '@/components/ui/menu-styles';
import { Wishlist, getWishlistPhotoUrl, wishlistApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store/authStore';
import { getDisplayName } from '@/lib/utils/language';
import { Leaf, MoreHorizontal, Pencil, Trash2, Info } from 'lucide-react';
import { EditWishlistModal } from './EditWishlistModal';
import { PhotoGallery } from '@/components/plants/PhotoGallery';
import { toast } from 'sonner';
import { trackEvent } from '@/lib/analytics';

interface WishlistCardProps {
  wishlistItem: Wishlist;
  onUpdate: () => void;
}


export function WishlistCard({ wishlistItem, onUpdate }: WishlistCardProps) {
  const t = useTranslations('WishlistCard');
  const user = useAuthStore((state) => state.user);
  const language = user?.preferredLanguage || 'ru';

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isPhotoDialogOpen, setIsPhotoDialogOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const genus = typeof wishlistItem.genusId === 'object' ? wishlistItem.genusId : null;
  const variety = typeof wishlistItem.varietyId === 'object' ? wishlistItem.varietyId : null;

  const genusName = getDisplayName(genus, language);
  const varietyName = getDisplayName(variety, language);

  const photoUrl = getWishlistPhotoUrl(wishlistItem.photo);

  const note = wishlistItem.note;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await wishlistApi.delete(wishlistItem._id);
      trackEvent('wishlist_item_deleted');
      toast.success(t('success'));
      onUpdate();
    } catch (error) {
      toast.error(t('error'));
      console.error('Failed to delete wishlist item:', error);
    } finally {
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
    }
  };

  // Note shown only when there's no variety
  const noteDisplay = !varietyName && note ? (
    <p className="truncate text-[13px] text-muted-foreground">{note}</p>
  ) : null;

  return (
    <>
      <div className="group">
        {/* Photo */}
        <div
          className={cn(
            'relative mb-2.5 aspect-square overflow-hidden rounded-xl bg-muted dark:bg-white/[0.06]',
            photoUrl && 'cursor-pointer',
          )}
          onClick={() => photoUrl && setIsPhotoDialogOpen(true)}
        >
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={genusName || t('noName')}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Leaf className="h-10 w-10 text-muted-foreground/30" strokeWidth={1.25} />
            </div>
          )}

          {/* ⋯ menu: always visible on touch screens (no hover there), on hover on desktop */}
          <div
            className={cn(
              'absolute right-2 top-2 transition-opacity md:opacity-0 md:focus-within:opacity-100 md:group-hover:opacity-100',
              isMenuOpen && 'md:opacity-100',
            )}
          >
            <Popover open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-background dark:bg-black/55 dark:text-white dark:hover:bg-black/75"
                  onClick={(e) => e.stopPropagation()}
                  aria-label={t('menuLabel')}
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                className={cn('w-44', menuPaddingClass)}
                align="end"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  className={cn(menuItemClass, 'cursor-pointer')}
                  onClick={() => {
                    setIsMenuOpen(false);
                    setIsInfoOpen(true);
                  }}
                >
                  <Info className="w-4 h-4" />
                  {t('info')}
                </button>
                <button
                  className={cn(menuItemClass, 'cursor-pointer')}
                  onClick={() => {
                    setIsMenuOpen(false);
                    setIsEditModalOpen(true);
                    trackEvent('wishlist_edit_modal_opened');
                  }}
                >
                  <Pencil className="w-4 h-4" />
                  {t('edit')}
                </button>
                <div className={menuSeparatorClass} />
                <button
                  className={cn(menuItemClass, menuItemDestructiveClass, 'cursor-pointer')}
                  onClick={() => {
                    setIsMenuOpen(false);
                    setIsDeleteDialogOpen(true);
                    trackEvent('wishlist_delete_dialog_opened');
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                  {t('delete')}
                </button>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Text */}
        <div className="min-w-0 space-y-0.5 px-0.5">
          <h3 className="truncate text-sm font-medium text-foreground">{genusName || t('noName')}</h3>
          {varietyName ? (
            <p className="truncate text-[13px] text-muted-foreground">{varietyName}</p>
          ) : (
            noteDisplay
          )}
        </div>
      </div>

      {/* Info dialog: plant name as the title, details as a quiet grouped list */}
      <Dialog open={isInfoOpen} onOpenChange={setIsInfoOpen}>
        <DialogContent
          className={cn(softDialogContentClass, 'sm:max-w-[380px]')}
          aria-describedby={undefined}
          // Read-only dialog: don't land focus (and its ring) on the close button
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <DialogHeader className={softDialogHeaderClass}>
            <DialogTitle className={softDialogTitleClass}>{genusName || t('noName')}</DialogTitle>
          </DialogHeader>
          <dl className="mt-3 divide-y divide-border/70 overflow-hidden rounded-xl bg-muted/60 dark:divide-white/10 dark:bg-white/[0.04]">
            {varietyName && (
              <div className="px-4 py-3">
                <dt className="text-[13px] text-muted-foreground">{t('infoVariety')}</dt>
                <dd className="mt-0.5 text-[15px]">{varietyName}</dd>
              </div>
            )}
            <div className="px-4 py-3">
              <dt className="text-[13px] text-muted-foreground">{t('infoNote')}</dt>
              <dd className={cn('mt-0.5 whitespace-pre-wrap break-words text-[15px]', !note && 'text-muted-foreground')}>
                {note || t('noNote')}
              </dd>
            </div>
          </dl>
        </DialogContent>
      </Dialog>

      <EditWishlistModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        onSuccess={onUpdate}
        wishlistItem={wishlistItem}
      />

      {isPhotoDialogOpen && photoUrl && (
        <PhotoGallery
          photos={[photoUrl]}
          initialIndex={0}
          onClose={() => setIsPhotoDialogOpen(false)}
        />
      )}

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className={softAlertContentClass}>
          <AlertDialogHeader>
            <AlertDialogTitle className={softAlertTitleClass}>{t('deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription className="text-[15px] leading-relaxed">
              {t('deleteDescription', { name: genusName || t('noName') })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className={softAlertFooterClass}>
            <AlertDialogCancel
              disabled={isDeleting}
              className={cn(buttonVariants({ variant: 'soft', size: 'field' }), softAlertCancelExtraClass)}
            >
              {t('cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className={buttonVariants({ variant: 'flat-destructive', size: 'field' })}
            >
              {isDeleting ? t('deleteLoading') : t('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
