'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowRight, Leaf, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DiscoverBannerBaseProps {
  /** Message namespace with title / description / buttonText */
  namespace: 'DiscoverBanner' | 'ShelfDiscoverBanner' | 'WishlistDiscoverBanner';
  icon: LucideIcon;
}

// Guest call-to-action (redesign): calm gray panel, serif title, one green button + quiet sign-in link
export function DiscoverBannerBase({ namespace, icon: Icon }: DiscoverBannerBaseProps) {
  const t = useTranslations(namespace);
  const common = useTranslations('DiscoverBanner');

  return (
    <div className="flex flex-col gap-5 rounded-2xl bg-surface p-6 sm:flex-row sm:items-center sm:gap-6 sm:p-7">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary dark:bg-primary/20">
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="font-serif text-xl font-normal leading-snug tracking-tight sm:text-[22px]">{t('title')}</h3>
        <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{t('description')}</p>
      </div>

      <div className="flex shrink-0 flex-col items-start gap-2.5 sm:items-end">
        <Button variant="flat" size="field" asChild className="group gap-1.5">
          <Link href="/register">
            {t('buttonText')}
            <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </Button>
        <p className="text-[13px] text-muted-foreground">
          {common('haveAccount')}{' '}
          <Link href="/login" className="text-foreground underline decoration-foreground/25 underline-offset-4 transition-colors hover:decoration-foreground/60">
            {common('login')}
          </Link>
        </p>
      </div>
    </div>
  );
}

export function DiscoverBanner() {
  return <DiscoverBannerBase namespace="DiscoverBanner" icon={Leaf} />;
}
