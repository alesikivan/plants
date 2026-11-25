'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useAuthStore } from '@/lib/store/authStore';
import { Logo } from '@/components/logo';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { LayoutDashboard, Settings, Layers, Users, User, Leaf, Rss } from 'lucide-react';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { getAvatarUrl } from '@/lib/api/users';
import { Button } from '@/components/ui/button';
import type { AppLocale } from '@/i18n/routing';
import { trackEvent } from '@/lib/analytics';
import { TelegramCommunityBanner } from '@/components/telegram/TelegramCommunityBanner';
import { TelegramTopBar } from '@/components/telegram/TelegramTopBar';

export default function ProtectedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useTranslations('Navigation');
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const fetchUser = useAuthStore((state) => state.fetchUser);
  const initialized = useAuthStore((state) => state.initialized);
  const isPublicProfilePage = pathname?.startsWith('/profile/') || pathname?.includes('/profile/');
  const showGuestLanguageSwitcher = isPublicProfilePage && !user;
  const logoHref = isPublicProfilePage && !user ? '/' : '/dashboard';

  useEffect(() => {
    if (!initialized) {
      fetchUser();
    }
  }, [fetchUser, initialized]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TelegramTopBar />
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex h-14 items-center justify-between gap-3">
            <div className="flex items-center gap-6">
              <Link href={logoHref} className="group flex shrink-0 items-center gap-2">
                <Logo
                  size="sm"
                  className="h-7 w-7 transition-transform duration-300 group-hover:-rotate-6 dark:invert"
                />
                <span className="text-[15px] font-semibold tracking-tight">PlantSheep</span>
              </Link>

              {user && (
                <nav className="hidden md:flex items-center gap-0.5">
                  {[
                    { href: '/dashboard', icon: LayoutDashboard, label: t('dashboard'), event: 'dashboard' },
                    { href: '/plants', icon: Leaf, label: t('myPlants'), event: 'plants' },
                    { href: '/shelves', icon: Layers, label: t('shelves'), event: 'shelves' },
                    { href: '/feed', icon: Rss, label: t('feed'), event: 'feed' },
                    { href: '/users', icon: Users, label: t('users'), event: 'users' },
                    ...(user.role === 'admin' ? [{ href: '/admin/info', icon: Settings, label: t('admin'), event: 'admin' }] : []),
                  ].map(({ href, icon: Icon, label, event }) => {
                    const normalizedPath = pathname?.replace(`/${locale}`, '') || '/';
                    const isActive = normalizedPath === href || normalizedPath?.startsWith(`${href}/`);
                    return (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => trackEvent('nav_clicked', { item: event, device: 'desktop' })}
                        className={`flex h-8 items-center gap-2 rounded-lg px-3 text-sm transition-colors ${
                          isActive
                            ? 'bg-muted font-medium text-foreground dark:bg-white/[0.08]'
                            : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground dark:hover:bg-white/[0.05]'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${isActive ? 'text-primary' : ''}`}
                          strokeWidth={isActive ? 2 : 1.75}
                        />
                        <span className={isActive ? '' : 'max-[1299px]:hidden'}>{label}</span>
                      </Link>
                    );
                  })}
                </nav>
              )}
            </div>

            {user && (
              <>
                <div className="flex items-center gap-2">
                  <NotificationBell />
                  <LanguageSwitcher locale={locale} />

                  <Link
                    href="/profile"
                    onClick={() => trackEvent('nav_clicked', { item: 'profile', device: 'desktop' })}
                    className="hidden lg:flex items-center gap-2.5 rounded-lg py-1 pl-2.5 pr-1 transition-colors hover:bg-muted/60 dark:hover:bg-white/[0.05]"
                  >
                    <div className="flex flex-col items-end">
                      <p className="text-sm font-medium text-foreground">{user.name}</p>
                      {/* <p className="text-xs text-muted-foreground">{user.email}</p> */}
                    </div>
                    <div className="w-7 h-7 rounded-full overflow-hidden bg-muted flex items-center justify-center shrink-0">
                      {user.avatar ? (
                        <Image
                          src={getAvatarUrl(user.avatar)!}
                          alt={user.name}
                          width={28}
                          height={28}
                          className="w-full h-full object-cover"
                          unoptimized
                        />
                      ) : (
                        <User className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                  </Link>

                  <Link
                    href="/profile"
                    onClick={() => trackEvent('nav_clicked', { item: 'profile', device: 'mobile' })}
                    className="lg:hidden flex items-center justify-center w-8 h-8 rounded-full overflow-hidden bg-muted hover:opacity-80 transition-opacity shrink-0"
                  >
                    {user.avatar ? (
                      <Image
                        src={getAvatarUrl(user.avatar)!}
                        alt={user.name}
                        width={32}
                        height={32}
                        className="w-full h-full object-cover"
                        unoptimized
                      />
                    ) : (
                      <User className="w-4 h-4 text-muted-foreground" />
                    )}
                  </Link>
                </div>
              </>
            )}

            {showGuestLanguageSwitcher && (
              <LanguageSwitcher locale={locale} />
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 lg:px-8 py-2 pb-24 md:pb-8">
        {user && <TelegramCommunityBanner />}
        {children}
      </main>

      <footer className="mb-20 mt-16 w-full border-t border-border/60 md:mb-0">
        <div className="container mx-auto px-4 py-6 lg:px-8">
          {/* Phone: question and link on their own lines so the link never breaks mid-phrase */}
          <p className="flex flex-col items-center gap-1 text-center text-sm text-muted-foreground sm:block">
            <span>{t('help')}</span>{' '}
            <a
              href="mailto:grushevskayyy7@gmail.com"
              className="whitespace-nowrap text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground"
            >
              {t('helpEmail')}
            </a>
          </p>
        </div>
      </footer>

      {user && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-border/60 bg-background/90 backdrop-blur-xl safe-area-bottom">
          <div className="flex items-center justify-around px-2 pt-1 pb-2">
            {[
              { href: '/dashboard', icon: LayoutDashboard, label: t('dashboard'), event: 'dashboard' },
              { href: '/plants', icon: Leaf, label: t('plants'), event: 'plants' },
              { href: '/feed', icon: Rss, label: t('feed'), event: 'feed' },
              { href: '/shelves', icon: Layers, label: t('shelves'), event: 'shelves' },
              { href: '/users', icon: Users, label: t('mobile.users'), event: 'users' },
            ].map(({ href, icon: Icon, label, event }) => {
              const normalizedPath = pathname?.replace(`/${locale}`, '') || '/';
              const isActive = normalizedPath === href || normalizedPath?.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => trackEvent('nav_clicked', { item: event, device: 'mobile' })}
                  className="flex select-none flex-col items-center gap-1 min-w-[4rem] py-1.5 transition-colors"
                >
                  <div
                    className={`relative flex items-center justify-center w-14 h-8 rounded-xl transition-colors duration-200 ${
                      isActive ? 'bg-muted dark:bg-white/[0.08]' : 'bg-transparent'
                    }`}
                  >
                    <Icon
                      className={`w-[1.3rem] h-[1.3rem] transition-colors duration-200 ${
                        isActive ? 'text-primary stroke-[2]' : 'text-muted-foreground stroke-[1.75]'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[0.688rem] leading-tight select-none transition-colors duration-300 ${
                      isActive ? 'text-foreground font-medium' : 'text-muted-foreground'
                    }`}
                  >
                    {label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
