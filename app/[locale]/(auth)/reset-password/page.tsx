'use client';

import { Suspense } from 'react';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { authApi } from '@/lib/api/auth';
import { Button, buttonVariants } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CircleCheck, CircleAlert } from 'lucide-react';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { authIconClass, authNoticeClass } from '@/components/auth/auth-styles';
import { Link } from '@/i18n/navigation';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@/i18n/routing';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const locale = useLocale() as AppLocale;
  const t = useTranslations('ResetPasswordPage');
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  // Button turns fully green once every field has a value
  const isFilled = [password, confirmPassword].every((value) => value.trim() !== '');

  useEffect(() => {
    if (!token) {
      setError('no-token');
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (password.length < 6) {
      setValidationError(t('validationErrors.passwordMinLength'));
      return;
    }
    if (password !== confirmPassword) {
      setValidationError(t('validationErrors.passwordMismatch'));
      return;
    }

    setIsLoading(true);
    try {
      await authApi.resetPassword(token!, password);
      setSuccess(true);
      trackEvent('password_reset_success');
    } catch {
      setError('invalid-token');
      trackEvent('password_reset_failed', { reason: 'invalid_token' });
    } finally {
      setIsLoading(false);
    }
  };

  if (error === 'no-token' || error === 'invalid-token') {
    return (
      <AuthScreen
        locale={locale}
        backHref="/login"
        backLabel={t('backLogin')}
        icon={<CircleAlert className={cn(authIconClass, 'text-destructive/80')} strokeWidth={1.5} />}
        title={t('titleInvalidLink')}
        description={t('descriptionInvalidLink')}
      >
        <Link href="/forgot-password" className={cn(buttonVariants({ variant: 'flat', size: 'field' }), 'w-full')}>
          {t('requestNewLink')}
        </Link>
      </AuthScreen>
    );
  }

  if (success) {
    return (
      <AuthScreen
        locale={locale}
        backHref="/login"
        backLabel={t('backLogin')}
        icon={<CircleCheck className={cn(authIconClass, 'text-primary')} strokeWidth={1.5} />}
        title={t('titleSuccess')}
        description={t('descriptionSuccess')}
      >
        <Link href="/login" className={cn(buttonVariants({ variant: 'flat', size: 'field' }), 'w-full')}>
          {t('signIn')}
        </Link>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      locale={locale}
      backHref="/login"
      backLabel={t('backLogin')}
      title={t('titleForm')}
      description={t('descriptionForm')}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {validationError && (
          <Alert className={cn(authNoticeClass, 'bg-destructive/10 text-destructive')}>
            <AlertDescription>{validationError}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-3">
          <div>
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
              minLength={6}
            />
          </div>
          <div>
            <Label htmlFor="confirmPassword" className="sr-only">
              {t('fields.confirmPassword.label')}
            </Label>
            <PasswordInput
              id="confirmPassword"
              variant="soft"
              placeholder={t('fields.confirmPassword.placeholder')}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>
        </div>

        <Button
          type="submit"
          className="w-full"
          variant={isFilled ? 'flat' : 'flat-muted'}
          size="field"
          disabled={isLoading}
        >
          {isLoading ? t('submit.loading') : t('submit.default')}
        </Button>
      </form>
    </AuthScreen>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordContent />
    </Suspense>
  );
}
