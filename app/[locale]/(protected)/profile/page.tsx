'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale, useFormatter } from 'next-intl';
import { useAuthStore } from '@/lib/store/authStore';
import { Button, buttonVariants } from '@/components/ui/button';
import { LogOut, Leaf, Layers, Star, BookOpen, ChevronRight, Camera, Loader2, Copy, Check, Pencil, Settings, ExternalLink, Plus } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { plantsApi, shelvesApi, Plant, Shelf } from '@/lib/api';
import { trackEvent } from '@/lib/analytics';
import { getAvatarUrl } from '@/lib/api/users';
import { compressImage } from '@/lib/utils/image-compression';
import { isHeic, convertHeicToJpeg } from '@/lib/utils/heic';
import { PlantCard } from '@/components/plants/PlantCard';
import { ShelfCard } from '@/components/shelves/ShelfCard';
import Link from 'next/link';
import { AvatarViewer } from '@/components/profile/AvatarViewer';
import { EditNameModal } from '@/components/profile/EditNameModal';
import { ImageCropModal } from '@/components/ui/image-crop-modal';
import { SocialLinksSection } from '@/components/profile/SocialLinksSection';
import { ProfileSection, SettingsGroup, SettingRow, ProfileAvatar, StatTile } from '@/components/profile/profile-ui';
import { SocialLink } from '@/lib/types/user';
import { followsApi, FollowStats } from '@/lib/api/follows';
import { FollowersDialog } from '@/components/follows/FollowersDialog';
import { TELEGRAM_COMMUNITY_URL, isTelegramCommunityEnabled } from '@/lib/config/telegram';
import { cn } from '@/lib/utils';
import {
  softAlertCancelExtraClass,
  softAlertContentClass,
  softAlertFooterClass,
  softAlertTitleClass,
  softEmptyPanelButtonClass,
  softEmptyPanelClass,
  softEmptyTitleClass,
} from '@/components/ui/soft-styles';

const DESKTOP_PREVIEW = 5;
const MOBILE_PREVIEW = 3;

export default function ProfilePage() {
  const t = useTranslations('ProfilePage');
  const locale = useLocale();
  const format = useFormatter();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const uploadAvatar = useAuthStore((state) => state.uploadAvatar);
  const removeAvatar = useAuthStore((state) => state.removeAvatar);
  const logout = useAuthStore((state) => state.logout);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isAvatarLoading, setIsAvatarLoading] = useState(false);
  const [isBioEditing, setIsBioEditing] = useState(false);
  const [bioInput, setBioInput] = useState('');
  const [isBioSaving, setIsBioSaving] = useState(false);
  const [isNameModalOpen, setIsNameModalOpen] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [plants, setPlants] = useState<Plant[]>([]);
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [loadingPlants, setLoadingPlants] = useState(true);
  const [loadingShelves, setLoadingShelves] = useState(true);
  const [isAvatarViewerOpen, setIsAvatarViewerOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [followStats, setFollowStats] = useState<FollowStats | null>(null);
  const [followDialog, setFollowDialog] = useState<'followers' | 'following' | null>(null);
  const [isProfileLinkCopied, setIsProfileLinkCopied] = useState(false);
  const [privacyConfirm, setPrivacyConfirm] = useState<{ field: 'showPlants' | 'showPlantHistory' } | null>(null);

  useEffect(() => {
    plantsApi.getAll().then(setPlants).catch(() => {}).finally(() => setLoadingPlants(false));
    shelvesApi.getAll().then(setShelves).catch(() => {}).finally(() => setLoadingShelves(false));
    if (user?.id) {
      followsApi.getStats(user.id).then(setFollowStats).catch(() => {});
    }
  }, [user?.id]);

  const handleLanguageChange = async (language: string) => {
    setIsUpdating(true);
    try {
      const targetLanguage = language === 'ru' ? 'ru' : 'en';
      await updateProfile({ preferredLanguage: targetLanguage });
      trackEvent('profile_language_changed', { language: targetLanguage });
      toast.success(t('preferences.successToast'));
    } catch (error) {
      toast.error(t('preferences.errorToast'));
    } finally {
      setIsUpdating(false);
    }
  };

  const handlePrivacyChange = async (field: 'showPlants' | 'showShelves' | 'showPlantHistory' | 'showWishlist', value: boolean) => {
    if (!value && (field === 'showPlants' || field === 'showPlantHistory')) {
      setPrivacyConfirm({ field });
      return;
    }
    await applyPrivacyChange(field, value);
  };

  const applyPrivacyChange = async (field: 'showPlants' | 'showShelves' | 'showPlantHistory' | 'showWishlist', value: boolean) => {
    try {
      const update = field === 'showPlants' && value === false
        ? { showPlants: false, showShelves: false, showPlantHistory: false }
        : { [field]: value };
      await updateProfile(update);
      trackEvent('profile_privacy_changed', { field, value });
      toast.success(t('privacy.successToast'));
    } catch (error) {
      toast.error(t('privacy.errorToast'));
    }
  };

  const handleTelegramChange = async (field: 'telegramPublishPlants' | 'telegramPublishHistory', value: boolean) => {
    try {
      // Explicit choice in settings — no need to show the community modal anymore
      await updateProfile({ [field]: value, telegramBannerDismissed: true });
      trackEvent('profile_telegram_publish_changed', { field, value });
      toast.success(t('telegram.successToast'));
    } catch (error) {
      toast.error(t('telegram.errorToast'));
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    trackEvent('profile_avatar_selected');
    try {
      const converted = isHeic(file) ? await convertHeicToJpeg(file) : file;
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(converted);
      });
      setCropImageSrc(dataUrl);
    } catch {
      toast.error(t('avatarUpload.errorToast'));
    } finally {
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const handleAvatarCropComplete = async (croppedFile: File) => {
    setCropImageSrc(null);
    setIsAvatarLoading(true);
    try {
      const compressed = await compressImage(croppedFile);
      await uploadAvatar(compressed);
      trackEvent('profile_avatar_uploaded');
      toast.success(t('avatarUpload.successToast'));
    } catch {
      toast.error(t('avatarUpload.errorToast'));
    } finally {
      setIsAvatarLoading(false);
    }
  };

  const handleAvatarRemove = async () => {
    setIsAvatarLoading(true);
    try {
      await removeAvatar();
      trackEvent('profile_avatar_removed');
      toast.success(t('avatarRemove.successToast'));
    } catch {
      toast.error(t('avatarRemove.errorToast'));
    } finally {
      setIsAvatarLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      trackEvent('user_logged_out');
      router.push('/login');
      toast.success(t('logout.successToast'));
    } catch (error) {
      toast.error(t('logout.errorToast'));
    }
  };

  const handleCopyProfileLink = async () => {
    if (!user?.id) return;

    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const profileUrl = `${baseUrl}/profile/${user.id}`;

    try {
      await navigator.clipboard.writeText(profileUrl);
      setIsProfileLinkCopied(true);
      trackEvent('profile_link_copied');
      toast.success(t('copyLink.successToast'));
      setTimeout(() => setIsProfileLinkCopied(false), 2000);
    } catch (error) {
      toast.error(t('copyLink.errorToast'));
      console.error('Failed to copy profile link:', error);
    }
  };

  const handleBioEdit = () => {
    setBioInput(user?.bio || '');
    setIsBioEditing(true);
    trackEvent('profile_bio_edit_started');
  };

  const handleBioSave = async () => {
    setIsBioSaving(true);
    try {
      await updateProfile({ bio: bioInput.trim() });
      trackEvent('profile_bio_saved', { length: bioInput.trim().length });
      toast.success(t('bio.successToast'));
      setIsBioEditing(false);
    } catch {
      toast.error(t('bio.errorToast'));
    } finally {
      setIsBioSaving(false);
    }
  };


  if (!user) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const previewPlants = plants.slice(0, DESKTOP_PREVIEW);
  const previewShelves = shelves.slice(0, DESKTOP_PREVIEW);
  const avatarUrl = user.avatar ? getAvatarUrl(user.avatar) : null;
  const plantsVisible = user.showPlants ?? true;
  const historyVisible = user.showPlantHistory ?? true;
  const bioDirty = bioInput.trim() !== (user.bio || '').trim();

  const showAllChip = (href: string) => (
    <Button variant="soft" size="chip" asChild className="gap-1 pr-1.5">
      <Link href={href}>
        {t('plants.showAll')}
        <ChevronRight />
      </Link>
    </Button>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-12 pb-4">
      {/* Hero: avatar, name, meta, quick actions */}
      <section className="space-y-6 pt-4 sm:pt-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-start gap-4 sm:gap-5">
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (user.avatar) { setIsAvatarViewerOpen(true); trackEvent('profile_avatar_viewed'); }
                  else avatarInputRef.current?.click();
                }}
                className="block rounded-full outline-none focus-visible:ring-2 focus-visible:ring-foreground/15 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                title={user.avatar ? t('avatar.viewTooltip') : t('avatar.changeTooltip')}
              >
                <ProfileAvatar src={avatarUrl} name={user.name} size={88} />
                {isAvatarLoading && (
                  <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
                    <Loader2 className="h-6 w-6 animate-spin text-white" />
                  </span>
                )}
              </button>
              {/* Always-visible camera badge (no hover needed on phones) */}
              {!isAvatarLoading && (
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-background text-foreground/80 shadow-[0_1px_4px_rgba(0,0,0,0.15)] ring-1 ring-border/70 transition-colors hover:text-foreground dark:bg-neutral-800 dark:ring-white/10"
                  title={t('avatar.changeTooltip')}
                  aria-label={t('avatar.changeTooltip')}
                >
                  <Camera className="h-4 w-4" strokeWidth={1.75} />
                </button>
              )}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/heic,image/heif"
                className="hidden"
                onChange={handleAvatarChange}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h1 className="min-w-0 truncate font-serif text-[22px] font-normal leading-tight tracking-tight sm:text-2xl" title={user.name}>
                  {user.name}
                </h1>
                {/* Quiet icon actions next to the name: rename + copy profile link */}
                <button
                  type="button"
                  onClick={() => setIsNameModalOpen(true)}
                  title={t('name.editTooltip')}
                  aria-label={t('name.editTooltip')}
                  className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]"
                >
                  <Pencil className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={handleCopyProfileLink}
                  title={t('copyProfileLink')}
                  aria-label={t('copyProfileLink')}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]"
                >
                  {isProfileLinkCopied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" strokeWidth={1.75} />}
                </button>
              </div>
              <p className="mt-1 truncate text-[14px] text-muted-foreground">{user.email}</p>
              <p className="text-[14px] text-muted-foreground">
                {t('profile.joined', {
                  date: format.dateTime(new Date(user.createdAt), { year: 'numeric', month: 'long', day: 'numeric' }),
                })}
              </p>
            </div>
          </div>

          {/* Stats: right of the name on desktop, a row below on phones (same as the public profile) */}
          <div className="grid grid-cols-4 gap-2 md:flex md:shrink-0">
            <StatTile href="/plants" icon={Leaf} className="md:w-[92px]" value={loadingPlants ? '–' : plants.length} label={t('stats.plants')} />
            <StatTile href="/shelves" icon={Layers} className="md:w-[92px]" value={loadingShelves ? '–' : shelves.length} label={t('stats.shelves')} />
            <StatTile
              icon={Star}
              className="md:w-[92px]"
              value={followStats ? followStats.followersCount : '–'}
              label={t('stats.followers')}
              onClick={() => { setFollowDialog('followers'); trackEvent('profile_followers_dialog_opened'); }}
            />
            <StatTile
              icon={BookOpen}
              className="md:w-[92px]"
              value={followStats ? followStats.followingCount : '–'}
              label={t('stats.following')}
              onClick={() => { setFollowDialog('following'); trackEvent('profile_following_dialog_opened'); }}
            />
          </div>
        </div>
      </section>

      {/* About */}
      <ProfileSection title={t('bio.title')}>
        {isBioEditing ? (
          <div className="space-y-3">
            <div className="relative">
              <Textarea
                variant="soft"
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value.slice(0, 80))}
                placeholder={t('bio.placeholder')}
                className="min-h-[88px] resize-none pb-7"
                rows={3}
                maxLength={80}
                disabled={isBioSaving}
                autoFocus
              />
              <span className="pointer-events-none absolute bottom-2.5 right-3 text-xs tabular-nums text-muted-foreground">
                {bioInput.length}/80
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="soft" size="field" onClick={() => setIsBioEditing(false)} disabled={isBioSaving}>
                {t('bio.cancel')}
              </Button>
              <Button
                variant={bioDirty ? 'flat' : 'flat-muted'}
                size="field"
                onClick={handleBioSave}
                disabled={isBioSaving || !bioDirty}
                className="min-w-[110px] disabled:opacity-100"
              >
                {isBioSaving ? <Loader2 className="animate-spin" /> : t('bio.save')}
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleBioEdit}
            className="group flex w-full items-start gap-3 rounded-xl bg-muted/60 px-4 py-3.5 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.07]"
          >
            <span className={cn('min-w-0 flex-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed', !user.bio && 'text-muted-foreground')}>
              {user.bio || t('bio.placeholder')}
            </span>
            <Pencil className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" strokeWidth={1.75} />
            <span className="sr-only">{t('bio.edit')}</span>
          </button>
        )}
      </ProfileSection>

      {/* My plants */}
      <ProfileSection title={t('plants.title')} action={plants.length > 0 ? showAllChip('/plants') : undefined}>
        {loadingPlants ? (
          <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : plants.length === 0 ? (
          <div className={cn(softEmptyPanelClass, 'py-10')}>
            <Leaf className="mb-3 h-6 w-6 text-muted-foreground/70" strokeWidth={1.5} />
            <p className={softEmptyTitleClass}>{t('plants.empty.title')}</p>
            <Button variant="soft" size="field" asChild className={cn(softEmptyPanelButtonClass, 'mt-5')}>
              <Link href="/plants"><Plus className="h-4 w-4" />{t('plants.empty.button')}</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4">
            {previewPlants.map((plant, i) => (
              <div key={plant._id} className={i >= MOBILE_PREVIEW ? 'hidden sm:block' : ''}>
                <PlantCard plant={plant} index={i} />
              </div>
            ))}
          </div>
        )}
      </ProfileSection>

      {/* My shelves */}
      <ProfileSection title={t('shelves.title')} action={shelves.length > 0 ? showAllChip('/shelves') : undefined}>
        {loadingShelves ? (
          <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : shelves.length === 0 ? (
          <div className={cn(softEmptyPanelClass, 'py-10')}>
            <Layers className="mb-3 h-6 w-6 text-muted-foreground/70" strokeWidth={1.5} />
            <p className={softEmptyTitleClass}>{t('shelves.empty.title')}</p>
            <Button variant="soft" size="field" asChild className={cn(softEmptyPanelButtonClass, 'mt-5')}>
              <Link href="/shelves"><Plus className="h-4 w-4" />{t('shelves.empty.button')}</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4">
            {previewShelves.map((shelf, i) => (
              <div key={shelf._id} className={i >= MOBILE_PREVIEW ? 'hidden sm:block' : ''}>
                <ShelfCard shelf={shelf} index={i} />
              </div>
            ))}
          </div>
        )}
      </ProfileSection>

      {/* Contacts */}
      <ProfileSection title={t('socialLinks.title')} description={t('socialLinks.description')}>
        <SocialLinksSection
          socialLinks={user.socialLinks || []}
          onUpdate={async (socialLinks: SocialLink[]) => {
            await updateProfile({ socialLinks });
            toast.success(t('socialLinks.successToast'));
          }}
        />
      </ProfileSection>

      {/* Privacy */}
      <ProfileSection title={t('privacy.title')} description={t('privacy.description')}>
        <SettingsGroup>
          <SettingRow
            htmlFor="privacy-plants"
            label={t('privacy.showPlants.label')}
            description={t('privacy.showPlants.description')}
            control={<Switch id="privacy-plants" checked={plantsVisible} onCheckedChange={(v) => handlePrivacyChange('showPlants', v)} />}
          />
          <SettingRow
            htmlFor="privacy-shelves"
            disabled={!plantsVisible}
            label={t('privacy.showShelves.label')}
            description={plantsVisible ? t('privacy.showShelves.description') : t('privacy.showShelves.requiresPlants')}
            control={<Switch id="privacy-shelves" checked={user.showShelves ?? true} onCheckedChange={(v) => handlePrivacyChange('showShelves', v)} disabled={!plantsVisible} />}
          />
          <SettingRow
            htmlFor="privacy-history"
            disabled={!plantsVisible}
            label={t('privacy.showPlantHistory.label')}
            description={plantsVisible ? t('privacy.showPlantHistory.description') : t('privacy.showPlantHistory.requiresPlants')}
            control={<Switch id="privacy-history" checked={historyVisible} onCheckedChange={(v) => handlePrivacyChange('showPlantHistory', v)} disabled={!plantsVisible} />}
          />
          <SettingRow
            htmlFor="privacy-wishlist"
            label={t('privacy.showWishlist.label')}
            description={t('privacy.showWishlist.description')}
            control={<Switch id="privacy-wishlist" checked={user.showWishlist ?? false} onCheckedChange={(v) => handlePrivacyChange('showWishlist', v)} />}
          />
        </SettingsGroup>
      </ProfileSection>

      {/* Telegram community */}
      {isTelegramCommunityEnabled() && (
        <ProfileSection
          title={t('telegram.title')}
          description={t('telegram.description')}
          action={
            <Button variant="soft" size="chip" asChild className="gap-1.5">
              <a href={TELEGRAM_COMMUNITY_URL} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('telegram_profile_join')}>
                {t('telegram.join')}
                <ExternalLink />
              </a>
            </Button>
          }
        >
          <SettingsGroup>
            <SettingRow
              htmlFor="tg-plants"
              disabled={!plantsVisible}
              label={t('telegram.publishPlants.label')}
              description={plantsVisible ? t('telegram.publishPlants.description') : t('telegram.publishPlants.requiresPlants')}
              control={<Switch id="tg-plants" checked={user.telegramPublishPlants ?? false} onCheckedChange={(v) => handleTelegramChange('telegramPublishPlants', v)} disabled={!plantsVisible} />}
            />
            <SettingRow
              htmlFor="tg-history"
              disabled={!(plantsVisible && historyVisible)}
              label={t('telegram.publishHistory.label')}
              description={
                !plantsVisible
                  ? t('telegram.publishHistory.requiresPlants')
                  : !historyVisible
                  ? t('telegram.publishHistory.requiresHistory')
                  : t('telegram.publishHistory.description')
              }
              control={<Switch id="tg-history" checked={user.telegramPublishHistory ?? false} onCheckedChange={(v) => handleTelegramChange('telegramPublishHistory', v)} disabled={!(plantsVisible && historyVisible)} />}
            />
          </SettingsGroup>
        </ProfileSection>
      )}

      {/* Account settings */}
      <ProfileSection title={t('preferences.title')}>
        <SettingsGroup>
          {/* Plant name language — only meaningful in the RU interface */}
          {locale === 'ru' && (
            <SettingRow
              label={t('preferences.languageLabel')}
              description={t('preferences.languageDescription')}
              control={
                <Select value={user.preferredLanguage || 'ru'} onValueChange={handleLanguageChange} disabled={isUpdating}>
                  <SelectTrigger
                    aria-label={t('preferences.languageLabel')}
                    className={cn(buttonVariants({ variant: 'soft', size: 'chip' }), 'w-auto gap-1.5 border-0 bg-background shadow-none dark:bg-white/[0.08]')}
                  >
                    <SelectValue placeholder={t('preferences.languagePlaceholder')} />
                  </SelectTrigger>
                  <SelectContent align="end">
                    <SelectItem value="ru">Русский</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                  </SelectContent>
                </Select>
              }
            />
          )}

          {/* Admin panel — on phones there is no other entry point */}
          {user.role === 'admin' && (
            <Link href="/admin/info" className="flex items-center gap-3 px-4 py-3.5 text-[15px] transition-colors hover:bg-muted md:hidden dark:hover:bg-white/[0.04]">
              <Settings className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
              <span className="flex-1">{t('admin.link')}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[15px] text-destructive transition-colors hover:bg-muted dark:hover:bg-white/[0.04]"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
            {t('logout.button')}
          </button>
        </SettingsGroup>
      </ProfileSection>

      {/* Privacy disable confirmation */}
      <AlertDialog open={!!privacyConfirm} onOpenChange={(open) => { if (!open) setPrivacyConfirm(null); }}>
        <AlertDialogContent className={softAlertContentClass}>
          <AlertDialogHeader>
            <AlertDialogTitle className={softAlertTitleClass}>{t('privacy.disableConfirm.title')}</AlertDialogTitle>
            <AlertDialogDescription className="text-[15px] leading-relaxed">
              {privacyConfirm && t(`privacy.disableConfirm.${privacyConfirm.field}`)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className={softAlertFooterClass}>
            <AlertDialogCancel className={cn(buttonVariants({ variant: 'soft', size: 'field' }), softAlertCancelExtraClass)}>
              {t('privacy.disableConfirm.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: 'flat-destructive', size: 'field' })}
              onClick={async () => {
                if (privacyConfirm) {
                  await applyPrivacyChange(privacyConfirm.field, false);
                  setPrivacyConfirm(null);
                }
              }}
            >
              {t('privacy.disableConfirm.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <EditNameModal open={isNameModalOpen} onOpenChange={setIsNameModalOpen} currentName={user.name} />

      {cropImageSrc && (
        <ImageCropModal
          open={true}
          imageSrc={cropImageSrc}
          onCropComplete={handleAvatarCropComplete}
          onCancel={() => setCropImageSrc(null)}
        />
      )}

      {isAvatarViewerOpen && avatarUrl && (
        <AvatarViewer
          avatarUrl={avatarUrl}
          userName={user.name}
          onClose={() => setIsAvatarViewerOpen(false)}
          onChange={() => { setIsAvatarViewerOpen(false); avatarInputRef.current?.click(); }}
          onRemove={() => { setIsAvatarViewerOpen(false); handleAvatarRemove(); }}
          changeLabel={t('avatar.changeTooltip')}
          removeLabel={t('avatar.deleteTooltip')}
        />
      )}

      {followDialog && (
        <FollowersDialog userId={user.id} type={followDialog} isOpen={true} onClose={() => setFollowDialog(null)} />
      )}
    </div>
  );
}
