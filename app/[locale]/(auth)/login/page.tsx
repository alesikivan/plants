'use client';

import { Suspense } from 'react';
import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store/authStore';
import { showSuccessToast, showInfoToast } from '@/lib/api/error-handler';
import { authApi } from '@/lib/api/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ShieldX, MailWarning } from 'lucide-react';
import { AxiosError } from 'axios';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { authLinkClass, authNoticeClass } from '@/components/auth/auth-styles';
import { Link } from '@/i18n/navigation';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@/i18n/routing';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useLocale() as AppLocale;
  const t = useTranslations('LoginPage');
  const login = useAuthStore((state) => state.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [emailNotVerified, setEmailNotVerified] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendDone, setResendDone] = useState(false);
  // Button turns fully green once every field has a value
  const isFilled = [email, password].every((value) => value.trim() !== '');

  const reason = searchParams.get('reason');
  const verified = searchParams.get('verified');

  useEffect(() => {
    if (verified === 'true') {
      showSuccessToast(t('verificationMessages.verified'));
    } else if (verified === 'error') {
      showInfoToast(t('verificationMessages.verificationError'));
    }
  }, [verified, t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setEmailNotVerified(false);

    try {
      await login({ email, password });
      trackEvent('user_login_success');
      showSuccessToast(t('successMessage'));
      router.push('/feed');
    } catch (err) {
      const axiosError = err as AxiosError<any>;
      const responseData = axiosError?.response?.data;
      const code = responseData?.code ||
        (typeof responseData?.message === 'object' ? responseData?.message?.code : undefined);
      if (code === 'EMAIL_NOT_VERIFIED') {
        setEmailNotVerified(true);
        trackEvent('user_login_failed', { reason: 'email_not_verified' });
      } else {
        trackEvent('user_login_failed', { reason: 'invalid_credentials' });
      }
      // Other errors handled automatically via axios interceptor
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setResendLoading(true);
    try {
      await authApi.resendVerification(email);
      setResendDone(true);
      trackEvent('email_verification_resent');
      showSuccessToast(t('resendSuccess'));
    } catch {
      // silently fail
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <AuthScreen
      locale={locale}
      backHref="/"
      backLabel={t('backHome')}
      title={t('title')}
      description={t('description')}
    >
      {reason === 'blocked' && (
        <Alert className={cn(authNoticeClass, 'bg-destructive/10 text-destructive')}>
          <ShieldX className="h-4 w-4" />
          <AlertDescription>{t('accountBlocked')}</AlertDescription>
        </Alert>
      )}

      {emailNotVerified && (
        <Alert className={cn(authNoticeClass, 'bg-amber-500/10 text-amber-700 dark:text-amber-400')}>
          <MailWarning className="h-4 w-4" />
          <AlertDescription className="space-y-2">
            <p>{t('emailNotVerified')}</p>
            {!resendDone ? (
              <Button
                type="button"
                variant="soft"
                size="chip"
                onClick={handleResend}
                disabled={resendLoading || !email}
              >
                {resendLoading ? t('resendButtonLoading') : t('resendButton')}
              </Button>
            ) : (
              <p className="font-medium">{t('resendSuccess')}</p>
            )}
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-3">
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

          <div className="space-y-2">
            <Label htmlFor="password" className="sr-only">
              {t('fields.password.label')}
            </Label>
            <PasswordInput
              id="password"
              variant="soft"
              placeholder={t('fields.password.placeholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading}
            />
            <div className="text-right">
              <Link
                href="/forgot-password"
                className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
              >
                {t('fields.forgotPassword')}
              </Link>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Button
            type="submit"
            className="w-full"
            variant={isFilled ? 'flat' : 'flat-muted'}
            size="field"
            disabled={isLoading}
          >
            {isLoading ? t('submit.loading') : t('submit.default')}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            {t('registerPrompt')}{' '}
            <Link href="/register" className={authLinkClass}>
              {t('registerLink')}
            </Link>
          </p>
        </div>
      </form>
    </AuthScreen>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginContent />
    </Suspense>
  );
}
