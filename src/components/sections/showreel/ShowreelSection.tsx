import { SectionHeading } from '@/components/sections/SectionHeading';
import type { Showreel } from '@/lib/api/types';
import { ShowreelPlayer } from './ShowreelPlayer';

/**
 * Home "Showreel", right after the hero: optional CMS heading, then the full-bleed player (rounded card
 * that opens up while scrolling, muted teaser loop, "Watch with sound"). Rendered only when
 * `site.showreel.enabled` (switched on in the admin AND processed). Below the fold: no video bytes until
 * the section is near the viewport.
 */
export function ShowreelSection({ reel, label }: { reel: Showreel; label: string }) {
  const title = reel.title ?? label;
  return (
    <section id="showreel" aria-labelledby="showreel-title" className="scroll-mt-(--header-h) section-y">
      {reel.title || reel.subtitle ? (
        <div className="container-page mb-8 lg:mb-12">
          <SectionHeading id="showreel-title" title={reel.title} subtitle={reel.subtitle} />
        </div>
      ) : (
        <h2 id="showreel-title" className="sr-only">
          {label}
        </h2>
      )}
      <ShowreelPlayer reel={reel} title={title} />
    </section>
  );
}
