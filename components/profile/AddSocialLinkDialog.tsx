'use client';

import { useState } from 'react';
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
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  softDialogContentClass,
  softDialogFooterClass,
  softDialogHeaderClass,
  softDialogTitleClass,
  softLabelClass,
} from '@/components/ui/soft-styles';
import { SOCIAL_ICONS, SOCIAL_TYPES } from './social-icons';

interface AddSocialLinkDialogProps {
  existingTypes: string[];
  onAdd: (link: SocialLink) => void;
}

// Trigger is a row at the bottom of the contacts group; the dialog picks a type with chips, then the value
export function AddSocialLinkDialog({ existingTypes, onAdd }: AddSocialLinkDialogProps) {
  const t = useTranslations('AddSocialLinkDialog');
  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState<string>('');
  const [value, setValue] = useState('');

  const availableTypes = SOCIAL_TYPES.filter((v) => !existingTypes.includes(v));
  const canAdd = !!type && !!value.trim();

  const reset = () => { setType(''); setValue(''); };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) reset();
  };

  const handleAdd = () => {
    if (!canAdd) return;
    onAdd({ type, value: value.trim(), isPublic: true });
    handleOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <button
        type="button"
        onClick={() => { if (availableTypes.length === 1) setType(availableTypes[0]); setIsOpen(true); }}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[15px] text-foreground/80 transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.04]"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-background dark:bg-white/[0.08]">
          <Plus className="h-4 w-4" />
        </span>
        {t('trigger')}
      </button>

      <DialogContent className={softDialogContentClass} aria-describedby={undefined} onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader className={softDialogHeaderClass}>
          <DialogTitle className={softDialogTitleClass}>{t('title')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={(e) => { e.preventDefault(); handleAdd(); }} className="space-y-5">
          <div className="space-y-2">
            <p className={softLabelClass}>{t('typeLabel')}</p>
            <div className="grid grid-cols-2 gap-2">
              {availableTypes.map((option) => {
                const Icon = SOCIAL_ICONS[option];
                const active = type === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setType(option)}
                    aria-pressed={active}
                    className={cn(
                      'flex h-11 items-center gap-2.5 rounded-[10px] border px-3.5 text-[15px] transition-colors',
                      active
                        ? 'border-foreground/20 bg-background dark:border-white/20 dark:bg-white/[0.08]'
                        : 'border-transparent bg-muted text-foreground/80 hover:bg-accent dark:bg-white/[0.06] dark:hover:bg-white/10',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    {t(`types.${option}`)}
                  </button>
                );
              })}
            </div>
          </div>

          {type && (
            <div className="space-y-2">
              <label htmlFor="social-value" className={softLabelClass}>{t('valueLabel')}</label>
              <Input
                id="social-value"
                variant="soft"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={t(`placeholders.${type}`)}
                autoComplete="off"
                autoFocus
              />
            </div>
          )}

          <DialogFooter className={softDialogFooterClass}>
            <Button
              type="submit"
              variant={canAdd ? 'flat' : 'flat-muted'}
              size="field"
              disabled={!canAdd}
              className={cn('w-full', !canAdd && 'disabled:opacity-100')}
            >
              {t('addButton')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
