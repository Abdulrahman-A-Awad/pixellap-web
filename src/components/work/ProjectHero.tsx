import { ArrowRight, Play } from 'lucide-react';
import Image from 'next/image';
import type { CSSProperties, ReactNode } from 'react';
import { PixelComposition } from '@/components/brand/PixelComposition';
import { ShowcaseVideo } from '@/components/sections/services/overview/ShowcaseVideo';
import { buttonClasses } from '@/components/ui/Button';
import { Parallax } from '@/components/ui/Parallax';
import { Link } from '@/i18n/navigation';
import type { MediaAsset, ProjectDetail } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { coverSizes, imageSource } from '@/lib/images';
import { VideoButton } from './VideoButton';

const rise = (i: number) => ({ '--rise-i': i }) as CSSProperties;

/**
 * Immersive project hero — the category hero's frame and copy treatment (`.category-hero-*`): breadcrumb,
 * a large rounded media frame (the cover = LCP, with the first uploaded clip looping over it while in view,
 * Parallax, white pixel mark). One H1: on the frame over the reading-start shade from lg, under the media
 * below lg. Copy: category chip (+ year), title, summary, "Start a project like this" (→ /contact?service=)
 * and, when the project has a YouTube / Vimeo film, "Play video" (dialog, loads on click).
 */
export function ProjectHero({
  project,
  breadcrumb,
  labels,
}: {
  project: ProjectDetail;
  breadcrumb: ReactNode;
  labels: { start: string; play: string };
}) {
  const { cover, category } = project;
  const clip = project.videos.find((v) => v.file);
  const film = project.videos.find((v) => v.url);
  const loop: MediaAsset | null = clip?.file
    ? { url: clip.file.url, mime: clip.file.mime, width: null, height: null, alt: '', conversions: null }
    : null;

  return (
    <section
      id="project-hero"
      className="relative pt-[calc(var(--header-h)+20px)] pb-[clamp(40px,5vw,72px)] md:pt-[calc(var(--header-h)+28px)]"
    >
      <div className="container-page flex flex-col gap-5">
        <div className="hero-rise" style={rise(0)}>
          {breadcrumb}
        </div>

        <div className="relative">
          <div className="category-hero-frame relative overflow-clip rounded-[28px] border border-border bg-surface-2">
            <Parallax>
              <div className="absolute inset-0">
                {cover ? (
                  <Image
                    src={imageSource(cover)}
                    alt={cover.alt || project.title}
                    fill
                    sizes={coverSizes(cover, [
                      { media: '(min-width: 1280px)', width: 1232, unit: 'px', boxRatio: 1232 / 528 },
                      { media: '(min-width: 1024px)', width: 94, unit: 'vw', boxRatio: 2.2 },
                      { media: null, width: 92, unit: 'vw', boxRatio: 1.15 },
                    ])}
                    loading="eager"
                    fetchPriority="high"
                    placeholder={cover.placeholder ? 'blur' : 'empty'}
                    blurDataURL={cover.placeholder ?? undefined}
                    className="object-cover"
                  />
                ) : (
                  <PixelComposition seed={project.slug.length * 13} cols={12} rows={6} />
                )}
                {loop && (
                  <ShowcaseVideo
                    video={loop}
                    poster={clip?.thumbnail?.conversions?.lg ?? cover?.conversions?.lg ?? null}
                  />
                )}
              </div>
            </Parallax>
            <div aria-hidden="true" className="category-hero-shade absolute inset-0 hidden lg:block" />
            <Image
              src="/brand/pixellap-mark-white.svg"
              alt=""
              aria-hidden="true"
              width={246}
              height={284}
              unoptimized
              className="absolute end-6 bottom-6 h-10 w-auto opacity-80 md:h-12"
            />
          </div>

          <div className="category-hero-copy flex flex-col items-start gap-5 pt-8 lg:absolute lg:inset-y-0 lg:start-0 lg:max-w-[40rem] lg:justify-center lg:p-10 xl:p-14">
            {(category || project.year) && (
              <ul className="hero-rise flex flex-wrap gap-2" style={rise(1)}>
                {category && (
                  <li>
                    <Link
                      href={`/services/${category.slug}`}
                      className="category-hero-fact inline-flex items-center rounded-pill px-3 py-1.5 text-meta font-bold transition-opacity hover:opacity-80"
                    >
                      {category.title}
                    </Link>
                  </li>
                )}
                {project.year && (
                  <li className="category-hero-fact inline-flex items-center rounded-pill px-3 py-1.5 text-meta font-bold">
                    <bdi dir="ltr">{project.year}</bdi>
                  </li>
                )}
              </ul>
            )}
            <h1 className="hero-rise text-page-title text-balance" style={rise(2)}>
              {project.title}
            </h1>
            {project.summary && (
              <p className="category-hero-muted hero-rise measure text-lead text-pretty" style={rise(3)}>
                {project.summary}
              </p>
            )}
            <div className="hero-rise mt-1 flex w-full flex-col gap-3 sm:w-auto sm:flex-row" style={rise(4)}>
              <Link
                href={{ pathname: '/contact', query: category ? { service: category.slug } : {} }}
                className={buttonClasses('primary', 'w-full px-6 sm:w-auto')}
              >
                {labels.start}
                <ArrowRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
              </Link>
              {film?.url && (
                <VideoButton
                  url={film.url}
                  title={film.title ?? project.title}
                  className={cn(buttonClasses('outline', 'w-full sm:w-auto'), 'category-hero-ghost')}
                >
                  <Play aria-hidden="true" className="size-4 fill-current" />
                  {labels.play}
                </VideoButton>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
