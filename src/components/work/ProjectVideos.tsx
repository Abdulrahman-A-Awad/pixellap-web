'use client';

import { Pause, Play } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Reveal } from '@/components/motion/Reveal';
import { useSite } from '@/components/providers/SiteProvider';
import type { ProjectVideo } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { imageSource } from '@/lib/images';
import { useInView } from '@/lib/hooks/useInView';
import { usePrefersReducedMotion } from '@/lib/motion/useReducedMotion';
import { VideoButton } from './VideoButton';

const SIZES = '(min-width: 1280px) 604px, (min-width: 768px) 46vw, 92vw';

/**
 * Project videos, two per row from md: YouTube / Vimeo links as thumbnail cards that open the
 * privacy-friendly dialog on click (no iframe before that), uploaded short clips inline — muted, looping,
 * playing while on screen (reduced motion: paused until the visitor presses play).
 */
export function ProjectVideos({ videos, projectTitle }: { videos: ProjectVideo[]; projectTitle: string }) {
  const { t } = useSite();

  return (
    <ul className="grid gap-5 md:grid-cols-2 lg:gap-6">
      {videos.map((video, i) => {
        const title = video.title ?? projectTitle;
        return (
          <Reveal key={video.id} as="li" index={i} variant="scale-in" className="min-w-0">
            {video.file ? (
              <InlineClip video={video} title={title} playLabel={t('work.play')} pauseLabel={t('work.pause')} />
            ) : video.url ? (
              <VideoButton url={video.url} title={title} className="work-video group block w-full text-start">
                <span className="relative block aspect-video overflow-clip rounded-[20px] border border-border bg-ink">
                  {video.thumbnail ? (
                    <Image
                      src={imageSource(video.thumbnail)}
                      alt=""
                      fill
                      sizes={SIZES}
                      className="work-card-img object-cover"
                    />
                  ) : null}
                  <span className="work-play absolute inset-0 m-auto grid size-16 place-items-center opacity-100">
                    <Play aria-hidden="true" className="size-6 translate-x-0.5 fill-current" />
                  </span>
                </span>
                <span className="mt-3 flex items-center justify-between gap-3 px-1">
                  <span className="font-bold text-pretty">{title}</span>
                  <span className="shrink-0 text-meta text-muted">{t('work.play')}</span>
                </span>
              </VideoButton>
            ) : null}
          </Reveal>
        );
      })}
    </ul>
  );
}

function InlineClip({
  video,
  title,
  playLabel,
  pauseLabel,
}: {
  video: ProjectVideo;
  title: string;
  playLabel: string;
  pauseLabel: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const el = useRef<HTMLVideoElement>(null);
  const reduced = usePrefersReducedMotion();
  const near = useInView(ref, { rootMargin: '300px 0px' });
  const visible = useInView(ref, { once: false, threshold: 0.4 });
  const [paused, setPaused] = useState<boolean | null>(null); // null = follow visibility
  const [playing, setPlaying] = useState(false);
  const shouldPlay = paused === null ? visible && !reduced : !paused && visible;

  useEffect(() => {
    const v = el.current;
    if (!v) return;
    if (shouldPlay) void v.play().catch(() => {});
    else v.pause();
  }, [shouldPlay, near]);

  return (
    <div ref={ref}>
      <div className="relative aspect-video overflow-clip rounded-[20px] border border-border bg-ink">
        {near && video.file && (
          <video
            ref={el}
            className="absolute inset-0 size-full object-cover"
            muted
            loop
            playsInline
            preload="metadata"
            poster={video.thumbnail?.conversions?.lg ?? video.thumbnail?.url ?? undefined}
            onPlaying={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            aria-label={title}
          >
            <source src={video.file.url} type={video.file.mime} />
          </video>
        )}
        <button
          type="button"
          onClick={() => setPaused(playing)}
          className={cn(
            'btn-press absolute end-3 bottom-3 inline-flex size-11 items-center justify-center rounded-pill bg-ink/60 text-on-primary ring-1 ring-on-primary/20 backdrop-blur-md transition-opacity',
            playing ? 'opacity-70 hover:opacity-100 focus-visible:opacity-100' : 'opacity-100',
          )}
          aria-label={`${playing ? pauseLabel : playLabel}: ${title}`}
          aria-pressed={playing}
        >
          {playing ? (
            <Pause aria-hidden="true" className="size-4" />
          ) : (
            <Play aria-hidden="true" className="size-4 fill-current" />
          )}
        </button>
      </div>
      <p className="mt-3 px-1 font-bold text-pretty">{title}</p>
    </div>
  );
}
