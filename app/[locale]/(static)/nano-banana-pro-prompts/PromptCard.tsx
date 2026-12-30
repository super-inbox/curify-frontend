'use client';
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import CdnImage from '@/app/[locale]/_components/CdnImage';
import GalleryCardActions from '@/app/[locale]/_components/GalleryCardActions';
import type { PromptCardData } from "@/lib/prompt-card";
import { useClickTracking } from '@/services/useTracking';
const PLACEHOLDER_IMAGE =
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1064&auto=format&fit=crop';

const normalizeCdnImageUrl = (imageUrl: string | null | undefined): string => {
  if (!imageUrl) return '/images/default-prompt-image.jpg';
  if (imageUrl.includes('static/images/')) {
    return imageUrl.replace('/static/images/', '/images/');
  }
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  if (imageUrl.startsWith('/images/')) return imageUrl;
  if (!imageUrl.startsWith('/')) return `/images/${imageUrl}`;
  if (!imageUrl.includes('/images/')) return imageUrl.replace('/', '/images/');
  return imageUrl;
};


export default function PromptCard({prompt,trackingId,imageAspect="portrait",deferImage=false}:{deferImage?:boolean;prompt:PromptCardData;trackingId?:string;imageAspect?:"square"|"portrait"}) {
  const locale=useLocale();
  const [hasImgError,setHasImgError]=useState(false);
  const normalizedUrl=normalizeCdnImageUrl(prompt.imageURL);
  const trackClick=useClickTracking(trackingId ?? `nano_banana_prompts:${prompt.id}`,'nano_gallery','cards');
  const href=`/nano-banana-pro-prompts/${prompt.id}`;
  return <div data-browse-preview={JSON.stringify({title:prompt.title,image:normalizedUrl,createHref:`/${locale}${href}`,detailHref:`/${locale}${href}`,kind:'gallery'})} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
    <Link prefetch={false} href={href} onClick={trackClick} className="relative block shrink-0 overflow-hidden" aria-label={`View details for ${prompt.title}`}>
      <div className={`[content-visibility:auto] relative w-full overflow-hidden bg-gray-100 ${imageAspect === "square" ? "aspect-square" : "aspect-[3/4]"}`}>
        <CdnImage loading="lazy" decoding="async" fetchPriority={deferImage ? "low" : undefined} src={hasImgError?PLACEHOLDER_IMAGE:normalizedUrl} alt={prompt.title} fill className="object-cover transition-transform duration-500 group-hover:scale-105" onError={()=>setHasImgError(true)}/>
        {!!prompt.tags?.length&&<div className="absolute left-2 right-2 top-2 flex flex-wrap justify-end gap-1">{prompt.tags.slice(0,2).map(tag=><span key={tag} className="rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">{tag}</span>)}</div>}
      </div>
    </Link>
    <div className="flex flex-1 flex-col px-3 py-2">
      <Link prefetch={false} href={href} onClick={trackClick}><h3 className="min-h-10 line-clamp-2 text-sm font-semibold leading-5 text-gray-900">{prompt.title}</h3></Link>
      <div className="mt-auto pt-2"><GalleryCardActions id={prompt.id} title={prompt.title} locale={locale}/></div>
    </div>
  </div>;
}
