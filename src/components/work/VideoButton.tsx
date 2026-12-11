'use client';

import dynamic from 'next/dynamic';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { parseVideoUrl } from '@/lib/video';

// The dialog (and Motion) loads on first click, never in the initial bundle.
const VideoDialog = dynamic(() => import('@/components/ui/VideoDialog'), { ssr: false });

/**
 * A button that plays a YouTube / Vimeo link in the site's privacy-friendly video dialog
 * (youtube-nocookie / Vimeo dnt). Nothing from the provider loads before the click.
 */
export function VideoButton({
  url,
  title,
  className,
  children,
}: {
  url: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  const source = useMemo(() => parseVideoUrl(url), [url]);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  if (!source) return null;
  return (
    <>
      <button
        type="button"
        className={className}
        aria-haspopup="dialog"
        onClick={() => {
          setLoaded(true);
          setOpen(true);
        }}
      >
        {children}
      </button>
      {loaded && <VideoDialog source={source} open={open} close={close} title={title} />}
    </>
  );
}
