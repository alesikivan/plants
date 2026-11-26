'use client';

import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTranslations } from 'next-intl';
import { MoreVertical, Save } from 'lucide-react';
import { toast } from 'sonner';
import { buttonVariants } from '@/components/ui/button';
import {
  softAlertCancelExtraClass,
  softAlertContentClass,
  softAlertFooterClass,
  softAlertTitleClass,
} from '@/components/ui/soft-styles';
import { cn } from '@/lib/utils';
import { menuItemClass, menuPaddingClass } from '@/components/ui/menu-styles';
import { wishlistApi } from '@/lib/api/wishlist';
import { Plant, Genus, Variety } from '@/lib/api';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

async function copyPhotoToFile(photoUrl: string, filename: string): Promise<File | null> {
  try {
    const response = await fetch(photoUrl);
    if (!response.ok) return null;
    const blob = await response.blob();
    return new File([blob], filename, { type: blob.type });
  } catch {
    return null;
  }
}

interface PublicPlantMenuProps {
  plant: Plant;
  userId: string;
  username: string;
}

export function PublicPlantMenu({ plant, userId, username }: PublicPlantMenuProps) {
  const t = useTranslations('PlantCardMenu');
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const getGenusId = () => {
    return typeof plant.genusId === 'string'
      ? plant.genusId
      : (plant.genusId as Genus)?._id || '';
  };

  const getVarietyId = () => {
    return plant.varietyId
      ? typeof plant.varietyId === 'string'
        ? plant.varietyId
        : (plant.varietyId as Variety)?._id
      : undefined;
  };

  const checkAndAddToWishlist = async () => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      const genusId = getGenusId();
      const varietyId = getVarietyId();

      // Check if already exists
      const existing = await wishlistApi.getAll({ genusId, varietyId });

      if (existing.length > 0) {
        // Show confirmation dialog
        setShowConfirm(true);
        setIsLoading(false);
        return;
      }

      // No existing item, add directly
      await addToWishlist();
    } catch (error) {
      toast.error(t('error'));
      setIsLoading(false);
    }
  };

  const addToWishlist = async () => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      // Get plant photo URL
      const photoUrl = plant.photo
        ? `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3008/api'}/plants/photo/${plant.photo}`
        : null;

      let photoFile: File | null = null;
      if (photoUrl) {
        photoFile = await copyPhotoToFile(photoUrl, `wishlist_${plant._id}_${Date.now()}.jpg`);
      }

      // Create wishlist entry
      await wishlistApi.create({
        genusId: getGenusId(),
        varietyId: getVarietyId(),
        photo: photoFile || undefined,
        sourceUserId: userId,
        sourceUsername: username,
      });

      toast.success(t('success'));
      setIsOpen(false);
      setShowConfirm(false);
    } catch (error) {
      toast.error(t('error'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      {/* Radix popover: flips/shifts to stay on screen (the old absolute menu got clipped on phones) */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            onClick={(e) => e.stopPropagation()}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[state=open]:bg-muted data-[state=open]:text-foreground dark:hover:bg-white/[0.06] dark:data-[state=open]:bg-white/[0.06]"
            aria-label={t('menuAlt')}
          >
            <MoreVertical className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" collisionPadding={12} className={cn('w-auto min-w-max', menuPaddingClass)}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                checkAndAddToWishlist();
              }}
              disabled={isLoading}
              className={cn(menuItemClass, 'cursor-pointer disabled:cursor-not-allowed')}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                  {t('loading')}
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  {t('addToWishlist')}
                </>
              )}
            </button>
        </PopoverContent>
      </Popover>

      {/* Confirmation dialog */}
      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent className={softAlertContentClass}>
          <AlertDialogTitle className={softAlertTitleClass}>{t('confirmTitle')}</AlertDialogTitle>
          <AlertDialogDescription className="text-[15px] leading-relaxed">{t('confirmDescription')}</AlertDialogDescription>
          <div className={cn('flex', softAlertFooterClass)}>
            <AlertDialogCancel className={cn(buttonVariants({ variant: 'soft', size: 'field' }), softAlertCancelExtraClass)}>
              {t('confirmCancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => addToWishlist()}
              disabled={isLoading}
              className={buttonVariants({ variant: 'flat', size: 'field' })}
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-2" />
              ) : null}
              {t('confirmAdd')}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
