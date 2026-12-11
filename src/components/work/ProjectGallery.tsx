'use client';

import { Expand } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useCallback, useState } from 'react';
import { useSite } from '@/components/providers/SiteProvider';
import type { ProjectImage } from '@/lib/api/types';
import { imageSource } from '@/lib/images';
import { interpolate } from '@/lib/site/format';

// The full-screen viewer loads on the first click only.
const Lightbox = dynamic(() => import('./Lightbox'), { ssr: false });

const SIZES = '(min-width: 1280px) 400px, (min-width: 1024px) 31vw, (min-width: 640px) 46vw, 92vw';

/**
 * Project gallery: a masonry of the photos at their natural ratio (CSS columns: 3 / 2 / 1; columns flow
 * from the reading start in RTL too), lazy with blur placeholders. Each photo is a button that opens the
 * lightbox at that photo.
 */
export function ProjectGallery({ photos, projectTitle }: { photos: ProjectImage[]; projectTitle: string }) {
  const { t } = useSite();
  const [index, setIndex] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const close = useCallback(() => setIndex(null), []);

  return (
    <>
      <ul className="work-masonry">
        {photos.map((photo, i) => (
          <li key={photo.url} className="work-masonry-item">
            <button
              type="button"
              onClick={() => {
                setLoaded(true);
                setIndex(i);
              }}
              aria-label={interpolate(t('work.open_photo'), { n: i + 1 })}
              aria-haspopup="dialog"
              className="group relative block w-full overflow-clip rounded-[18px] border border-border bg-surface-2"
            >
              <Image
                src={imageSource(photo)}
                alt={photo.alt || projectTitle}
                width={photo.width ?? 1600}
                height={photo.height ?? 1067}
                sizes={SIZES}
                loading="lazy"
                placeholder={photo.placeholder ? 'blur' : 'empty'}
                blurDataURL={photo.placeholder ?? undefined}
                className="work-card-img h-auto w-full"
              />
              <span
                aria-hidden="true"
                className="absolute end-3 top-3 grid size-9 place-items-center rounded-pill bg-ink/55 text-on-primary opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <Expand className="size-4" />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {loaded && (
        <Lightbox photos={photos} index={index} onIndex={setIndex} onClose={close} projectTitle={projectTitle} />
      )}
    </>
  );
}
