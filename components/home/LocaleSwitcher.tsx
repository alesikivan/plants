'use client';

import {useEffect, useState, useTransition} from 'react';
import {useRouter} from '@/i18n/navigation';
import type {AppLocale} from '@/i18n/routing';
import {useAuthStore} from '@/lib/store/authStore';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const options: Array<{label: string; shortLabel: string; locale: AppLocale}> = [
  {label: 'English', shortLabel: 'EN', locale: 'en'},
  {label: 'Русский', shortLabel: 'RU', locale: 'ru'},
];

export function LocaleSwitcher({locale}: {locale: AppLocale}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const updateProfile = useAuthStore((state) => state.updateProfile);

  useEffect(() => {
    if (open) {
      document.body.setAttribute('data-locale-select-open', 'true');
      return () => {
        document.body.removeAttribute('data-locale-select-open');
      };
    }

    document.body.removeAttribute('data-locale-select-open');
  }, [open]);

  return (
    <Select
      open={open}
      onOpenChange={setOpen}
      value={locale}
      disabled={isPending}
      onValueChange={(nextLocale) => {
        startTransition(async () => {
          // Update user preferred language based on selected locale
          const preferredLanguage = nextLocale === 'ru' ? 'ru' : 'en';
          await updateProfile({ preferredLanguage }).catch(() => {});

          // Change application locale
          router.replace('/', {locale: nextLocale as AppLocale});
        });
      }}
    >
      <SelectTrigger
        className={cn(buttonVariants({ variant: 'soft', size: 'chip' }), 'w-auto gap-1 border-0 shadow-none')}
      >
        <SelectValue>{options.find((option) => option.locale === locale)?.shortLabel}</SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        {options.map((option) => (
          <SelectItem key={option.locale} value={option.locale}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
