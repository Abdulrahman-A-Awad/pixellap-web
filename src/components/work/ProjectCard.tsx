import { Camera, Play } from 'lucide-react';
import Image from 'next/image';
import type { CSSProperties } from 'react';
import { PixelComposition } from '@/components/brand/PixelComposition';
import { Link } from '@/i18n/navigation';
import type { Locale, ProjectCard as ProjectCardData } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { imageSource } from '@/lib/images';
import { plural } from '@/lib/site/format';
import type { Translate } from '@/lib/site/translate';
import { CardPreview } from './CardPreview';

/**
 * A portfolio card (used by /work, the home "Selected work" grid, category pages and related projects;
 * renders in server AND client parents — the only client part is the hover preview island).
 *
 * Media: the cover in a rounded frame (box ratio from the parent's slot via `--media-ratio`), blur
 * placeholder from the API, gentle zoom on hover, the first short clip as a muted hover preview. Two
 * small solid chips sit on the photo (category top-start, photo / video counts bottom-end); the title and
 * client are on the card body, never over the image.
 */
export function ProjectCard({
  project,
  t,
  locale,
  sizes,
  heading: Heading = 'h3',
  eager = false,
  showCategory = true,
  className,
  style,
}: {
  project: ProjectCardData;
  t: Translate;
  locale: Locale;
  sizes: string;
  heading?: 'h2' | 'h3';
  /** Above the fold (first cards of /work): load at once instead of lazily. */
  eager?: boolean;
  /** The category chip (off where every card has the same category, e.g. on a category page). */
  showCategory?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const { cover } = project;
  const photos = project.photos_count;
  const videos = project.videos_count;

  return (
    <Link
      href={`/work/${project.slug}`}
      data-work-card
      className={cn('work-card group flex h-full flex-col gap-4 rounded-[24px] outline-offset-4', className)}
      style={style}
    >
      <div className="work-card-media relative overflow-clip rounded-[20px] border border-border bg-surface-2">
        {cover ? (
          <Image
            src={imageSource(cover)}
            alt={cover.alt || project.title}
            fill
            sizes={sizes}
            loading={eager ? 'eager' : 'lazy'}
            placeholder={cover.placeholder ? 'blur' : 'empty'}
            blurDataURL={cover.placeholder ?? undefined}
            className="work-card-img object-cover"
          />
        ) : (
          <PixelComposition seed={project.slug.length * 7} cols={8} rows={6} />
        )}
        {project.preview && <CardPreview src={project.preview.url} type={project.preview.mime} />}

        {showCategory && project.category && (
          <span className="work-chip absolute start-3 top-3 max-w-[calc(100%-1.5rem)] truncate">
            {project.category.title}
          </span>
        )}
        {(photos > 0 || videos > 0) && (
          <span className="work-chip absolute end-3 bottom-3 gap-2.5" dir="ltr">
            {photos > 0 && (
              <span className="inline-flex items-center gap-1" title={plural(t, locale, 'work.photos_count', photos)}>
                <Camera aria-hidden="true" className="size-3.5" />
                <span aria-hidden="true">{photos}</span>
                <span className="sr-only">{plural(t, locale, 'work.photos_count', photos)}</span>
              </span>
            )}
            {videos > 0 && (
              <span className="inline-flex items-center gap-1" title={plural(t, locale, 'work.videos_count', videos)}>
                <Play aria-hidden="true" className="size-3.5" />
                <span aria-hidden="true">{videos}</span>
                <span className="sr-only">{plural(t, locale, 'work.videos_count', videos)}</span>
              </span>
            )}
          </span>
        )}
        {videos > 0 && (
          <span aria-hidden="true" className="work-play absolute inset-0 m-auto grid size-14 place-items-center">
            <Play className="size-5 translate-x-px fill-current" />
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5 px-1">
        <Heading className="text-title text-pretty transition-colors group-hover:text-link">{project.title}</Heading>
        {(project.client || project.year) && (
          <p className="flex flex-wrap items-center gap-2 text-meta text-muted">
            {project.client && <span>{project.client}</span>}
            {project.client && project.year && <span aria-hidden="true" className="size-1 rounded-[1px] bg-muted/60" />}
            {project.year && <bdi dir="ltr">{project.year}</bdi>}
          </p>
        )}
      </div>
    </Link>
  );
}
