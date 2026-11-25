'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useAuthStore } from '@/lib/store/authStore';
import { showErrorToast } from '@/lib/api/error-handler';
import { ErrorType } from '@/lib/api/errors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import { MailCheck } from 'lucide-react';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { authIconClass, authLinkClass } from '@/components/auth/auth-styles';
import { cn } from '@/lib/utils';
import { Link } from '@/i18n/navigation';
import { useLocale } from 'next-intl';
import type { AppLocale } from '@/i18n/routing';
import { trackEvent } from '@/lib/analytics';

export default function RegisterPage() {
  const t = useTranslations('RegisterPage');
  const locale = useLocale() as AppLocale;
  const register = useAuthStore((state) => state.register);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [sentEmail, setSentEmail] = useState('');
  // Button turns fully green once every field has a value
  const isFilled = [name, email, password, confirmPassword].every((value) => value.trim() !== '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      showErrorToast({
        type: ErrorType.VALIDATION,
        message: t('errors.passwordMismatch'),
      });
      return;
    }

    if (password.length < 6) {
      showErrorToast({
        type: ErrorType.VALIDATION,
        message: t('errors.passwordMinLength'),
      });
      return;
    }

    setIsLoading(true);

    try {
      const result = await register({ name, email, password, preferredLanguage: locale });
      if (result?.requiresVerification) {
        setSentEmail(email);
        setVerificationSent(true);
        trackEvent('user_registered', { locale });
      }
    } catch (err) {
      // Ошибки обрабатываются автоматически через axios interceptor
    } finally {
      setIsLoading(false);
    }
  };

  if (verificationSent) {
    return (
      <AuthScreen
        locale={locale}
        backHref="/"
        backLabel={t('backHome')}
        icon={<MailCheck className={cn(authIconClass, 'text-foreground/80')} strokeWidth={1.5} />}
        title={t('verification.title')}
        description={t.rich('verification.description', {
          email: () => <span className="font-medium text-foreground">{sentEmail}</span>,
        })}
      >
        <p className="text-center text-sm text-muted-foreground">
          {t('verification.hint')}{' '}
          <Link href="/login" className={authLinkClass}>
            {t('verification.loginLink')}
          </Link>
          {t('verification.loginSuffix')}
        </p>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      locale={locale}
      backHref="/"
      backLabel={t('backHome')}
      title={t('title')}
      description={t('description')}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-3">
          <div>
            <Label htmlFor="name" className="sr-only">
              {t('fields.name.label')}
            </Label>
            <Input
              id="name"
              type="text"
              variant="soft"
              placeholder={t('fields.name.placeholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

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
            {t('loginPrompt')}{' '}
            <Link href="/login" className={authLinkClass}>
              {t('loginLink')}
            </Link>
          </p>
        </div>
      </form>
    </AuthScreen>
  );
}
