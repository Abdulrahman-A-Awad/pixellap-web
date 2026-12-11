import { ArrowRight } from 'lucide-react';
import { PixelComposition } from '@/components/brand/PixelComposition';
import { Reveal } from '@/components/motion/Reveal';
import { buttonClasses } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';

/**
 * /work while no project is visible: a calm "coming soon" card (pixel composition, title, one line,
 * "Explore our services" + "Start a project"). The page is noindex and the nav item is hidden meanwhile.
 */
export function WorkComingSoon({
  title,
  text,
  labels,
}: {
  title: string;
  text: string;
  labels: { services: string; start: string };
}) {
  return (
    <section aria-labelledby="work-soon-title" className="pb-[clamp(64px,8vw,112px)]">
      <div className="container-page">
        <Reveal
          variant="scale-in"
          className="surface-card mx-auto grid max-w-3xl overflow-clip md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
        >
          <div aria-hidden="true" className="relative min-h-40 bg-surface-2">
            <PixelComposition seed={11} cols={8} rows={6} />
          </div>
          <div className="flex flex-col items-start gap-4 p-7 md:p-10">
            <h2 id="work-soon-title" className="text-heading text-balance">
              {title}
            </h2>
            <p className="measure text-lead text-pretty text-muted">{text}</p>
            <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link href="/contact" className={buttonClasses('primary', 'w-full px-6 sm:w-auto')}>
                {labels.start}
                <ArrowRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
              </Link>
              <Link href="/services" className={buttonClasses('outline', 'w-full sm:w-auto')}>
                {labels.services}
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
