'use client';

import { useState, useEffect } from 'react';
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
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/lib/store/authStore';
import { trackEvent } from '@/lib/analytics';
import {
  softDialogContentClass,
  softDialogDescriptionClass,
  softDialogFooterClass,
  softDialogHeaderClass,
  softDialogTitleClass,
} from '@/components/ui/soft-styles';

interface EditNameModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentName: string;
}

export function EditNameModal({ open, onOpenChange, currentName }: EditNameModalProps) {
  const t = useTranslations('ProfilePage');
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const [nameInput, setNameInput] = useState('');
  const [nameError, setNameError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setNameInput(currentName);
      setNameError('');
    }
  }, [open, currentName]);

  const trimmed = nameInput.trim();
  // Button turns solid only when there is something valid to save
  const canSave = trimmed.length >= 5 && trimmed.length <= 17 && trimmed !== currentName;

  const handleSave = async () => {
    if (trimmed.length < 5) { setNameError(t('name.minLength')); return; }
    if (trimmed.length > 17) { setNameError(t('name.maxLength')); return; }
    if (trimmed === currentName) { onOpenChange(false); return; }
    setIsSaving(true);
    setNameError('');
    try {
      await updateProfile({ name: trimmed });
      trackEvent('profile_name_changed');
      toast.success(t('name.successToast'));
      onOpenChange(false);
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 409) {
        setNameError(t('name.errorTaken'));
      } else {
        toast.error(t('name.errorToast'));
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={softDialogContentClass}>
        <DialogHeader className={softDialogHeaderClass}>
          <DialogTitle className={softDialogTitleClass}>{t('name.modalTitle')}</DialogTitle>
          <DialogDescription className={softDialogDescriptionClass}>{t('name.modalDescription')}</DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => { e.preventDefault(); handleSave(); }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Input
              id="name-input"
              variant="soft"
              value={nameInput}
              onChange={(e) => { setNameInput(e.target.value); setNameError(''); }}
              placeholder={t('name.placeholder')}
              aria-label={t('name.label')}
              maxLength={17}
              disabled={isSaving}
              autoFocus
              autoComplete="off"
            />
            <p className={nameError ? 'text-[13px] text-destructive' : 'text-[13px] text-muted-foreground'}>
              {nameError || t('name.hint')}
            </p>
          </div>

          <DialogFooter className={softDialogFooterClass}>
            <Button
              type="submit"
              variant={canSave ? 'flat' : 'flat-muted'}
              size="field"
              disabled={isSaving}
              className="w-full"
            >
              {isSaving && <Loader2 className="animate-spin" />}
              {t('name.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
