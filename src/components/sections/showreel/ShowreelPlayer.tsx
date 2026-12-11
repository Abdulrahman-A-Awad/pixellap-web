'use client';

import { Maximize, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { BrandIcon } from '@/components/brand/BrandIcons';
import { useSite } from '@/components/providers/SiteProvider';
import type { Showreel } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { useHydrated } from '@/lib/hooks/useExternal';
import { getLenis } from '@/lib/motion/lenis';
import { usePrefersReducedMotion } from '@/lib/motion/useReducedMotion';

/** Anchor that starts the film with sound from anywhere on the page (the hero's "Watch the reel"). */
export const SHOWREEL_HASH = '#showreel';

const HIDE_AFTER_MS = 2600;

type Mode = 'teaser' | 'full' | 'ended';

interface NetworkInformation {
  saveData?: boolean;
  effectiveType?: string;
}

function connection(): NetworkInformation | undefined {
  return (navigator as Navigator & { connection?: NetworkInformation }).connection;
}

/** 720p on phones, Save-Data and slow connections; 1080p otherwise. */
function pickFull(full: Showreel['full']): string | null {
  const net = connection();
  const small = window.matchMedia('(max-width: 767px)').matches;
  const slow = !!net?.saveData || ['slow-2g', '2g', '3g'].includes(net?.effectiveType ?? '');
  return (small || slow ? full['720p'] : full['1080p']) ?? full['1080p'] ?? full['720p'];
}

const clock = (s: number) => {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

/**
 * The home page showreel (Apple-style, no click needed):
 *
 * - Scroll-driven reveal: a rounded card (~80% wide, 28px corners) that opens to full-bleed as it scrolls
 *   in. A rAF loop writes ONE custom property (--reel-p, 0 → 1) only while the section is near the
 *   viewport; CSS turns it into a clip-path inset (no layout, no heavy library). Reduced motion: open.
 * - The muted TEASER (WebM first, MP4 fallback) loops playsInline while ≥ 40% visible and the tab is
 *   visible; nothing is fetched before the section is near (no src until then, preload none). The poster
 *   shows at once (lazy next/image) and fades out when the loop really plays. Reduced motion or Save-Data:
 *   no autoplay, poster + button only. A small button pauses the loop (WCAG 2.2.2).
 * - "Watch with sound" swaps to the FULL film (720p / 1080p) from 0:00 with sound — started inside the
 *   click (user gesture), so iOS and every browser allow sound.
 * - Glass control bar for the film (shows on pointer move / tap / focus, hides after 2.6 s of play):
 *   play/pause, mute, seek bar (always LTR), time, full screen (iOS: webkitEnterFullscreen), "Watch on
 *   YouTube". Keys on the player: Space/K, M, F, ←/→ ±5 s. The film pauses when scrolled out of view or
 *   the tab is hidden; at the end the loop comes back with "Watch again".
 * - Any link to #showreel (the hero button) scrolls here and starts the film with sound.
 */
export function ShowreelPlayer({ reel, title }: { reel: Showreel; title: string }) {
  const { t, locale } = useSite();
  const reduced = usePrefersReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const teaser = useRef<HTMLVideoElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef<number>(0);

  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false); // ≥ 40% in view
  const [pageHidden, setPageHidden] = useState(false);
  const [loopPaused, setLoopPaused] = useState(false);
  const [teaserPlaying, setTeaserPlaying] = useState(false);
  const [mode, setMode] = useState<Mode>('teaser');
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(reel.duration ?? 0);
  const [controls, setControls] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  // Autoplay policy: client-only facts, so decided after hydration (the server HTML never autoplays).
  const hydrated = useHydrated();
  const autoplay = hydrated && !reduced && !connection()?.saveData;

  // Near (mount sources) / 40% visible (play) / tab visibility.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const nearObs = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '600px 0px' });
    const visObs = new IntersectionObserver(([e]) => setVisible(e.intersectionRatio >= 0.4), {
      threshold: [0, 0.4, 0.6],
    });
    nearObs.observe(el);
    visObs.observe(el);
    const onVis = () => setPageHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      nearObs.disconnect();
      visObs.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Scroll-driven card → full-bleed (only while near the viewport).
  useEffect(() => {
    const el = frame.current;
    const box = root.current;
    if (!el || !box) return;
    if (reduced) {
      box.style.setProperty('--reel-p', '1');
      return;
    }
    let raf = 0;
    let active = false;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the top of the frame enters the viewport bottom, 1 when it reaches 18% from the top.
      const p = Math.min(1, Math.max(0, (vh - rect.top) / (vh * 0.82)));
      box.style.setProperty('--reel-p', p.toFixed(4));
    };
    const onScroll = () => {
      if (active && !raf) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        active = e.isIntersecting;
        if (active) onScroll();
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(el);
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reduced]);

  // Teaser: play only while visible, tab visible, autoplay allowed, not paused by the visitor, not in film mode.
  const teaserShouldPlay = near && visible && !pageHidden && autoplay && !loopPaused && mode !== 'full';
  useEffect(() => {
    const v = teaser.current;
    if (!v) return;
    if (teaserShouldPlay) {
      v.muted = true;
      void v.play().catch(() => {});
    } else v.pause();
  }, [teaserShouldPlay]);

  // Film: pause when it LEAVES the view (visible → hidden) or the tab is hidden — never on the mode change
  // itself (the hero button starts the film while the reel is still off-screen and scrolls to it).
  const wasVisible = useRef(false);
  useEffect(() => {
    const v = film.current;
    const left = wasVisible.current && !visible;
    wasVisible.current = visible;
    if (v && !v.paused && !document.fullscreenElement && (left || pageHidden)) v.pause();
  }, [visible, pageHidden]);

  // Controls auto-hide while the film plays.
  const poke = useCallback(() => {
    setControls(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (film.current && !film.current.paused) setControls(false);
    }, HIDE_AFTER_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  /** Start the film with sound from 0:00. MUST run inside a user gesture (click / key). */
  const startFilm = useCallback(() => {
    const v = film.current;
    const src = pickFull(reel.full);
    if (!v || !src) return;
    if (v.getAttribute('src') !== src) v.src = src;
    v.currentTime = 0;
    v.muted = false;
    setMuted(false);
    setMode('full');
    teaser.current?.pause();
    void v.play().catch((error: unknown) => {
      // Sound refused (very rare inside a gesture): play muted rather than not at all.
      if ((error as DOMException)?.name !== 'NotAllowedError') return;
      v.muted = true;
      setMuted(true);
      void v.play().catch(() => {});
    });
    poke();
  }, [reel.full, poke]);

  // Any link to #showreel: start the film in the click (gesture), then bring the player into view.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = (event.target as Element | null)?.closest?.('a[href]');
      if (!link || !(link.getAttribute('href') ?? '').endsWith(SHOWREEL_HASH)) return;
      event.preventDefault();
      startFilm();
      const target = root.current;
      if (!target) return;
      const lenis = getLenis();
      // Land with the frame right under the floating navbar (the frame height leaves room for it).
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) * 16 || 76;
      const frameEl = frame.current ?? target;
      if (lenis && !reduced) lenis.scrollTo(frameEl, { offset: -header - 8, duration: 1.1 });
      else
        window.scrollTo({
          top: frameEl.getBoundingClientRect().top + window.scrollY - header - 8,
          behavior: reduced ? 'auto' : 'smooth',
        });
      root.current?.querySelector<HTMLElement>('[data-reel-focus]')?.focus({ preventScroll: true });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [startFilm, reduced]);

  // Full screen state (standard API).
  useEffect(() => {
    const onChange = () =>
      setFullscreen(document.fullscreenElement === root.current?.querySelector('[data-reel-stage]'));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const togglePlay = () => {
    const v = film.current;
    if (mode !== 'full' || !v) {
      startFilm();
      return;
    }
    if (v.paused) void v.play().catch(() => {});
    else v.pause();
    poke();
  };
  const toggleMute = () => {
    const v = film.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    poke();
  };
  const seek = (to: number) => {
    const v = film.current;
    if (!v || !Number.isFinite(to)) return;
    v.currentTime = Math.max(0, Math.min(to, v.duration || duration || 0));
    setTime(v.currentTime);
    poke();
  };
  const toggleFullscreen = () => {
    const stage = root.current?.querySelector<HTMLElement>('[data-reel-stage]');
    const v = film.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else if (stage?.requestFullscreen) {
      void stage.requestFullscreen().catch(() => v?.webkitEnterFullscreen?.());
    } else {
      v?.webkitEnterFullscreen?.(); // iOS Safari: the native player
    }
    poke();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.matches('input[type="range"]') && event.key.startsWith('Arrow')) return; // the slider handles it
    switch (event.key) {
      case ' ':
      case 'k':
      case 'K':
        if (target.closest('button, a')) return; // native activation
        event.preventDefault();
        togglePlay();
        break;
      case 'm':
      case 'M':
        if (mode === 'full') toggleMute();
        break;
      case 'f':
      case 'F':
        if (mode === 'full') toggleFullscreen();
        break;
      case 'ArrowLeft':
        if (mode === 'full') {
          event.preventDefault();
          seek((film.current?.currentTime ?? 0) - 5);
        }
        break;
      case 'ArrowRight':
        if (mode === 'full') {
          event.preventDefault();
          seek((film.current?.currentTime ?? 0) + 5);
        }
        break;
    }
  };

  const showFilm = mode === 'full';
  const posterVisible = !showFilm && !teaserPlaying;
  const progress = duration > 0 ? (time / duration) * 100 : 0;

  return (
    <div
      ref={root}
      className="reel"
      data-mode={mode}
      data-controls={showFilm && controls ? '' : undefined}
      style={{ '--reel-p': reduced ? 1 : 0 } as CSSProperties}
    >
      <div ref={frame} className="reel-frame">
        <div
          data-reel-stage
          data-reel-focus
          role="region"
          aria-label={title}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onPointerMove={showFilm ? poke : undefined}
          onPointerDown={showFilm ? poke : undefined}
          onFocus={showFilm ? poke : undefined}
          className="reel-stage relative size-full overflow-hidden bg-ink outline-none"
        >
          {/* Poster: instant, lazy (below the fold), fades out once the loop plays. */}
          {reel.poster && (
            <Image
              src={reel.poster}
              alt=""
              fill
              sizes="100vw"
              loading="lazy"
              className={cn('reel-media object-cover transition-opacity duration-700', !posterVisible && 'opacity-0')}
            />
          )}

          {/* Teaser loop: no source until near; muted + playsInline (iOS autoplay rules). */}
          <video
            ref={teaser}
            className={cn(
              'reel-media absolute inset-0 size-full object-cover transition-opacity duration-700',
              (!teaserPlaying || showFilm) && 'opacity-0',
            )}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={() => setTeaserPlaying(true)}
            onPause={() => setTeaserPlaying(false)}
          >
            {near && reel.teaser.webm && <source src={reel.teaser.webm} type="video/webm" />}
            {near && reel.teaser.mp4 && <source src={reel.teaser.mp4} type="video/mp4" />}
          </video>

          {/* The film (src set in the click that starts it). */}
          <video
            ref={film}
            className={cn('absolute inset-0 size-full bg-ink object-contain', !showFilm && 'invisible')}
            playsInline
            preload="none"
            aria-label={title}
            onClick={() => (controls ? togglePlay() : poke())}
            onPlay={() => setPlaying(true)}
            onPause={() => {
              setPlaying(false);
              setControls(true);
            }}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
            onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
            onEnded={() => {
              setMode('ended');
              setPlaying(false);
              if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
            }}
          />

          {/* Shade under the centre button / control bar. */}
          <div aria-hidden="true" className="reel-shade pointer-events-none absolute inset-0" />

          {/* Centre: Watch with sound (teaser) / Watch again (ended). */}
          {!showFilm && (
            <div className="absolute inset-0 grid place-items-center p-6">
              <button type="button" onClick={startFilm} className="reel-cta btn-press group">
                <span className="reel-cta-icon grid size-14 place-items-center rounded-pill bg-on-primary text-ink md:size-16">
                  {mode === 'ended' ? (
                    <RotateCcw aria-hidden="true" className="size-6" />
                  ) : (
                    <Play aria-hidden="true" className="size-6 translate-x-0.5 fill-current" />
                  )}
                </span>
                <span className="text-lg font-bold md:text-xl">
                  {mode === 'ended' ? t('showreel.replay') : t('showreel.watch_with_sound')}
                </span>
              </button>
            </div>
          )}

          {/* Teaser: pause / play the background loop (only when it autoplays). */}
          {!showFilm && autoplay && near && (
            <button
              type="button"
              onClick={() => setLoopPaused((p) => !p)}
              className="reel-btn absolute end-4 bottom-4 md:end-6 md:bottom-6"
              aria-pressed={loopPaused}
            >
              {loopPaused ? (
                <Play aria-hidden="true" className="size-4 fill-current" />
              ) : (
                <Pause aria-hidden="true" className="size-4" />
              )}
              <span className="sr-only">{loopPaused ? t('showreel.play_loop') : t('showreel.pause_loop')}</span>
            </button>
          )}

          {/* Film controls: glass bar. Layout follows the reading direction; the seek bar stays LTR. */}
          {showFilm && (
            <div className="reel-bar absolute inset-x-3 bottom-3 md:inset-x-6 md:bottom-6">
              <div className="glass-card reel-bar-inner flex items-center gap-2 p-2 md:gap-3">
                <button type="button" onClick={togglePlay} className="reel-btn">
                  {playing ? (
                    <Pause aria-hidden="true" className="size-4" />
                  ) : (
                    <Play aria-hidden="true" className="size-4 fill-current" />
                  )}
                  <span className="sr-only">{playing ? t('showreel.pause') : t('showreel.play')}</span>
                </button>
                <button type="button" onClick={toggleMute} className="reel-btn" aria-pressed={muted}>
                  {muted ? (
                    <VolumeX aria-hidden="true" className="size-4" />
                  ) : (
                    <Volume2 aria-hidden="true" className="size-4" />
                  )}
                  <span className="sr-only">{muted ? t('showreel.unmute') : t('showreel.mute')}</span>
                </button>
                <div dir="ltr" className="flex min-w-0 flex-1 items-center gap-3">
                  <bdi className="hidden shrink-0 text-meta font-bold tabular-nums sm:inline">{clock(time)}</bdi>
                  <input
                    type="range"
                    min={0}
                    max={duration || 0}
                    step={0.1}
                    value={Math.min(time, duration || 0)}
                    onChange={(e) => seek(Number(e.currentTarget.value))}
                    aria-label={t('showreel.seek')}
                    aria-valuetext={`${clock(time)} / ${clock(duration)}`}
                    className="reel-range min-w-0 flex-1"
                    style={{ '--reel-progress': `${progress}%` } as CSSProperties}
                  />
                  <bdi className="shrink-0 text-meta font-bold text-on-primary/75 tabular-nums">{clock(duration)}</bdi>
                </div>
                {reel.youtube_url && (
                  <a
                    href={reel.youtube_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="reel-btn reel-btn-wide hidden md:inline-flex"
                  >
                    <BrandIcon name="youtube" className="size-4" />
                    <span>{t('showreel.watch_on_youtube')}</span>
                  </a>
                )}
                <button type="button" onClick={toggleFullscreen} className="reel-btn" aria-pressed={fullscreen}>
                  {fullscreen ? (
                    <Minimize aria-hidden="true" className="size-4" />
                  ) : (
                    <Maximize aria-hidden="true" className="size-4" />
                  )}
                  <span className="sr-only">
                    {fullscreen ? t('showreel.exit_fullscreen') : t('showreel.fullscreen')}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* "Watch on YouTube" under the frame (phones, and before the film starts). */}
      {reel.youtube_url && (
        <p className={cn('container-page mt-4 flex justify-end', showFilm && 'md:hidden')}>
          <a
            href={reel.youtube_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-meta font-bold text-link hover:underline"
            lang={locale}
          >
            <BrandIcon name="youtube" className="size-4" />
            {t('showreel.watch_on_youtube')}
          </a>
        </p>
      )}
    </div>
  );
}
