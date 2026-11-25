'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { buttonVariants } from '@/components/ui/button';
import { CircleCheck, CircleAlert, Loader2 } from 'lucide-react';
import apiClient from '@/lib/api/client';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { authIconClass } from '@/components/auth/auth-styles';
import { Link } from '@/i18n/navigation';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@/i18n/routing';
import { cn } from '@/lib/utils';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const locale = useLocale() as AppLocale;
  const t = useTranslations('VerifyEmailPage');
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      return;
    }

    apiClient.get(`/auth/verify-email?token=${token}`)
      .then(() => setStatus('success'))
      .catch(() => setStatus('error'));
  }, [token]);

  const icon = {
    loading: <Loader2 className={cn(authIconClass, 'animate-spin text-muted-foreground')} strokeWidth={1.5} />,
    success: <CircleCheck className={cn(authIconClass, 'text-primary')} strokeWidth={1.5} />,
    error: <CircleAlert className={cn(authIconClass, 'text-destructive/80')} strokeWidth={1.5} />,
  }[status];

  return (
    <AuthScreen
      locale={locale}
      backHref="/login"
      backLabel={t('backLabel')}
      icon={icon}
      title={t(`${status}.title`)}
      description={t(`${status}.description`)}
    >
      {status !== 'loading' && (
        <Link
          href="/login"
          className={cn(buttonVariants({ variant: status === 'success' ? 'flat' : 'soft', size: 'field' }), 'w-full')}
        >
          {t('button')}
        </Link>
      )}
    </AuthScreen>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailContent />
    </Suspense>
  );
}
