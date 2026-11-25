'use client';

import Image from 'next/image';
import { AuthPageHeader } from '@/components/auth/AuthPageHeader';
import { authTitleClass } from '@/components/auth/auth-styles';
import type { AppLocale } from '@/i18n/routing';

interface AuthScreenProps {
  locale: AppLocale;
  backHref?: string;
  backLabel?: string;
  /** Shown above the title; defaults to the PlantSheep logo */
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
}

// Shared frame of the redesigned auth pages: header chips, icon, serif title, content column
export function AuthScreen({ locale, backHref, backLabel, icon, title, description, children }: AuthScreenProps) {
  return (
    <div className="flex min-h-screen justify-center bg-background px-4 py-6 sm:items-center">
      <div className="w-full max-w-[360px] space-y-10">
        {backHref && backLabel ? (
          <AuthPageHeader locale={locale} backHref={backHref} backLabel={backLabel} />
        ) : null}

        <div className="space-y-8">
          <div className="space-y-5 text-center">
            {icon ?? <Image src="/logo.svg" alt="PlantSheep" width={36} height={36} className="mx-auto dark:invert" />}
            <div className="space-y-1.5">
              <h1 className={authTitleClass}>{title}</h1>
              {description ? <p className="text-[15px] text-muted-foreground">{description}</p> : null}
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
