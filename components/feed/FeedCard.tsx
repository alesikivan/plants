'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations, useFormatter } from 'next-intl';
import { Bookmark, Leaf } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProfileAvatar } from '@/components/profile/profile-ui';
import {
  FeedItem,
  FeedPlantItem,
  FeedHistoryItem,
  FeedGenus,
  FeedVariety,
  getFeedPlantPhotoUrl,
  getFeedHistoryPhotoUrl,
  getFeedAvatarUrl,
} from '@/lib/api/feed';
import { trackEvent } from '@/lib/analytics';
import { PhotoGallery } from '@/components/plants/PhotoGallery';
import { PlantCardMenu } from './PlantCardMenu';

function formatTimeAgo(dateStr: string, t: any): string {
  const date = new Date(dateStr);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return t('timeAgo.justNow');
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return t('timeAgo.minutes', { count: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('timeAgo.hours', { count: hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return t('timeAgo.days', { count: days });
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return t('timeAgo.weeks', { count: weeks });
  const months = Math.floor(days / 30);
  if (months < 12) return t('timeAgo.months', { count: months });
  return t('timeAgo.years', { count: Math.floor(months / 12) });
}

function getNames(genus: FeedGenus, variety: FeedVariety | undefined, language: string) {
  const genusName = language === 'ru' ? genus.nameRu : genus.nameEn;
  const varietyName = variety ? (language === 'ru' ? variety.nameRu : variety.nameEn) : null;
  return { genusName, varietyName };
}

// Original card shell is kept (white tile, edge-to-edge photos);
// everything inside follows the redesign (header, chip, actions, text)
// Soft diffuse shadow instead of a solid border (dark: faint ring, shadows don't read on dark)
const postCardClass =
  'relative overflow-hidden rounded-2xl bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_28px_-14px_rgba(0,0,0,0.14)] dark:shadow-none dark:ring-1 dark:ring-white/[0.08]';

const iconButtonClass =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]';

function BookmarkButton({
  isBookmarked,
  onToggle,
  t,
}: {
  isBookmarked: boolean;
  onToggle: () => void;
  t: any;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={iconButtonClass}
      aria-label={isBookmarked ? t('bookmark.remove') : t('bookmark.add')}
      title={isBookmarked ? t('bookmark.remove') : t('bookmark.add')}
      aria-pressed={isBookmarked}
    >
      <Bookmark className={cn('h-4 w-4', isBookmarked && 'fill-primary text-primary')} strokeWidth={1.75} />
    </button>
  );
}

// Post header: avatar, author, "what happened · when" (+ quiet "new" mark), actions on the right
function PostHeader({
  item,
  action,
  isNew,
  t,
  actions,
}: {
  item: FeedItem;
  action: string;
  isNew: boolean;
  t: any;
  actions?: React.ReactNode;
}) {
  const format = useFormatter();
  const avatarUrl = getFeedAvatarUrl(item.user.avatar);
  const fullDate = format.dateTime(new Date(item.createdAt), { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex items-center gap-3 px-4 pt-4">
      <Link href={`/profile/${item.user._id}`} onClick={(e) => e.stopPropagation()} className="shrink-0 transition-opacity hover:opacity-80">
        <ProfileAvatar src={avatarUrl} name={item.user.name} size={40} />
      </Link>
      <div className="min-w-0 flex-1">
        <Link
          href={`/profile/${item.user._id}`}
          onClick={(e) => e.stopPropagation()}
          className="block truncate text-[15px] font-medium text-foreground transition-colors hover:text-foreground/70"
        >
          {item.user.name}
        </Link>
        <p className="flex items-center gap-1 truncate text-[13px] text-muted-foreground">
          <span className="truncate">{action}</span>
          <span aria-hidden>·</span>
          <time dateTime={item.createdAt} title={fullDate} className="shrink-0">
            {formatTimeAgo(item.createdAt, t)}
          </time>
          {isNew && (
            <span className="ml-1 inline-flex shrink-0 items-center gap-1 text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              {t('badges.new')}
            </span>
          )}
        </p>
      </div>
      {actions && <div className="-mr-1.5 flex shrink-0 items-center">{actions}</div>}
    </div>
  );
}

// Green chip with the plant name — leads to the plant page
function PlantChip({ href, genusName, varietyName, onClick }: { href: string; genusName: string; varietyName: string | null; onClick: () => void }) {
  return (
    <div className="px-4 pb-3 pt-3">
      <Link
        href={href}
        onClick={onClick}
        className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full bg-primary/10 px-3 text-[14px] text-primary transition-colors hover:bg-primary/15 dark:bg-primary/15 dark:hover:bg-primary/20"
      >
        <Leaf className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span className="truncate">
          {genusName}
          {varietyName ? ` · ${varietyName}` : ''}
        </span>
      </Link>
    </div>
  );
}

function PlantFeedCard({
  item,
  isNew,
  language,
  t,
  onBookmarkToggle,
}: {
  item: FeedPlantItem;
  isNew: boolean;
  language: string;
  t: any;
  onBookmarkToggle?: () => void;
}) {
  const photoUrl = getFeedPlantPhotoUrl(item.plant.photo);
  const { genusName, varietyName } = getNames(item.plant.genusId, item.plant.varietyId, language);
  const [galleryOpen, setGalleryOpen] = useState(false);

  return (
    <article className={postCardClass}>
      <PostHeader
        item={item}
        action={t('plantAction')}
        isNew={isNew}
        t={t}
        actions={
          !item.isOwnItem && onBookmarkToggle ? (
            <>
              <BookmarkButton isBookmarked={item.isBookmarked} onToggle={onBookmarkToggle} t={t} />
              <PlantCardMenu item={item} />
            </>
          ) : undefined
        }
      />

      <PlantChip
        href={`/profile/${item.user._id}/plants/${item.plant._id}`}
        genusName={genusName}
        varietyName={varietyName}
        onClick={() => trackEvent('feed_card_clicked', { type: 'plant' })}
      />

      {/* Full-width image — opens gallery (kept as in the original card) */}
      {photoUrl && (
        <button onClick={() => setGalleryOpen(true)} className="block w-full aspect-[4/3] overflow-hidden">
          <img
            src={photoUrl}
            alt={genusName}
            className="w-full h-full object-cover transition-transform duration-200 hover:scale-105"
          />
        </button>
      )}

      {item.plant.description ? (
        <p className="whitespace-pre-wrap break-words px-4 pb-4 pt-3 text-[15px] leading-relaxed">{item.plant.description}</p>
      ) : (
        !photoUrl && <div className="pb-1" />
      )}

      {galleryOpen && photoUrl && (
        <PhotoGallery photos={[photoUrl]} initialIndex={0} onClose={() => setGalleryOpen(false)} />
      )}
    </article>
  );
}

function HistoryFeedCard({
  item,
  isNew,
  language,
  t,
  onBookmarkToggle,
}: {
  item: FeedHistoryItem;
  isNew: boolean;
  language: string;
  t: any;
  onBookmarkToggle?: () => void;
}) {
  const { genusName, varietyName } = getNames(item.plantMeta.genusId, item.plantMeta.varietyId, language);
  const photos = item.historyEntry.photos;
  const photoUrls = photos.map((p) => getFeedHistoryPhotoUrl(p)!);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);

  const gridClass = photos.length === 1 ? 'grid-cols-1' : photos.length === 2 ? 'grid-cols-2' : 'grid-cols-3';

  return (
    <article className={postCardClass}>
      <PostHeader
        item={item}
        action={t('historyAction')}
        isNew={isNew}
        t={t}
        actions={
          !item.isOwnItem && onBookmarkToggle ? (
            <BookmarkButton isBookmarked={item.isBookmarked} onToggle={onBookmarkToggle} t={t} />
          ) : undefined
        }
      />

      <PlantChip
        href={`/profile/${item.user._id}/plants/${item.plantMeta._id}`}
        genusName={genusName}
        varietyName={varietyName}
        onClick={() => trackEvent('feed_card_clicked', { type: 'plant_history' })}
      />

      {item.historyEntry.comment && (
        <p className="whitespace-pre-wrap break-words px-4 pb-4 text-[15px] leading-relaxed">{item.historyEntry.comment}</p>
      )}

      {/* Photos — edge-to-edge grid as in the original card */}
      {photos.length > 0 && (
        <div className={`grid gap-0.5 ${gridClass}`}>
          {photos.slice(0, 3).map((photo, index) => (
            <button
              key={photo}
              onClick={() => setSelectedPhotoIndex(index)}
              className="relative aspect-square overflow-hidden bg-muted block"
            >
              <img
                src={getFeedHistoryPhotoUrl(photo)!}
                alt={t('photoAlt', { number: index + 1 })}
                className="w-full h-full object-cover transition-transform duration-200 hover:scale-105"
              />
              {index === 2 && photos.length > 3 && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <span className="text-white font-semibold text-xl">+{photos.length - 3}</span>
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {!item.historyEntry.comment && photos.length === 0 && <div className="pb-1" />}

      {selectedPhotoIndex !== null && (
        <PhotoGallery photos={photoUrls} initialIndex={selectedPhotoIndex} onClose={() => setSelectedPhotoIndex(null)} />
      )}
    </article>
  );
}

interface FeedCardProps {
  item: FeedItem;
  isNew: boolean;
  language: string;
  onBookmarkToggle?: () => void;
}

export function FeedCard({ item, isNew, language, onBookmarkToggle }: FeedCardProps) {
  const t = useTranslations('FeedCard');

  if (item.type === 'plant') {
    return (
      <PlantFeedCard
        item={item}
        isNew={isNew}
        language={language}
        t={t}
        onBookmarkToggle={onBookmarkToggle}
      />
    );
  }
  return (
    <HistoryFeedCard
      item={item}
      isNew={isNew}
      language={language}
      t={t}
      onBookmarkToggle={onBookmarkToggle}
    />
  );
}
