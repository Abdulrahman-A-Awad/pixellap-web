'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { usePrefersReducedMotion } from '@/lib/motion/useReducedMotion';

/**
 * Hover preview of a project card: the first uploaded short clip, muted, plays while a FINE pointer is
 * over the card (or it has keyboard focus) and fades in once it actually plays. Nothing is downloaded
 * before the first hover (preload="none", mounted on demand). Touch / reduced motion: never.
 */
export function CardPreview({ src, type }: { src: string; type: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const card = ref.current?.closest<HTMLElement>('[data-work-card]');
    if (!card || reduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const on = () => {
      setMounted(true);
      setActive(true);
    };
    const off = () => setActive(false);
    card.addEventListener('pointerenter', on);
    card.addEventListener('pointerleave', off);
    card.addEventListener('focusin', on);
    card.addEventListener('focusout', off);
    return () => {
      card.removeEventListener('pointerenter', on);
      card.removeEventListener('pointerleave', off);
      card.removeEventListener('focusin', on);
      card.removeEventListener('focusout', off);
    };
  }, [reduced]);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (active) void el.play().catch(() => {});
    else el.pause();
  }, [active, mounted]);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0">
      {mounted && (
        <video
          ref={video}
          className={cn(
            'absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-500',
            playing && active && 'opacity-100',
          )}
          muted
          loop
          playsInline
          preload="none"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        >
          <source src={src} type={type} />
        </video>
      )}
    </div>
  );
}
