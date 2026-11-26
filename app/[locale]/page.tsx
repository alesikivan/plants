import { getTranslations } from 'next-intl/server';
import { Logo } from '@/components/logo';
import {
  Leaf,
  BarChart3,
  Layers,
  BookOpen,
  Camera,
  Share2,
  Globe,
  Eye,
  Link2,
  Activity,
  Users,
  Check,
  User,
  History,
} from 'lucide-react';
import Image from 'next/image';
import { HomeAuthButtons } from '@/components/home/HomeAuthButtons';
import { HomeNav } from '@/components/home/HomeNav';
import { LocaleSwitcher } from '@/components/home/LocaleSwitcher';
import { Reveal } from '@/components/home/Reveal';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';

const featureIcons = [Leaf, BarChart3, Layers, BookOpen, Camera, Share2];
const communityIcons = [Globe, Eye, Link2];
const trustStatIcons = [Leaf, Activity, BookOpen, Camera];

type TextItem = { title: string; description: string };
type StepItem = TextItem & { number: string };
type StatItem = { emoji: string; text: string };
type TrustStat = { value: string; label: string };
type MockItem = { type: 'plant' | 'history'; user: string; text: string; time: string };

// Serif display heading + small green eyebrow above it (shared by all sections)
const sectionTitleClass = 'font-serif text-[26px] font-normal leading-tight tracking-tight sm:text-3xl lg:text-4xl';
const eyebrowClass = 'text-[13px] font-medium uppercase tracking-[0.14em] text-primary';

// Card that lifts a little on hover
const cardClass =
  'group h-full rounded-2xl bg-card p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_28px_-16px_rgba(0,0,0,0.16)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_2px_4px_rgba(0,0,0,0.04),0_18px_40px_-18px_rgba(0,0,0,0.22)] dark:bg-white/[0.04] dark:shadow-none dark:ring-1 dark:ring-white/[0.06]';
const iconTileClass =
  'flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground';

const STAGGER_MS = 80;

// Hero entrance is pure CSS so the first screen never waits for JS to become visible
const heroInClass =
  'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-700 motion-safe:fill-mode-both';

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: AppLocale }>;
}) {
  const { locale } = await params;
  const t = await getTranslations('HomePage');
  const stats = t.raw('stats.items') as StatItem[];
  const trustStats = t.raw('trustStats') as TrustStat[];
  const features = t.raw('features.items') as TextItem[];
  const steps = t.raw('steps.items') as StepItem[];
  const communityItems = t.raw('community.items') as string[];
  const mockItems = t.raw('feed.mockItems') as MockItem[];

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      {/* Nav */}
      <HomeNav>
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-5">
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

      {/* ═══ Hero ═══ */}
      <section className="relative px-5 pb-16 pt-28 sm:pb-24 sm:pt-36">
        {/* Soft brand glow behind the hero */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-10 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-primary/[0.07] blur-3xl" />
        </div>

        <div className="mx-auto grid max-w-5xl items-center gap-14 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-7 text-center lg:text-left">
            <div className={heroInClass}>
              <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1.5 text-[13px] font-medium text-primary">
                <Leaf className="h-3.5 w-3.5" strokeWidth={2} />
                {t('badge')}
              </span>
            </div>
            <h1 className={`${heroInClass} font-serif text-[44px] font-normal leading-none tracking-tight motion-safe:delay-75 sm:text-6xl lg:text-7xl`}>
              <span className="text-primary">Plant</span>Sheep
            </h1>
            <p className={`${heroInClass} mx-auto max-w-xl text-lg leading-relaxed text-muted-foreground motion-safe:delay-100 lg:mx-0`}>
              {t('description')}
            </p>
            <div className={`${heroInClass} flex flex-col justify-center gap-2.5 motion-safe:delay-150 sm:flex-row lg:justify-start`}>
              <HomeAuthButtons variant="hero" />
            </div>
            {/* Quick facts */}
            <ul className={`${heroInClass} flex flex-wrap justify-center gap-2 motion-safe:delay-200 lg:justify-start`}>
              {stats.map((item) => (
                <li
                  key={item.text}
                  className="flex items-center gap-2 rounded-full bg-card px-3.5 py-1.5 text-[13px] text-muted-foreground shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-border/60 dark:bg-white/[0.04] dark:ring-white/10"
                >
                  <span aria-hidden>{item.emoji}</span>
                  {item.text}
                </li>
              ))}
            </ul>
          </div>

          <div className={`${heroInClass} motion-safe:delay-200`}>
            <Image
              src={t('heroImage')}
              alt={t('heroImageAlt')}
              width={579}
              height={1200}
              priority
              className="mx-auto h-auto w-[240px] drop-shadow-[0_24px_40px_rgba(0,0,0,0.14)] sm:w-[280px] lg:w-[300px]"
            />
          </div>
        </div>
      </section>

      {/* ═══ Trust stats ═══ */}
      <section className="px-5 pb-20 sm:pb-28">
        <Reveal className="mx-auto max-w-5xl">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-border/60 dark:bg-white/10 lg:grid-cols-4">
            {trustStats.map(({ value, label }, index) => {
              const Icon = trustStatIcons[index] ?? Leaf;
              return (
                <div key={label} className="group flex flex-col items-center gap-2 bg-surface px-4 py-8 text-center">
                  <Icon className="h-5 w-5 text-primary transition-transform duration-300 group-hover:-translate-y-0.5" strokeWidth={1.75} />
                  <p className="font-serif text-4xl leading-none tracking-tight sm:text-[44px]">{value}</p>
                  <p className="max-w-[12rem] text-[13px] leading-snug text-muted-foreground">{label}</p>
                </div>
              );
            })}
          </div>
        </Reveal>
      </section>

      {/* ═══ Features ═══ */}
      <section className="px-5 pb-20 sm:pb-28">
        <div className="mx-auto max-w-5xl space-y-10">
          <Reveal className="max-w-2xl space-y-3">
            <p className={eyebrowClass}>{t('features.eyebrow')}</p>
            <h2 className={sectionTitleClass}>{t('features.title')}</h2>
            <p className="text-[15px] leading-relaxed text-muted-foreground">{t('features.description')}</p>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = featureIcons[index] ?? Leaf;
              return (
                <Reveal key={feature.title} delay={(index % 3) * STAGGER_MS}>
                  <div className={cardClass}>
                    <div className={iconTileClass}>
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <h3 className="mt-5 text-[16px] font-medium">{feature.title}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{feature.description}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══ Steps ═══ */}
      <section className="border-y border-border/60 bg-surface/60 px-5 py-20 dark:bg-white/[0.02] sm:py-28">
        <div className="mx-auto max-w-5xl space-y-12">
          <Reveal className="space-y-3 text-center">
            <p className={eyebrowClass}>{t('steps.eyebrow')}</p>
            <h2 className={sectionTitleClass}>{t('steps.title')}</h2>
          </Reveal>
          <ol className="relative grid gap-6 md:grid-cols-3">
            {/* Thin line connecting the steps on desktop */}
            <div aria-hidden className="absolute left-[16%] right-[16%] top-7 hidden h-px bg-border md:block" />
            {steps.map((step, index) => (
              <Reveal as="li" key={step.title} delay={index * STAGGER_MS * 1.5} className="group relative text-center">
                <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-background font-serif text-xl text-primary ring-1 ring-border transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground group-hover:ring-primary dark:bg-neutral-900">
                  {step.number}
                </span>
                <h3 className="mt-5 text-[16px] font-medium">{step.title}</h3>
                <p className="mx-auto mt-1.5 max-w-xs text-[15px] leading-relaxed text-muted-foreground">{step.description}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ═══ Community ═══ */}
      <section className="px-5 py-20 sm:py-28">
        <div className="mx-auto grid max-w-5xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <Reveal className="space-y-5">
            <p className={eyebrowClass}>{t('community.eyebrow')}</p>
            <h2 className={sectionTitleClass}>{t('community.title')}</h2>
            <p className="text-[15px] leading-relaxed text-muted-foreground">{t('community.description')}</p>
            <ul className="space-y-3 pt-1">
              {communityItems.map((item, index) => {
                const Icon = communityIcons[index] ?? Check;
                return (
                  <li key={item} className="flex items-start gap-3 text-[15px]">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                    </span>
                    {item}
                  </li>
                );
              })}
            </ul>
          </Reveal>

          {/* Illustrative public profile card (static, decorative) */}
          <Reveal delay={STAGGER_MS * 2}>
            <div aria-hidden className={`${cardClass} mx-auto max-w-sm space-y-5 hover:translate-y-0`}>
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <User className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="font-serif text-lg leading-tight">maria_plants</p>
                  <p className="text-[13px] text-muted-foreground">plantsheep.com/profile/…</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { icon: Leaf, value: '48' },
                  { icon: Layers, value: '6' },
                  { icon: Users, value: '120' },
                ].map(({ icon: StatIcon, value }) => (
                  <div key={value} className="flex flex-col items-center gap-1 rounded-xl bg-surface py-3">
                    <StatIcon className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                    <span className="text-lg font-medium leading-none">{value}</span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {['bg-primary/25', 'bg-primary/15', 'bg-primary/35'].map((tone) => (
                  <div key={tone} className={`flex aspect-square items-center justify-center rounded-xl ${tone}`}>
                    <Leaf className="h-6 w-6 text-primary/70" strokeWidth={1.25} />
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ═══ Feed ═══ */}
      <section className="px-5 pb-20 sm:pb-28">
        <div className="mx-auto grid max-w-5xl items-center gap-12 rounded-3xl bg-surface p-6 sm:p-10 lg:grid-cols-2 lg:gap-14 lg:p-12">
          <Reveal className="space-y-5">
            <p className={eyebrowClass}>{t('feed.eyebrow')}</p>
            <h2 className={sectionTitleClass}>{t('feed.title')}</h2>
            <p className="text-[15px] leading-relaxed text-muted-foreground">{t('feed.description')}</p>
            <div className="grid gap-2.5 pt-1 sm:grid-cols-2">
              {[
                { icon: Globe, title: t('feed.tabGlobal'), text: t('feed.tabGlobalDesc') },
                { icon: Users, title: t('feed.tabFollowing'), text: t('feed.tabFollowingDesc') },
              ].map(({ icon: TabIcon, title, text }) => (
                <div key={title} className="rounded-xl bg-background p-4 dark:bg-white/[0.05]">
                  <div className="flex items-center gap-2 text-[15px] font-medium">
                    <TabIcon className="h-4 w-4 text-primary" strokeWidth={1.75} />
                    {title}
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </Reveal>

          {/* Illustrative live feed (static, decorative) */}
          <div aria-hidden className="space-y-2.5">
            {mockItems.map((item, index) => (
              <Reveal key={item.user + index} delay={index * STAGGER_MS}>
                <div className="flex items-start gap-3 rounded-2xl bg-background p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-transform duration-300 hover:-translate-y-0.5 dark:bg-white/[0.05]">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                    {item.type === 'plant' ? <Leaf className="h-4 w-4" strokeWidth={1.75} /> : <History className="h-4 w-4" strokeWidth={1.75} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[14px] font-medium">{item.user}</span>
                      <span className="shrink-0 text-[12px] text-muted-foreground">{item.time}</span>
                    </div>
                    <p className="mt-0.5 text-[14px] leading-snug text-foreground/85">{item.text}</p>
                    <span className="mt-2 inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-[12px] text-primary">
                      {item.type === 'plant' ? t('feed.badgePlant') : t('feed.badgeHistory')}
                    </span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ Final CTA ═══ */}
      <section className="px-5 pb-20 sm:pb-28">
        <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12 sm:py-20">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-black/10 blur-2xl" />
          <div className="relative mx-auto max-w-xl space-y-7">
            <div className="space-y-3">
              <h2 className={sectionTitleClass}>{t('cta.title')}</h2>
              <p className="text-[15px] leading-relaxed text-primary-foreground/80">{t('cta.description')}</p>
            </div>
            <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
              <HomeAuthButtons variant="final" />
            </div>
          </div>
        </Reveal>
      </section>

      {/* ═══ Footer ═══ */}
      <footer className="border-t border-border/60 px-5 py-10">
        <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-[1.4fr_1fr]">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Logo size="sm" className="h-6 w-6 dark:invert" />
              <span className="text-[15px] font-semibold tracking-tight">PlantSheep</span>
            </div>
            <p className="max-w-sm text-[13px] leading-relaxed text-muted-foreground">{t('description')}</p>
          </div>
          <div className="flex items-start gap-5 text-[14px] sm:justify-end">
            <Link href="/login" className="text-muted-foreground transition-colors hover:text-foreground">
              {t('footer.login')}
            </Link>
            <Link href="/register" className="text-muted-foreground transition-colors hover:text-foreground">
              {t('footer.register')}
            </Link>
          </div>
        </div>
        <p className="mx-auto mt-8 max-w-5xl text-[13px] text-muted-foreground">
          © {new Date().getFullYear()} PlantSheep — {t('badge')}
        </p>
      </footer>
    </div>
  );
}
