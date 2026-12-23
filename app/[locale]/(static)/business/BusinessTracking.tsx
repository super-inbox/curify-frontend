'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useTracking } from '@/services/useTracking';
import type { BusinessLang } from './copy';

// Keep the copy server rendered; this boundary instruments only the page's
// explicit links and video playback, without duplicating shared form events.
export default function BusinessTracking({ lang, children }: { lang: BusinessLang; children: ReactNode }) {
  const { trackAction } = useTracking();
  const viewed = useRef<string | null>(null);
  const played = useRef(new Set<string>());

  useEffect(() => {
    if (viewed.current === lang) return;
    viewed.current = lang;
    played.current.clear();
    trackAction({ contentId: `business:${lang}`, contentType: 'page' }, 'view');
  }, [lang, trackAction]);

  return (
    <div id="business-page" lang={lang} className="mx-auto w-full max-w-[1160px] px-5 pb-16 text-neutral-900 sm:px-10"
      onClick={(event) => {
        const link = (event.target as Element).closest<HTMLElement>('[data-business-event]');
        if (!link || !event.currentTarget.contains(link)) return;
        // Closing an already-open brief is not a new inquiry intent.
        if (link.tagName === "SUMMARY" && link.parentElement?.hasAttribute("open")) return;
        trackAction({ contentId: `business:${lang}:${link.dataset.businessEvent}`, contentType: 'menu_link' }, 'click');
      }}
      onPlayingCapture={(event) => {
        const video = event.target as HTMLVideoElement;
        const id = video.dataset.businessVideo;
        if (!id || played.current.has(id)) return;
        played.current.add(id);
        trackAction({ contentId: `business:${lang}:video:${id}`, contentType: 'page' }, 'video_play');
      }}
    >{children}</div>
  );
}
