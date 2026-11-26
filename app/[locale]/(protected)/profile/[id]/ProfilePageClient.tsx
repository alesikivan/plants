'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations, useLocale, useFormatter } from 'next-intl';
import { Leaf, Layers, Star, BookOpen, ArrowLeft, ChevronRight, EyeOff, Copy, Check, Heart, Loader2 } from 'lucide-react';
import { usersApi, UserProfileWithStats, Plant, Shelf } from '@/lib/api';
import { Wishlist, getWishlistPhotoUrl } from '@/lib/api/wishlist';
import { getDisplayName } from '@/lib/utils/language';
import { followsApi, FollowStats, PublicFollowStats } from '@/lib/api/follows';
import { getAvatarUrl } from '@/lib/api/users';
import { FollowButton } from '@/components/follows/FollowButton';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PlantCard } from '@/components/plants/PlantCard';
import { ShelfCard } from '@/components/shelves/ShelfCard';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store/authStore';
import { AvatarViewer } from '@/components/profile/AvatarViewer';
import { SocialLinksSection } from '@/components/profile/SocialLinksSection';
import { ProfileSection, ProfileAvatar, StatTile } from '@/components/profile/profile-ui';
import { FollowersDialog } from '@/components/follows/FollowersDialog';
import { DiscoverBanner } from '@/components/public/DiscoverBanner';
import { PhotoGallery } from '@/components/plants/PhotoGallery';
import { cn } from '@/lib/utils';
import { softEmptyPanelClass } from '@/components/ui/soft-styles';

const DESKTOP_PREVIEW = 5;
const MOBILE_PREVIEW = 3;

interface ProfilePageClientProps {
  initialProfile?: UserProfileWithStats | null;
  initialPlants?: Plant[];
  initialShelves?: Shelf[];
  initialWishlist?: Wishlist[];
}

export default function ProfilePageClient({
  initialProfile = null,
  initialPlants = [],
  initialShelves = [],
  initialWishlist = [],
}: ProfilePageClientProps) {
  const t = useTranslations('PublicProfilePage');
  const locale = useLocale();
  const format = useFormatter();
  const params = useParams();
  const router = useRouter();
  const userId = params.id as string;
  const currentUser = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const isAdmin = currentUser?.role === 'admin';
  const isOwnProfile = currentUser?.id === userId;
  const showGuestBanner = initialized && !currentUser;

  const [profile, setProfile] = useState<UserProfileWithStats | null>(initialProfile);
  const [plants, setPlants] = useState<Plant[]>(initialPlants);
  const [shelves, setShelves] = useState<Shelf[]>(initialShelves);
  const [wishlist, setWishlist] = useState<Wishlist[]>(initialWishlist);
  const [wishlistPhotoUrl, setWishlistPhotoUrl] = useState<string | null>(null);
  const [followStats, setFollowStats] = useState<FollowStats | PublicFollowStats | null>(null);
  const [isLoading, setIsLoading] = useState(!initialProfile);
  const [loadingPlants, setLoadingPlants] = useState(false);
  const [loadingShelves, setLoadingShelves] = useState(false);
  const [loadingWishlist, setLoadingWishlist] = useState(false);
  const [isAvatarViewerOpen, setIsAvatarViewerOpen] = useState(false);
  const [followDialog, setFollowDialog] = useState<'followers' | 'following' | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/profile/${userId}`;
    try {
      await navigator.clipboard.writeText(url);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error(t('copyLink.errorToast'));
    }
  };

  useEffect(() => {
    if (!userId || !initialized) return;
    const fetchStats = () => {
      const statsPromise = currentUser
        ? followsApi.getStats(userId)
        : followsApi.getPublicStats(userId);
      statsPromise.then(setFollowStats).catch(() => {});
    };
    if (initialProfile) {
      fetchStats();
      return;
    }
    setIsLoading(true);
    usersApi.getUserProfile(userId)
      .then((data) => {
        setProfile(data);
        fetchStats();
        if (isAdmin || (data.showPlants ?? true)) {
          setLoadingPlants(true);
          usersApi.getUserPlants(userId)
            .then(setPlants).catch(() => {}).finally(() => setLoadingPlants(false));
        }
        if (isAdmin || (data.showShelves ?? true)) {
          setLoadingShelves(true);
          usersApi.getUserShelves(userId)
            .then(setShelves).catch(() => {}).finally(() => setLoadingShelves(false));
        }
        if (isAdmin || data.showWishlist) {
          setLoadingWishlist(true);
          usersApi.getUserWishlist(userId)
            .then(setWishlist).catch(() => {}).finally(() => setLoadingWishlist(false));
        }
      })
      .catch(() => toast.error(t('errors.loadError')))
      .finally(() => setIsLoading(false));
  }, [initialProfile, isAdmin, userId, currentUser, initialized]);

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="space-y-4 text-center">
          <p className="font-serif text-xl">{t('header.notFound')}</p>
          <Button variant="soft" size="field" onClick={() => router.back()}>{t('header.backButton')}</Button>
        </div>
      </div>
    );
  }

  const previewPlants = plants.slice(0, DESKTOP_PREVIEW);
  const previewShelves = shelves.slice(0, DESKTOP_PREVIEW);
  const previewWishlist = wishlist.slice(0, DESKTOP_PREVIEW);
  const plantsOpen = isAdmin || (profile.showPlants ?? true);
  const shelvesOpen = isAdmin || (profile.showShelves ?? true);

  const showAllChip = (href: string) => (
    <Button variant="soft" size="chip" asChild className="gap-1 pr-1.5">
      <Link href={href}>
        {t('sections.plants.showAll')}
        <ChevronRight />
      </Link>
    </Button>
  );

  // Calm gray strip for "hidden" / "empty" / "loading" states inside a section
  const sectionNote = (icon: React.ReactNode, text: React.ReactNode) => (
    <div className={cn(softEmptyPanelClass, 'flex-row justify-center gap-2 py-8 text-[15px] text-muted-foreground')}>
      {icon}
      <span>{text}</span>
    </div>
  );
  const tileClass = 'md:w-[92px]';
  const loader = <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="mx-auto max-w-3xl space-y-12 pb-4">
      <section className="space-y-6">
        {/* 16px above (shell py-2 + mt-2) and below (section space-y-6 offset by -mb-2) */}
        {currentUser && (
          <div className="-mb-2 mt-2">
            <Button variant="soft" size="chip" onClick={() => router.back()} className="gap-1.5">
              <ArrowLeft />
              {t('header.backButton')}
            </Button>
          </div>
        )}

        {/* Hero: avatar + name on the left, stats on the right (below on phones) */}
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-start gap-4 sm:gap-5">
          <button
            type="button"
            onClick={() => profile.avatar && setIsAvatarViewerOpen(true)}
            className={cn('shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-foreground/15 focus-visible:ring-offset-2 focus-visible:ring-offset-background', !profile.avatar && 'cursor-default')}
            tabIndex={profile.avatar ? 0 : -1}
          >
            <ProfileAvatar src={profile.avatar ? getAvatarUrl(profile.avatar) : null} name={profile.name} size={88} />
          </button>

          <div className="min-w-0 flex-1 pt-1">
            <div className="flex items-center gap-1">
              <h1 className="min-w-0 truncate font-serif text-[22px] font-normal leading-tight tracking-tight sm:text-2xl" title={profile.name}>
                {profile.name}
              </h1>
              <button
                type="button"
                onClick={handleCopyLink}
                title={t('copyLink.tooltip')}
                aria-label={t('copyLink.tooltip')}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]"
              >
                {isCopied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" strokeWidth={1.75} />}
              </button>
            </div>

            {profile.createdAt && (
              <p className="mt-0.5 text-[14px] text-muted-foreground">
                {t('header.joinedAt', {
                  date: format.dateTime(new Date(profile.createdAt), { year: 'numeric', month: 'long', day: 'numeric' }),
                })}
              </p>
            )}

            {!isOwnProfile && currentUser && followStats !== null && (
              <div className="mt-3">
                <FollowButton
                  userId={userId}
                  isFollowing={(followStats as FollowStats).isFollowing ?? false}
                  onToggle={(isFollowing) =>
                    setFollowStats(prev => prev ? {
                      ...prev,
                      isFollowing,
                      followersCount: prev.followersCount + (isFollowing ? 1 : -1),
                    } : prev)
                  }
                />
              </div>
            )}
          </div>
        </div>

          <div className="grid grid-cols-4 gap-2 md:flex md:shrink-0">
            <StatTile href={`/profile/${userId}/plants`} icon={Leaf} className={tileClass} value={profile.stats.totalPlants} label={t('stats.plants')} />
            <StatTile href={`/profile/${userId}/shelves`} icon={Layers} className={tileClass} value={profile.stats.totalShelves} label={t('stats.shelves')} />
            <StatTile
              icon={Star} className={tileClass}
              value={followStats ? followStats.followersCount : '–'}
              label={t('stats.followers')}
              onClick={currentUser ? () => setFollowDialog('followers') : undefined}
            />
            <StatTile
              icon={BookOpen} className={tileClass}
              value={followStats ? followStats.followingCount : '–'}
              label={t('stats.following')}
              onClick={currentUser ? () => setFollowDialog('following') : undefined}
            />
          </div>
        </div>

        {profile.bio && (
          <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{profile.bio}</p>
        )}

        {profile.socialLinks && profile.socialLinks.length > 0 && (
          <SocialLinksSection socialLinks={profile.socialLinks} isReadOnly={true} />
        )}

      </section>

      {showGuestBanner && <DiscoverBanner />}

      {/* Wishlist — only if the user made it public */}
      {(isAdmin || profile.showWishlist) && (
        <ProfileSection
          title={t('sections.wishlist.title')}
          action={wishlist.length > 0 ? showAllChip(`/profile/${userId}/wishlist`) : undefined}
        >
          {loadingWishlist ? loader : wishlist.length === 0 ? (
            sectionNote(<Heart className="h-4 w-4" strokeWidth={1.75} />, t('sections.wishlist.empty'))
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4">
              {previewWishlist.map((item, i) => {
                const genus = typeof item.genusId === 'object' ? item.genusId : null;
                const variety = typeof item.varietyId === 'object' ? item.varietyId : null;
                const genusName = getDisplayName(genus, locale);
                const varietyName = getDisplayName(variety, locale);
                const photoUrl = getWishlistPhotoUrl(item.photo);
                return (
                  <div key={item._id} className={i >= MOBILE_PREVIEW ? 'hidden sm:block' : ''}>
                    <div className="mb-2.5 aspect-square overflow-hidden rounded-xl bg-muted dark:bg-white/[0.06]">
                      {photoUrl ? (
                        <button type="button" onClick={() => setWishlistPhotoUrl(photoUrl)} className="h-full w-full">
                          <img src={photoUrl} alt={genusName || ''} className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]" />
                        </button>
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Leaf className="h-10 w-10 text-muted-foreground/30" strokeWidth={1.25} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 space-y-0.5 px-0.5">
                      <p className="truncate text-sm font-medium">{genusName}</p>
                      {varietyName ? (
                        <p className="truncate text-[13px] text-muted-foreground">{varietyName}</p>
                      ) : item.note ? (
                        <p className="line-clamp-2 text-[13px] text-muted-foreground">{item.note}</p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ProfileSection>
      )}

      {wishlistPhotoUrl && (
        <PhotoGallery photos={[wishlistPhotoUrl]} initialIndex={0} onClose={() => setWishlistPhotoUrl(null)} />
      )}

      {/* Plants */}
      <ProfileSection
        title={t('sections.plants.title')}
        action={plantsOpen && plants.length > 0 ? showAllChip(`/profile/${userId}/plants`) : undefined}
      >
        {!plantsOpen ? (
          sectionNote(<EyeOff className="h-4 w-4" strokeWidth={1.75} />, t('sections.plants.hidden'))
        ) : loadingPlants ? loader : plants.length === 0 ? (
          sectionNote(<Leaf className="h-4 w-4" strokeWidth={1.75} />, t('sections.plants.empty'))
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4">
            {previewPlants.map((plant, i) => (
              <div key={plant._id} className={i >= MOBILE_PREVIEW ? 'hidden sm:block' : ''}>
                <PlantCard plant={plant} index={i} href={`/profile/${userId}/plants/${plant._id}`} />
              </div>
            ))}
          </div>
        )}
      </ProfileSection>

      {/* Shelves */}
      <ProfileSection
        title={t('sections.shelves.title')}
        action={shelvesOpen && shelves.length > 0 ? showAllChip(`/profile/${userId}/shelves`) : undefined}
      >
        {!shelvesOpen ? (
          sectionNote(<EyeOff className="h-4 w-4" strokeWidth={1.75} />, t('sections.shelves.hidden'))
        ) : loadingShelves ? loader : shelves.length === 0 ? (
          sectionNote(<Layers className="h-4 w-4" strokeWidth={1.75} />, t('sections.shelves.empty'))
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4">
            {previewShelves.map((shelf, i) => (
              <div key={shelf._id} className={i >= MOBILE_PREVIEW ? 'hidden sm:block' : ''}>
                <ShelfCard shelf={shelf} index={i} href={`/profile/${userId}/shelves/${shelf._id}`} />
              </div>
            ))}
          </div>
        )}
      </ProfileSection>

      {isAvatarViewerOpen && profile.avatar && (
        <AvatarViewer
          avatarUrl={getAvatarUrl(profile.avatar)!}
          userName={profile.name}
          onClose={() => setIsAvatarViewerOpen(false)}
        />
      )}

      {followDialog && currentUser && (
        <FollowersDialog userId={userId} type={followDialog} isOpen={true} onClose={() => setFollowDialog(null)} />
      )}
    </div>
  );
}
