'use client';

import { useState } from 'react';
import { authApi } from '@/lib/api/auth';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MailCheck } from 'lucide-react';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { authIconClass, authLinkClass } from '@/components/auth/auth-styles';
import { Link } from '@/i18n/navigation';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@/i18n/routing';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

export default function ForgotPasswordPage() {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('ForgotPasswordPage');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await authApi.forgotPassword(email);
    } catch {
      // Silently ignore — always show "check email" to prevent enumeration
    } finally {
      setIsLoading(false);
      setSent(true);
      trackEvent('password_reset_requested');
    }
  };

  return (
    <AuthScreen
      locale={locale}
      icon={sent ? <MailCheck className={cn(authIconClass, 'text-foreground/80')} strokeWidth={1.5} /> : undefined}
      title={sent ? t('titleSent') : t('titleInitial')}
      description={sent ? t('descriptionSent') : t('descriptionInitial')}
    >
      {!sent ? (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="email" className="sr-only">
              {t('fields.email.label')}
            </Label>
            <Input
              id="email"
              type="email"
              variant="soft"
              placeholder={t('fields.email.placeholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>
          <Button
            type="submit"
            className="w-full"
            variant={email.trim() ? 'flat' : 'flat-muted'}
            size="field"
            disabled={isLoading}
          >
            {isLoading ? t('submit.loading') : t('submit.default')}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {t('rememberPrompt')}{' '}
            <Link href="/login" className={authLinkClass}>
              {t('loginLink')}
            </Link>
          </p>
        </form>
      ) : (
        <Link href="/login" className={cn(buttonVariants({ variant: 'flat', size: 'field' }), 'w-full')}>
          {t('backToLogin')}
        </Link>
      )}
    </AuthScreen>
  );
}
