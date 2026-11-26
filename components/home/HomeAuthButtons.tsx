'use client';

import {useTranslations} from 'next-intl';
import { useAuthStore } from '@/lib/store/authStore';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import {Link} from '@/i18n/navigation';

type Variant = 'nav' | 'hero' | 'final';

// Arrow that nudges right when its button is hovered
const nudgeArrow = <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" />;

export function HomeAuthButtons({ variant }: { variant: Variant }) {
  const t = useTranslations('HomeAuthButtons');
  const user = useAuthStore((state) => state.user);

  if (variant === 'nav') {
    if (user) {
      return (
        <Button asChild variant="flat" size="chip">
          <Link href="/feed">{t('openDashboard')}</Link>
        </Button>
      );
    }
    return (
      <>
        <Button asChild variant="soft" size="chip">
          <Link href="/login">{t('login')}</Link>
        </Button>
        <Button asChild variant="flat" size="chip">
          <Link href="/register">{t('headerStartFree')}</Link>
        </Button>
      </>
    );
  }

  // `final` sits on the green CTA panel: white primary button, translucent secondary
  const onBrand = variant === 'final';
  const primaryClass = onBrand ? 'group bg-background text-foreground hover:bg-background/90' : 'group';
  const secondaryClass = onBrand ? 'bg-white/15 text-primary-foreground hover:bg-white/25 hover:text-primary-foreground dark:bg-white/15' : undefined;

  if (user) {
    return (
      <Button asChild variant="flat" size="field-lg" className={primaryClass}>
        <Link href="/feed">
          {t('openDashboard')}
          {nudgeArrow}
        </Link>
      </Button>
    );
  }

  return (
    <>
      <Button asChild variant="flat" size="field-lg" className={primaryClass}>
        <Link href="/register">
          {variant === 'hero' ? t('startFree') : t('createAccount')}
          {nudgeArrow}
        </Link>
      </Button>
      <Button asChild variant="soft" size="field-lg" className={secondaryClass}>
        <Link href="/login">{variant === 'hero' ? t('alreadyHaveAccount') : t('login')}</Link>
      </Button>
    </>
  );
}
