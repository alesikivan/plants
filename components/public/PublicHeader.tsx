'use client';

import { useLocale } from 'next-intl';
import { Logo } from '@/components/logo';
import { HomeNav } from '@/components/home/HomeNav';
import { HomeAuthButtons } from '@/components/home/HomeAuthButtons';
import { LocaleSwitcher } from '@/components/home/LocaleSwitcher';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';

// Guest pages header (redesign): same nav as the landing — logo, language, sign in / start
export function PublicHeader() {
  const locale = useLocale() as AppLocale;

  return (
    <HomeNav>
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-5">
        <Link href="/" className="group flex items-center gap-2">
          <Logo size="sm" className="h-7 w-7 transition-transform duration-300 group-hover:-rotate-6 dark:invert" />
          <span className="text-[15px] font-semibold tracking-tight">PlantSheep</span>
        </Link>
        <div className="flex items-center gap-2">
          <LocaleSwitcher locale={locale} />
          <HomeAuthButtons variant="nav" />
        </div>
      </div>
    </HomeNav>
  );
}
