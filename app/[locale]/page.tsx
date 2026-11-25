import { getTranslations } from 'next-intl/server';
import { Logo } from '@/components/logo';
import { Leaf, History, Layers, BookOpen, Camera, Lock, Globe, Users, Link2, EyeOff } from 'lucide-react';
import Image from 'next/image';
import { HomeAuthButtons } from '@/components/home/HomeAuthButtons';
import { HomeNav } from '@/components/home/HomeNav';
import { LocaleSwitcher } from '@/components/home/LocaleSwitcher';
import { Reveal } from '@/components/home/Reveal';
import { RotatingWord } from '@/components/home/RotatingWord';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';

const featureIcons = [Leaf, History, Layers, BookOpen, Camera, Lock];
const communityIcons = [Globe, Users, Link2, EyeOff];

type TextItem = { title: string; description: string };

// Serif display heading shared by all sections (redesign, Claude-like)
const sectionTitleClass = 'font-serif text-3xl sm:text-4xl font-normal leading-tight tracking-tight';

// Hoverable list item: soft panel appears, icon lifts and turns brand green
const hoverItemClass = 'group -mx-4 rounded-2xl px-4 py-4 transition-colors duration-200';
const hoverIconClass =
  'h-5 w-5 text-muted-foreground transition-[color,transform] duration-200 group-hover:-translate-y-0.5 group-hover:text-primary';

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
  const titleWords = t.raw('hero.titleWords') as string[];
  const features = t.raw('features.items') as TextItem[];
  const steps = t.raw('steps.items') as TextItem[];
  const communityItems = t.raw('community.items') as TextItem[];

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <HomeNav>
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-5">
          <Link href="/" className="group flex items-center gap-2">
            <Logo
              size="sm"
              className="h-7 w-7 transition-transform duration-300 group-hover:-rotate-6 dark:invert"
            />
            <span className="text-[15px] font-semibold tracking-tight">PlantSheep</span>
          </Link>
          <div className="flex items-center gap-2">
            <LocaleSwitcher locale={locale} />
            <HomeAuthButtons variant="nav" />
          </div>
        </div>
      </HomeNav>

      {/* Hero */}
      <section className="overflow-hidden px-5 pb-20 pt-28 sm:pb-28 sm:pt-36">
        <div className="mx-auto grid max-w-5xl items-center gap-14 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-7 text-center lg:text-left">
            <div className={heroInClass}>
              <h1 className="font-serif text-[40px] font-normal leading-[1.08] tracking-tight sm:text-[52px] lg:text-[56px]">
                <span className="sr-only">{t('hero.title')}</span>
                <span aria-hidden="true">
                  {t('hero.titlePrefix')}
                  <br />
                  <RotatingWord words={titleWords} />
                </span>
              </h1>
            </div>
            <p
              className={`${heroInClass} mx-auto max-w-xl text-lg leading-relaxed text-muted-foreground motion-safe:delay-100 lg:mx-0`}
            >
              {t('hero.description')}
            </p>
            <div
              className={`${heroInClass} flex flex-col justify-center gap-2.5 motion-safe:delay-200 sm:flex-row lg:justify-start`}
            >
              <HomeAuthButtons variant="hero" />
            </div>
          </div>

          <div className={`${heroInClass} motion-safe:delay-200`}>
            <Image
                src={t('hero.image')}
                alt={t('hero.imageAlt')}
                width={579}
                height={1200}
                priority
                className="mx-auto h-auto w-[240px] drop-shadow-[0_24px_40px_rgba(0,0,0,0.12)] sm:w-[280px] lg:w-[300px]"
              />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border/60 px-5 py-20 sm:py-28">
        <div className="mx-auto max-w-5xl space-y-10">
          <Reveal>
            <h2 className={sectionTitleClass}>{t('features.title')}</h2>
          </Reveal>
          <div className="grid gap-x-10 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = featureIcons[index] ?? Leaf;
              return (
                <Reveal key={feature.title} delay={(index % 3) * STAGGER_MS}>
                  <div className={`${hoverItemClass} space-y-2.5 hover:bg-muted/70 dark:hover:bg-white/[0.04]`}>
                    <Icon className={hoverIconClass} strokeWidth={1.5} />
                    <h3 className="text-[15px] font-medium">{feature.title}</h3>
                    <p className="text-[15px] leading-relaxed text-muted-foreground">{feature.description}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="border-t border-border/60 px-5 py-20 sm:py-28">
        <div className="mx-auto max-w-5xl space-y-10">
          <Reveal>
            <h2 className={sectionTitleClass}>{t('steps.title')}</h2>
          </Reveal>
          <ol className="grid gap-10 md:grid-cols-3">
            {steps.map((step, index) => (
              <Reveal as="li" key={step.title} delay={index * STAGGER_MS * 1.5} className="group space-y-2.5">
                <div className="space-y-2">
                  <span className="font-serif text-3xl text-muted-foreground/70 transition-colors duration-200 group-hover:text-primary">
                    {index + 1}
                  </span>
                  {/* Accent line grows on hover */}
                  <div className="h-px w-6 bg-border transition-all duration-300 group-hover:w-14 group-hover:bg-primary" />
                </div>
                <h3 className="text-[15px] font-medium">{step.title}</h3>
                <p className="text-[15px] leading-relaxed text-muted-foreground">{step.description}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Community */}
      <section className="px-5 pb-20 sm:pb-28">
        <Reveal className="mx-auto max-w-5xl">
          <div className="grid gap-10 rounded-3xl bg-muted/60 p-8 sm:p-12 lg:grid-cols-2 lg:gap-16 dark:bg-white/[0.04]">
            <div className="space-y-4">
              <h2 className={sectionTitleClass}>{t('community.title')}</h2>
              <p className="text-[15px] leading-relaxed text-muted-foreground">{t('community.description')}</p>
            </div>
            <ul className="-my-4 space-y-1">
              {communityItems.map((item, index) => {
                const Icon = communityIcons[index] ?? Globe;
                return (
                  <Reveal as="li" key={item.title} delay={index * STAGGER_MS}>
                    <div className={`${hoverItemClass} flex gap-3.5 hover:bg-background/80 dark:hover:bg-white/[0.04]`}>
                      <Icon className={`mt-0.5 shrink-0 ${hoverIconClass}`} strokeWidth={1.5} />
                      <div className="space-y-1">
                        <h3 className="text-[15px] font-medium">{item.title}</h3>
                        <p className="text-[15px] leading-relaxed text-muted-foreground">{item.description}</p>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </Reveal>
      </section>

      {/* Final CTA */}
      <section className="border-t border-border/60 px-5 py-20 sm:py-28">
        <Reveal className="mx-auto max-w-xl space-y-7 text-center">
          <div className="space-y-3">
            <h2 className={sectionTitleClass}>{t('cta.title')}</h2>
            <p className="text-[15px] leading-relaxed text-muted-foreground">{t('cta.description')}</p>
          </div>
          <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
            <HomeAuthButtons variant="final" />
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60 px-5 py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2">
            <Logo size="sm" className="h-5 w-5 opacity-70 dark:invert" />
            <span>
              © {new Date().getFullYear()} PlantSheep · {t('footer.tagline')}
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="transition-colors hover:text-foreground">
              {t('footer.login')}
            </Link>
            <Link href="/register" className="transition-colors hover:text-foreground">
              {t('footer.register')}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
