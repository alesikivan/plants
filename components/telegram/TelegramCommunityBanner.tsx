'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Send, Leaf, BookOpen, ArrowUpRight, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuthStore } from '@/lib/store/authStore';
import { plantsApi } from '@/lib/api';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { softDialogContentClass } from '@/components/ui/soft-styles';
import {
  TELEGRAM_COMMUNITY_URL,
  TELEGRAM_COMMUNITY_LAUNCH_DATE,
  isTelegramCommunityEnabled,
} from '@/lib/config/telegram';

/**
 * One-time full-screen modal announcing the Telegram community.
 * - "new" variant for users registered after the feature launch,
 * - "existing" variant for users registered before.
 * Dismissal and auto-publish preferences are persisted on the user (server side),
 * so the modal is shown once across devices.
 */
export function TelegramCommunityBanner() {
  const t = useTranslations('TelegramBanner');
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);

  const [publishPlants, setPublishPlants] = useState(true);
  const [publishHistory, setPublishHistory] = useState(true);
  const [publishRecent, setPublishRecent] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hiddenLocally, setHiddenLocally] = useState(false);

  const open =
    !!user && !user.telegramBannerDismissed && !hiddenLocally && isTelegramCommunityEnabled();

  if (!user) return null;

  const isNewUser = new Date(user.createdAt) >= TELEGRAM_COMMUNITY_LAUNCH_DATE;
  const variant = isNewUser ? 'new' : 'existing';

  const plantsPublic = user.showPlants ?? true;
  const historyPublic = plantsPublic && (user.showPlantHistory ?? true);

  const effectivePublishPlants = plantsPublic && publishPlants;
  const effectivePublishHistory = historyPublic && publishHistory;

  const handleJoin = () => {
    trackEvent('telegram_banner_join', { variant });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateProfile({
        telegramPublishPlants: effectivePublishPlants,
        telegramPublishHistory: effectivePublishHistory,
        telegramBannerDismissed: true,
      });
      trackEvent('telegram_banner_saved', {
        variant,
        publish_plants: effectivePublishPlants,
        publish_history: effectivePublishHistory,
        publish_recent: effectivePublishPlants && publishRecent,
      });
      toast.success(t('toasts.saved'));
      setHiddenLocally(true);

      if (effectivePublishPlants && publishRecent) {
        try {
          const { published } = await plantsApi.publishRecentToTelegram();
          if (published > 0) {
            toast.success(t('toasts.recentPublished', { count: published }));
          }
        } catch (error) {
          console.error('Failed to publish recent plants to Telegram:', error);
          toast.error(t('toasts.recentError'));
        }
      }
    } catch (error) {
      console.error('Failed to save Telegram banner settings:', error);
      toast.error(t('toasts.error'));
    } finally {
      setIsSaving(false);
    }
  };

  /** Close (X / overlay / Esc): hide only until the next page load — nothing is persisted */
  const handleClose = () => {
    if (isSaving) return;
    setHiddenLocally(true);
    trackEvent('telegram_banner_closed', { variant });
  };

  /** Explicit decline: persist "don't show again", auto-publish stays off */
  const handleDecline = async () => {
    setIsSaving(true);
    try {
      await updateProfile({
        telegramPublishPlants: false,
        telegramPublishHistory: false,
        telegramBannerDismissed: true,
      });
      trackEvent('telegram_banner_declined', { variant });
      setHiddenLocally(true);
    } catch (error) {
      console.error('Failed to decline Telegram banner:', error);
      toast.error(t('toasts.error'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) handleClose(); }}>
      <DialogContent
        className={cn(softDialogContentClass, 'sm:max-w-[440px]')}
        // Don't auto-focus the first switch: it would show a focus ring right on open
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="space-y-6">
          {/* Header: thin icon + serif title (redesign) */}
          <DialogHeader className="static m-0 space-y-3 border-0 bg-transparent p-0 pr-6 text-left sm:text-left">
            <Send className="h-6 w-6 text-primary" strokeWidth={1.5} />
            <DialogTitle className="font-serif text-[22px] font-normal leading-tight tracking-tight">
              {t(`${variant}.title`)}
            </DialogTitle>
            <DialogDescription className="text-[15px] leading-relaxed">
              {t(`${variant}.description`)}
            </DialogDescription>
          </DialogHeader>

          <a
            href={TELEGRAM_COMMUNITY_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleJoin}
            className={cn(
              buttonVariants({ variant: 'soft', size: 'field' }),
              // Long label must wrap on narrow phones instead of overflowing the dialog
              'group h-auto min-h-10 w-full justify-between whitespace-normal py-2.5 text-left',
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Send className="text-muted-foreground" />
              {t('join')}
            </span>
            <ArrowUpRight className="text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>

          {/* Auto-publish settings as one grouped list */}
          <div className="divide-y divide-border/70 overflow-hidden rounded-xl bg-muted/60 dark:divide-white/10 dark:bg-white/[0.04]">
            <label
              htmlFor="tg-banner-plants"
              className={cn(
                'flex items-center justify-between gap-4 px-4 py-3.5',
                plantsPublic ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
              )}
            >
              <span className="flex min-w-0 items-start gap-3">
                <Leaf className="mt-0.5 h-[18px] w-[18px] shrink-0 text-muted-foreground" strokeWidth={1.5} />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[15px] leading-snug">{t('publishPlants')}</span>
                  <span className="text-[13px] leading-snug text-muted-foreground">
                    {plantsPublic ? t('publishPlantsHint') : t('requiresPublicPlants')}
                  </span>
                </span>
              </span>
              <Switch
                id="tg-banner-plants"
                checked={effectivePublishPlants}
                onCheckedChange={setPublishPlants}
                disabled={!plantsPublic || isSaving}
              />
            </label>

            {effectivePublishPlants && (
              <label
                htmlFor="tg-banner-recent"
                className="flex cursor-pointer items-start gap-3 px-4 py-3.5"
              >
                <Checkbox
                  id="tg-banner-recent"
                  checked={publishRecent}
                  onCheckedChange={(checked) => setPublishRecent(!!checked)}
                  disabled={isSaving}
                  className="mt-0.5 h-[18px] w-[18px] rounded-[5px] border-foreground/25 data-[state=checked]:border-primary [&_svg]:h-3.5 [&_svg]:w-3.5"
                />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[15px] leading-snug">{t('publishRecent')}</span>
                  <span className="text-[13px] leading-snug text-muted-foreground">{t('publishRecentHint')}</span>
                </span>
              </label>
            )}

            <label
              htmlFor="tg-banner-history"
              className={cn(
                'flex items-center justify-between gap-4 px-4 py-3.5',
                historyPublic ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
              )}
            >
              <span className="flex min-w-0 items-start gap-3">
                <BookOpen className="mt-0.5 h-[18px] w-[18px] shrink-0 text-muted-foreground" strokeWidth={1.5} />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[15px] leading-snug">{t('publishHistory')}</span>
                  <span className="text-[13px] leading-snug text-muted-foreground">
                    {historyPublic ? t('publishHistoryHint') : t('requiresPublicHistory')}
                  </span>
                </span>
              </span>
              <Switch
                id="tg-banner-history"
                checked={effectivePublishHistory}
                onCheckedChange={setPublishHistory}
                disabled={!historyPublic || isSaving}
              />
            </label>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="soft"
              size="field"
              className="sm:flex-1"
              onClick={handleDecline}
              disabled={isSaving}
            >
              {t('decline')}
            </Button>
            <Button
              type="button"
              variant="flat"
              size="field"
              className="sm:flex-1"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="animate-spin" />
                  {t('saving')}
                </>
              ) : (
                t('save')
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
