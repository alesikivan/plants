'use client';

import { useLocale, useTranslations } from 'next-intl';
import { buttonVariants } from '@/components/ui/button';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { cn } from '@/lib/utils';

export default function NotFoundPage() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('NotFoundPage');

  return (
    <AuthScreen
      locale={locale}
      icon={<p className="font-serif text-6xl font-normal text-muted-foreground/50">404</p>}
      title={t('title')}
      description={t('description')}
    >
      <Link href="/" className={cn(buttonVariants({ variant: 'flat', size: 'field' }), 'w-full')}>
        {t('home')}
      </Link>
    </AuthScreen>
  );
}
