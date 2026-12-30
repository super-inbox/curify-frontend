'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useTracking } from '@/services/useTracking';
import { curatedQueryHref, type CuratedQueryCardData } from '@/lib/curatedQueryLink';

export default function CuratedQueryCard({ card, locale, rank }: { card: CuratedQueryCardData; locale: string; rank: number }) {
  const { trackAction } = useTracking();
  const pathname = usePathname();
  const ref = useRef<HTMLAnchorElement>(null);
  const viewed = useRef<string | null>(null);
  const contentId = `curated-query:${card.id}:slot-${rank}:${locale}`;
  useEffect(() => {
    const key = `${pathname}:${contentId}`;
    if (!ref.current || viewed.current === key) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.5)) {
        viewed.current = key;
        trackAction({contentId, contentType: 'topic_capsule', viewMode: 'cards'}, 'view');
        observer.disconnect();
      }
    }, {threshold: 0.5});
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [contentId, pathname, trackAction]);
  const zh = locale === 'zh';
  return <Link prefetch={false} ref={ref} href={curatedQueryHref(locale, card)} data-curated-query={card.id}
    aria-label={`${zh ? '搜索' : 'Search'}: ${card.query}`}
    onClick={() => trackAction({contentId, contentType: 'topic_capsule', viewMode: 'cards'}, 'click')}
    className="flex h-full min-h-56 flex-col justify-between rounded-2xl border border-purple-200 bg-gradient-to-br from-purple-50 via-white to-amber-50 p-4 shadow-sm transition hover:border-purple-500 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-600">
    <span className="text-xs font-semibold text-purple-700">{zh ? '继续探索' : 'Explore an idea'}</span>
    <span className="my-6 text-lg font-bold leading-snug text-neutral-900">{card.query}</span>
    <span className="text-sm font-semibold text-purple-700">{zh ? '查看搜索结果 →' : 'Explore results →'}</span>
  </Link>;
}
