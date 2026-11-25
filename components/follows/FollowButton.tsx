'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { followsApi } from '@/lib/api/follows';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';
import {
  softAlertCancelExtraClass,
  softAlertContentClass,
  softAlertFooterClass,
  softAlertTitleClass,
} from '@/components/ui/soft-styles';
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

interface FollowButtonProps {
  userId: string;
  isFollowing: boolean;
  onToggle?: (isFollowing: boolean) => void;
  className?: string;
}

export function FollowButton({ userId, isFollowing, onToggle, className }: FollowButtonProps) {
  const t = useTranslations('FollowButton');
  const [loading, setLoading] = useState(false);
  const [following, setFollowing] = useState(isFollowing);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleClick = () => {
    if (following) {
      setConfirmOpen(true);
    } else {
      doFollow();
    }
  };

  const doFollow = async () => {
    setLoading(true);
    try {
      await followsApi.follow(userId);
      setFollowing(true);
      onToggle?.(true);
    } catch {
      toast.error(t('error'));
    } finally {
      setLoading(false);
    }
  };

  const doUnfollow = async () => {
    setLoading(true);
    try {
      await followsApi.unfollow(userId);
      setFollowing(false);
      onToggle?.(false);
    } catch {
      toast.error(t('error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={handleClick}
        disabled={loading}
        className={cn(
          buttonVariants({ variant: following ? 'soft' : 'flat', size: 'chip' }),
          'gap-1.5 px-3.5 disabled:opacity-50',
          className,
        )}
      >
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        {following ? t('following') : t('follow')}
      </button>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className={softAlertContentClass}>
          <AlertDialogHeader>
            <AlertDialogTitle className={softAlertTitleClass}>{t('unfollowConfirm.title')}</AlertDialogTitle>
            <AlertDialogDescription className="text-[15px] leading-relaxed">{t('unfollowConfirm.description')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className={softAlertFooterClass}>
            <AlertDialogCancel className={cn(buttonVariants({ variant: 'soft', size: 'field' }), softAlertCancelExtraClass)}>
              {t('unfollowConfirm.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction onClick={doUnfollow} className={buttonVariants({ variant: 'flat-destructive', size: 'field' })}>
              {t('unfollowConfirm.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
