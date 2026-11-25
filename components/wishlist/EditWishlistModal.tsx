'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FileInput } from '@/components/ui/file-input';
import { wishlistApi, Wishlist, getWishlistPhotoUrl } from '@/lib/api';
import { toast } from 'sonner';
import { PlantSelector } from '@/components/plants/PlantSelector';
import { cn } from '@/lib/utils';
import {
  softDialogContentClass,
  softDialogDescriptionClass,
  softDialogFooterClass,
  softDialogHeaderClass,
  softDialogTitleClass,
  softLabelClass,
} from '@/components/ui/soft-styles';
import { trackEvent } from '@/lib/analytics';

interface EditWishlistModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  wishlistItem: Wishlist;
}

interface WishlistFormData {
  genusId: string;
  varietyId?: string;
  photo?: FileList;
}

export function EditWishlistModal({ open, onOpenChange, onSuccess, wishlistItem }: EditWishlistModalProps) {
  const t = useTranslations('EditWishlistModal');
  const [selectedGenusId, setSelectedGenusId] = useState<string>('');
  const [selectedVarietyId, setSelectedVarietyId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [removeCurrentPhoto, setRemoveCurrentPhoto] = useState(false);

  const { handleSubmit, reset, setValue, formState: { errors } } = useForm<WishlistFormData>();

  // Initialize form with wishlist item data
  useEffect(() => {
    if (open) trackEvent('wishlist_edit_modal_opened');
  }, [open]);

  useEffect(() => {
    if (open && wishlistItem) {
      const genusId = typeof wishlistItem.genusId === 'object' ? wishlistItem.genusId._id : wishlistItem.genusId;
      const varietyId = typeof wishlistItem.varietyId === 'object' ? wishlistItem.varietyId?._id : wishlistItem.varietyId;

      setSelectedGenusId(genusId);
      setSelectedVarietyId(varietyId || '');
      setNote(wishlistItem.note || '');
      setValue('genusId', genusId);
      setValue('varietyId', varietyId || '');

      if (wishlistItem.photo) {
        setPhotoPreview(getWishlistPhotoUrl(wishlistItem.photo) || null);
      }
      setRemoveCurrentPhoto(false);
    }
  }, [open, wishlistItem, setValue]);

  const onSubmit = async (data: WishlistFormData) => {
    setIsLoading(true);
    try {
      await wishlistApi.update(wishlistItem._id, {
        genusId: selectedGenusId,
        varietyId: selectedVarietyId || undefined,
        removeVariety: !selectedVarietyId,
        removePhoto: removeCurrentPhoto,
        note: note.trim() || undefined,
        photo: selectedFile || undefined,
      });
      trackEvent('wishlist_item_updated', { has_photo: !!selectedFile, has_variety: !!selectedVarietyId });
      toast.success(t('success'));
      reset();
      setSelectedGenusId('');
      setSelectedVarietyId('');
      setNote('');
      setPhotoPreview(null);
      setSelectedFile(null);
      setRemoveCurrentPhoto(false);
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      toast.error(t('error'));
      console.error('Failed to update wishlist item:', error);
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

    // Check file type
    if (!file.type.match(/image\/(jpg|jpeg|png|gif|webp)/)) {
      toast.error(t('invalidFileType'));
      return;
    }

    trackEvent('wishlist_photo_selected');
    setSelectedFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    trackEvent('wishlist_photo_removed');
    setSelectedFile(null);
    setPhotoPreview(null);
    setRemoveCurrentPhoto(true);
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={softDialogContentClass}>
        <DialogHeader className={softDialogHeaderClass}>
          <DialogTitle className={softDialogTitleClass}>{t('title')}</DialogTitle>
          <DialogDescription className={softDialogDescriptionClass}>
            {t('description')}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 gap-4 py-3">
            {/* Desktop: photo tile left, genus/variety right (like a plant card).
                Phone: full-width fields first, then a wide photo band — no cramped columns */}
            <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
              <div className="order-last h-28 w-full shrink-0 sm:order-first sm:h-auto sm:w-28">
                <Label htmlFor="photo" className="sr-only">{t('photoLabel')}</Label>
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

            {/* Заметка */}
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="note" className={softLabelClass}>{t('noteLabel')}</Label>
                <span className="text-xs tabular-nums text-muted-foreground">{note.length}/60</span>
              </div>
              <Textarea
                id="note"
                variant="soft"
                placeholder={t('notePlaceholder')}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={60}
                rows={2}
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
              {isLoading ? t('submitLoading') : t('submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
