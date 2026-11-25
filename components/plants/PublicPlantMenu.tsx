'use client';

import { useState, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { MoreVertical, AlertCircle, Save } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { menuItemClass, menuPaddingClass, menuSurfaceClass } from '@/components/ui/menu-styles';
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
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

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
    <div ref={menuRef} className="relative">
      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        className="flex-shrink-0 p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
        aria-label={t('menuAlt')}
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className={cn('absolute right-0 z-50 mt-1.5 min-w-max animate-in fade-in-0 zoom-in-95', menuSurfaceClass, menuPaddingClass)}>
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
        </div>
      )}

      {/* Confirmation dialog */}
      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-warning" />
            {t('confirmTitle')}
          </AlertDialogTitle>
          <AlertDialogDescription>{t('confirmDescription')}</AlertDialogDescription>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel>{t('confirmCancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => addToWishlist()}
              disabled={isLoading}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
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
