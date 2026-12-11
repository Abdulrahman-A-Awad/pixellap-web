import { ArrowRight, Play } from 'lucide-react';
import type { CSSProperties } from 'react';
import { buttonClasses } from '@/components/ui/Button';
import { CtaLink } from '@/components/ui/CtaLink';
import { Magnetic } from '@/components/ui/Magnetic';
import { cn } from '@/lib/cn';
import type { HeroSection, SiteSettings } from '@/lib/api/types';
import { settingValue } from '@/lib/site/settings';
import type { Translate } from '@/lib/site/translate';
import { HeroStage } from './HeroStage';
import { HERO_TITLE_ID } from './ids';
import { ScrollHint } from './ScrollHint';
import { WordReveal } from './WordReveal';

interface HeroProps {
  hero: HeroSection;
  settings: SiteSettings;
  t: Translate;
  /** The home page renders the showreel section: the reel button scrolls to it and plays with sound. */
  showreelSection?: boolean;
}

const secondaryClass = buttonClasses('ghost', 'border border-border px-5 backdrop-blur-sm hover:border-primary');

/**
 * Home hero: H1 = the tagline setting (the hero has no title of its own: one place to edit),
 * CMS subtitle, CMS button 1 (default "Start a project" → /contact) and button 2 (default
 * "Explore our services" → /services), plus a separate "Watch the reel" button (play icon,
 * ui string label) that appears automatically when Settings → showreel link is set.
 * All copy is server-rendered (readable without JS — this is the LCP); the 3D scene / video /
 * poster is decided on the client by SceneGate. No eyebrow and no stat chips: the hero stays calm.
 */
export function Hero({ hero, settings, t, showreelSection = false }: HeroProps) {
  // With the home showreel section the button scrolls there and plays with sound (#showreel);
  // otherwise it opens the dialog with the Settings link (#reel).
  const showreel = showreelSection || settingValue(settings.showreel_url);
  const title = settings.tagline;
  const primary = hero.cta ?? { label: t('actions.start_project'), url: '/contact' };
  const secondary = hero.cta2 ?? { label: t('actions.explore_services'), url: '/services' };

  return (
    <HeroStage media={hero.media}>
      {/* Scrim: keeps the copy readable over the scene (start side on desktop, bottom on mobile). */}
      <div aria-hidden="true" className="hero-scrim pointer-events-none absolute inset-0 hidden lg:block" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[calc(max(42svh,16rem)-6rem)] h-24 bg-linear-to-b from-transparent to-bg lg:hidden light:hidden"
      />

      {/* Desktop: vertically centred in the space below the fixed header. */}
      <div data-hero-copy className="relative lg:absolute lg:inset-0 lg:flex lg:items-center lg:pt-(--header-h)">
        <div className="container-page">
          {/* Desktop: capped so the copy stays in the start half, clear of the cube (.hero-frame-wide). */}
          <div className="max-w-2xl pt-6 pb-14 lg:max-w-[min(46vw,620px)] lg:py-0">
            <WordReveal id={HERO_TITLE_ID} text={title} className="text-display text-balance" />

            {/* Subtitle + buttons rise in after the title (pure CSS, .hero-rise: server HTML, LCP-safe). */}
            {hero.subtitle && (
              <p
                className="hero-rise mt-6 max-w-[34rem] text-lead text-pretty text-muted"
                style={{ '--rise-i': 0 } as CSSProperties}
              >
                {hero.subtitle}
              </p>
            )}

            <div
              className="hero-rise mt-10 flex flex-wrap items-center gap-3"
              style={{ '--rise-i': 1 } as CSSProperties}
            >
              <Magnetic>
                <CtaLink cta={primary} className={buttonClasses('primary', 'px-6')}>
                  {primary.label}
                  <ArrowRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
                </CtaLink>
              </Magnetic>

              <CtaLink cta={secondary} className={secondaryClass}>
                {secondary.label}
              </CtaLink>

              {/* Automatic: the home showreel section (#showreel) or a showreel link in Settings (#reel → dialog). */}
              {showreel && (
                <a href={showreelSection ? '#showreel' : '#reel'} className={cn(secondaryClass, 'ps-2')}>
                  <span className="inline-flex size-7 items-center justify-center rounded-pill bg-primary text-on-primary">
                    <Play aria-hidden="true" className="size-3.5 translate-x-px fill-current" />
                  </span>
                  {t('actions.watch_reel')}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <ScrollHint label={t('misc.scroll')} />
    </HeroStage>
  );
}
