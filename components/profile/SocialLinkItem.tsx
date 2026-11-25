'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { SocialLink } from '@/lib/types/user';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Check, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  softDialogContentClass,
  softDialogFooterClass,
  softDialogHeaderClass,
  softDialogTitleClass,
  softGroupClass,
  softLabelClass,
} from '@/components/ui/soft-styles';
import { SOCIAL_ICONS } from './social-icons';

interface SocialLinkItemProps {
  link: SocialLink;
  onUpdate: (updatedLink: SocialLink) => void;
  onDelete: () => void;
  isReadOnly?: boolean;
}

// Own profile: one row of the contacts group (icon, type, value, "only you" mark, edit/delete).
// Public profile: a chip; tap copies the value.
export function SocialLinkItem({ link, onUpdate, onDelete, isReadOnly = false }: SocialLinkItemProps) {
  const t = useTranslations('SocialLinkItem');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editValue, setEditValue] = useState(link.value);
  const [editIsPublic, setEditIsPublic] = useState(link.isPublic);
  const [isCopied, setIsCopied] = useState(false);
  const Icon = SOCIAL_ICONS[link.type];

  // Re-sync the form with the saved link every time the dialog opens
  useEffect(() => {
    if (isEditOpen) {
      setEditValue(link.value);
      setEditIsPublic(link.isPublic);
    }
  }, [isEditOpen, link.value, link.isPublic]);

  const canSave = !!editValue.trim() && (editValue.trim() !== link.value || editIsPublic !== link.isPublic);

  const handleSave = () => {
    if (!editValue.trim()) return;
    onUpdate({ ...link, value: editValue.trim(), isPublic: editIsPublic });
    setIsEditOpen(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link.value);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  if (isReadOnly) {
    return (
      <button
        type="button"
        onClick={handleCopy}
        title={link.value}
        className="inline-flex h-9 max-w-full items-center gap-2 rounded-full bg-muted/60 px-3.5 text-[14px] transition-colors hover:bg-muted dark:bg-white/[0.05] dark:hover:bg-white/[0.09]"
      >
        {isCopied ? (
          <Check className="h-4 w-4 shrink-0 text-primary" />
        ) : (
          Icon && <Icon className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
        )}
        <span className="truncate">{isCopied ? t('copied') : link.value}</span>
      </button>
    );
  }

  return (
    <>
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background text-foreground/70 dark:bg-white/[0.08]">
          {Icon && <Icon className="h-4 w-4" strokeWidth={1.75} />}
        </span>

        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            {t(`types.${link.type}`)}
            {!link.isPublic && (
              <span className="inline-flex items-center gap-1">
                · <EyeOff className="h-3 w-3" /> {t('onlyYou')}
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={handleCopy}
            className="block max-w-full truncate text-left text-[15px] transition-colors hover:text-foreground/70"
            title={link.value}
          >
            {isCopied ? <span className="text-primary">{t('copied')}</span> : link.value}
          </button>
        </div>

        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => setIsEditOpen(true)}
            aria-label={t('edit')}
            title={t('edit')}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-background hover:text-foreground dark:hover:bg-white/[0.08]"
          >
            <Pencil className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={t('delete')}
            title={t('delete')}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-background hover:text-destructive dark:hover:bg-white/[0.08]"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className={softDialogContentClass} aria-describedby={undefined} onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader className={softDialogHeaderClass}>
            <DialogTitle className={softDialogTitleClass}>{t(`types.${link.type}`)}</DialogTitle>
          </DialogHeader>

          <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor={`edit-value-${link.type}`} className={softLabelClass}>{t('valueLabel')}</label>
              <Input
                id={`edit-value-${link.type}`}
                variant="soft"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                placeholder={t(`placeholders.${link.type}`)}
                autoComplete="off"
              />
            </div>

            <div className={softGroupClass}>
              <label htmlFor={`edit-public-${link.type}`} className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5">
                <span className="min-w-0">
                  <span className="block text-[15px]">{t('showInProfileLabel')}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{t('showInProfileHint')}</span>
                </span>
                <Switch id={`edit-public-${link.type}`} checked={editIsPublic} onCheckedChange={setEditIsPublic} />
              </label>
            </div>

            <DialogFooter className={softDialogFooterClass}>
              <Button
                type="submit"
                variant={canSave ? 'flat' : 'flat-muted'}
                size="field"
                disabled={!canSave}
                className={cn('w-full', !canSave && 'disabled:opacity-100')}
              >
                {t('saveButton')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
