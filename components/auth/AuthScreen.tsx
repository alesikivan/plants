'use client';

import { Suspense } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { AuthLocaleSwitcher } from '@/components/auth/AuthLocaleSwitcher';
import { authTitleClass } from '@/components/auth/auth-styles';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';

interface AuthScreenProps {
  locale: AppLocale;
  /** Shown above the title; defaults to the PlantSheep logo linking home */
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
}

// Shared frame of the redesigned auth pages: language chip in the corner, icon, serif title, content column
export function AuthScreen({ locale, icon, title, description, children }: AuthScreenProps) {
  const t = useTranslations('AuthScreen');

  return (
    <div className="flex min-h-screen justify-center bg-background px-4 pb-6 pt-20 sm:items-center sm:py-6">
      <div className="fixed right-4 top-4 z-10 sm:right-6 sm:top-6">
        {/* useSearchParams inside needs a Suspense boundary for static rendering */}
        <Suspense fallback={null}>
          <AuthLocaleSwitcher locale={locale} />
        </Suspense>
      </div>

      <div className="w-full max-w-[360px] space-y-8">
        <div className="space-y-5 text-center">
          {icon ?? (
            <Link
              href="/"
              aria-label={t('homeLink')}
              className="mx-auto block w-fit rounded-lg transition-opacity hover:opacity-70"
            >
              <Image src="/logo.svg" alt="PlantSheep" width={36} height={36} className="dark:invert" />
            </Link>
          )}
          <div className="space-y-1.5">
            <h1 className={authTitleClass}>{title}</h1>
            {description ? <p className="text-[15px] text-muted-foreground">{description}</p> : null}
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}
