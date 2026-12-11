'use client';

import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useSite } from '@/components/providers/SiteProvider';
import { useDialog } from '@/lib/a11y/useDialog';
import type { ProjectImage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { imageSource } from '@/lib/images';
import { interpolate } from '@/lib/site/format';

const ZOOM = 2.2;
const SWIPE = 50;

/**
 * Full-screen photo viewer (loaded on first open by ProjectGallery). Dark scrim in both themes, focus
 * trap + Esc + scroll lock (useDialog), counter "3 of 12", caption, previous / next buttons on the
 * reading sides, keyboard arrows that follow the reading direction (RTL: ← = next), swipe, and zoom
 * (double click / button / + −) with drag-to-pan while zoomed. Neighbouring photos are preloaded.
 * The stage is keyed by the photo, so every photo starts unzoomed and centred.
 */
export default function Lightbox({
  photos,
  index,
  onIndex,
  onClose,
  projectTitle,
}: {
  photos: ProjectImage[];
  index: number | null;
  onIndex: (index: number) => void;
  onClose: () => void;
  projectTitle: string;
}) {
  const { t, locale } = useSite();
  const rtl = locale === 'ar';
  const open = index !== null;
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialog(dialog, open, onClose);

  const count = photos.length;
  const go = useCallback(
    (delta: number) => {
      if (index === null || count < 2) return;
      onIndex((index + delta + count) % count);
    },
    [index, count, onIndex],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(rtl ? -1 : 1);
      else if (event.key === 'ArrowLeft') go(rtl ? 1 : -1);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, go, rtl]);

  if (index === null) return null;
  const photo = photos[index];
  if (!photo) return null;

  const neighbours = count > 1 ? [photos[(index + 1) % count], photos[(index - 1 + count) % count]] : [];
  const counter = interpolate(t('work.counter'), { current: index + 1, total: count });

  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-lenis-prevent
      className="lightbox fixed inset-0 z-[70] flex flex-col bg-(--scrim) text-on-primary backdrop-blur-md"
    >
      <h2 id={titleId} className="sr-only">
        {t('work.lightbox_label')}: {projectTitle}
      </h2>

      <Stage
        key={index}
        photo={photo}
        projectTitle={projectTitle}
        rtl={rtl}
        go={go}
        counter={counter}
        hasNeighbours={count > 1}
        onClose={onClose}
        labels={{
          close: t('misc.close'),
          zoomIn: t('work.zoom_in'),
          zoomOut: t('work.zoom_out'),
          previous: t('work.previous'),
          next: t('work.next'),
        }}
      />

      {/* Preload the neighbours at the same size. */}
      <div aria-hidden="true" className="pointer-events-none absolute size-px overflow-hidden opacity-0">
        {neighbours.map((p) => (
          <Image
            key={p.url}
            src={imageSource(p)}
            alt=""
            width={p.width ?? 1600}
            height={p.height ?? 1067}
            sizes="100vw"
            quality={85}
            loading="eager"
          />
        ))}
      </div>
    </div>
  );
}

function Stage({
  photo,
  projectTitle,
  rtl,
  go,
  counter,
  hasNeighbours,
  onClose,
  labels,
}: {
  photo: ProjectImage;
  projectTitle: string;
  rtl: boolean;
  go: (delta: number) => void;
  counter: string;
  hasNeighbours: boolean;
  onClose: () => void;
  labels: { close: string; zoomIn: string; zoomOut: string; previous: string; next: string };
}) {
  const [zoomed, setZoomed] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const setZoom = useCallback((on: boolean) => {
    setZoomed(on);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === '+' || event.key === '=') setZoom(true);
      else if (event.key === '-') setZoom(false);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setZoom]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    drag.current = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
    setDragging(zoomed);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || !zoomed) return;
    const box = event.currentTarget.getBoundingClientRect();
    const maxX = (box.width * (ZOOM - 1)) / 2;
    const maxY = (box.height * (ZOOM - 1)) / 2;
    setPan({
      x: Math.max(-maxX, Math.min(maxX, start.panX + event.clientX - start.x)),
      y: Math.max(-maxY, Math.min(maxY, start.panY + event.clientY - start.y)),
    });
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    drag.current = null;
    setDragging(false);
    if (!start || zoomed) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    // Swipe towards the reading end = next (LTR: right-to-left drag; RTL: left-to-right).
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) go(dx < 0 !== rtl ? 1 : -1);
  };

  return (
    <>
      {/* Top bar: counter (start) | zoom + close (end). Close is first in the focus order. */}
      <div className="relative z-10 flex items-center justify-between gap-3 p-3 sm:p-5">
        <p className="rounded-pill bg-on-primary/10 px-3 py-1.5 text-meta font-bold" aria-live="polite">
          <bdi>{counter}</bdi>
        </p>
        <div className="flex flex-row-reverse items-center gap-2">
          <button type="button" onClick={onClose} className="lightbox-btn">
            <X aria-hidden="true" className="size-6" />
            <span className="sr-only">{labels.close}</span>
          </button>
          <button type="button" onClick={() => setZoom(!zoomed)} className="lightbox-btn" aria-pressed={zoomed}>
            {zoomed ? (
              <ZoomOut aria-hidden="true" className="size-5" />
            ) : (
              <ZoomIn aria-hidden="true" className="size-5" />
            )}
            <span className="sr-only">{zoomed ? labels.zoomOut : labels.zoomIn}</span>
          </button>
        </div>
      </div>

      <div className="relative min-h-0 flex-1 px-3 sm:px-20">
        <div
          className={cn(
            'relative size-full touch-none select-none',
            zoomed ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in',
          )}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            drag.current = null;
            setDragging(false);
          }}
          onDoubleClick={() => setZoom(!zoomed)}
        >
          <div
            className="lightbox-photo absolute inset-0"
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoomed ? ZOOM : 1})`,
              transition: dragging ? 'none' : undefined,
            }}
          >
            <Image
              src={imageSource(photo)}
              alt={photo.alt || projectTitle}
              fill
              sizes="100vw"
              quality={85}
              loading="eager"
              placeholder={photo.placeholder ? 'blur' : 'empty'}
              blurDataURL={photo.placeholder ?? undefined}
              className="object-contain"
              draggable={false}
            />
          </div>
        </div>

        {hasNeighbours && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="lightbox-btn absolute start-3 top-1/2 -translate-y-1/2 sm:start-5"
            >
              <ChevronLeft aria-hidden="true" className="size-6 rtl:-scale-x-100" />
              <span className="sr-only">{labels.previous}</span>
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="lightbox-btn absolute end-3 top-1/2 -translate-y-1/2 sm:end-5"
            >
              <ChevronRight aria-hidden="true" className="size-6 rtl:-scale-x-100" />
              <span className="sr-only">{labels.next}</span>
            </button>
          </>
        )}
      </div>

      <div className="relative z-10 flex min-h-16 items-center justify-center px-5 py-4 text-center">
        {photo.caption && <p className="measure text-pretty text-on-primary/85">{photo.caption}</p>}
      </div>
    </>
  );
}
