'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { X } from 'lucide-react';
import CdnImage from './CdnImage';
import BrowsePreviewForm from './BrowsePreviewForm';
import ShareButton from './ShareButton';
import { createPreviewShare, rememberPreviewShare } from '@/lib/browsePreviewShare';
import { useAtomValue } from 'jotai';
import { usePathname } from "next/navigation";
import { assignVisitor, experiment, exposureKey } from "@/lib/browseExperiment";
import { useTracking } from "@/services/useTracking";
import { drawerAtom, modalAtom, userAtom } from '@/app/atoms/atoms';

type Preview = {
  title: string;
  image: string;
  createHref: string;
  detailHref: string;
  shareHref?: string | null;
  kind: string;
};

function PreviewShare({ item, zh }: { item: Preview; zh: boolean }) {
  const { trackOnUnload } = useTracking();
  const [share] = useState(() => {
    const href = item.shareHref === undefined ? item.detailHref : item.shareHref;
    return href && typeof crypto.randomUUID === 'function'
      ? createPreviewShare(href, crypto.randomUUID())
      : null;
  });

  if (!share) return null;

  return (
    <ShareButton
      compact
      inlinePanel
      iconOnly
      ariaLabel={zh ? '分享这张图' : 'Share this image'}
      className="lg:hidden [&>button:first-child]:min-h-11 [&>button:first-child]:min-w-11 [&>button:first-child]:justify-center"
      url={share.url}
      title={item.title}
      onShared={() => {
        rememberPreviewShare(share.id);
        trackOnUnload({
          contentId: `browse-preview-share:sent:${share.id}`,
          actionType: 'share',
          contentType: 'menu_link',
        });
      }}
    />
  );
}
const readPreview = (node: Element): Preview | null => {
  try {
    const value = JSON.parse(node.getAttribute('data-browse-preview') || 'null');
    return value?.image && value?.createHref?.startsWith('/') && value?.detailHref?.startsWith('/')
      ? { ...value, createHref: value.createHref.replace(/^\/en(?=\/)/, ''), detailHref: value.detailHref.replace(/^\/en(?=\/)/, '') } : null;
  } catch { return null; }
};

export default function BrowsePreviewLocal({ locale }: { locale: string }) {
  const [selection, setSelection] = useState<Preview | null>(null);
  const [choices, setChoices] = useState<Preview[]>([]);
  const zh = locale.startsWith('zh');
  const [busy,setBusy] = useState(false);
  const drawer = useAtomValue(drawerAtom);
  const modal = useAtomValue(modalAtom);
  const path = usePathname();
  const userId = useAtomValue(userAtom)?.user_id;
  const {track, trackOnUnload} = useTracking();
  useEffect(() => {
    setSelection(null);
    setChoices([]);
    const assignment = assignVisitor(userId);
    if (!assignment || typeof IntersectionObserver === 'undefined') return;
    const {visitor,arm} = assignment;
    const record = (stage: string, kind: string) => {
      const view = stage === 'view';
      (view ? track : trackOnUnload)({
        contentId:[experiment,arm,visitor,stage,kind].join(':'),
        actionType:view?'view':'click',contentType:'menu_link',viewMode:'cards'
      });
    };
    let seen = false;
    function expose(item: Preview) {
      if (seen) return;
      seen = true;
      observer.disconnect();
      mutations.disconnect();
      try {
        if (!localStorage.getItem(exposureKey)) localStorage.setItem(exposureKey,String(Date.now()));
      } catch { /* Storage may be disabled after assignment. */ }
      record('view',item.kind);
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.25) continue;
        const item = readPreview(entry.target);
        if (item) { expose(item); break; }
      }
    },{threshold:0.25});
    const watch = (root: Element) => {
      if (root.matches('[data-browse-preview]')) observer.observe(root);
      root.querySelectorAll('[data-browse-preview]').forEach(card=>observer.observe(card));
    };
    const mutations = new MutationObserver(records => {
      for (const record of records) record.addedNodes.forEach(node=>{if(node instanceof Element)watch(node)});
    });
    mutations.observe(document.body,{childList:true,subtree:true});
    watch(document.body);
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target || target.closest('[role="dialog"],button,[data-browse-direct]')) return;
      const card = target.closest('[data-browse-preview]');
      if (!card) return;
      const anchor = target.closest('a');
      // Preserve explicit creation CTAs and modified/new-tab navigation.
      if (anchor && (anchor.hash === '#reproduce' || anchor.target === '_blank' || anchor.hasAttribute('download'))) return;
      const item = readPreview(card);
      if (!item) return;
      expose(item);
      record('click',item.kind);
      if (arm === 'A') return;
      event.preventDefault();
      event.stopPropagation();
      const grid = card.closest('.grid');
      const siblings = grid ? Array.from(grid.querySelectorAll('[data-browse-preview]')).map(readPreview).filter((p): p is Preview => !!p) : [];
      const unique = [...new Map([item, ...siblings].map(p => [p.detailHref, p])).values()].slice(0, 12);
      setChoices(unique);
      setSelection(item);
    };
    document.addEventListener('click', click, true);
    return () => {
      observer.disconnect();
      mutations.disconnect();
      document.removeEventListener('click', click, true);
    };
  }, [path,userId,track,trackOnUnload]);

  if (!selection) return null;

  return <Dialog unmount={false} open={!!selection && !drawer && !modal} onClose={() => {if(!busy)setSelection(null)}} className="fixed inset-0 z-[120]">
    <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" aria-hidden="true" />
    <div className="fixed inset-0 flex items-center justify-center p-0 sm:p-5">
      <DialogPanel className="relative flex max-h-dvh w-full max-w-[1040px] flex-col overflow-y-auto bg-white shadow-2xl sm:max-h-[92dvh] sm:rounded-3xl lg:flex-row lg:overflow-hidden">
        {selection && <>
          <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
            <PreviewShare key={selection.shareHref === null ? "unshareable" : selection.shareHref ?? selection.detailHref} item={selection} zh={zh} />
            <button autoFocus disabled={busy} aria-label={zh ? '关闭预览' : 'Close preview'} onClick={() => setSelection(null)} className="rounded-full border border-neutral-200 bg-white p-2 text-neutral-700 shadow-sm hover:bg-neutral-100 cursor-pointer"><X size={22} /></button>
          </div>
          <section className="min-w-0 flex-1 p-5 sm:p-8 lg:overflow-y-auto">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-purple-700">{zh ? '预览' : 'Preview'}</p>
            <DialogTitle className="pr-24 lg:pr-10 text-xl font-semibold leading-snug text-neutral-900 sm:text-2xl">{selection.title}</DialogTitle>
            <div className="relative mt-5 h-[42dvh] min-h-56 overflow-hidden rounded-2xl bg-neutral-50 lg:h-[53dvh]">
              <CdnImage src={selection.image} alt={selection.title} fill sizes="(min-width:1024px) 800px, 100vw" className="object-contain" />
            </div>
            {choices.length > 1 && <div className="mt-4 flex gap-3 overflow-x-auto pb-2" aria-label={zh ? '更多参考效果' : 'More visual examples'}>
              {choices.map(item => <button disabled={busy} key={item.detailHref} onClick={() => setSelection(item)} aria-label={item.title} aria-pressed={item.detailHref === selection.detailHref} className={`relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border-2 cursor-pointer ${item.detailHref === selection.detailHref ? 'border-purple-600 ring-2 ring-purple-100' : 'border-neutral-200'}`}>
                <CdnImage src={item.image} alt="" fill sizes="80px" className="object-cover" />
              </button>)}
            </div>}
          </section>
          <aside className="flex shrink-0 flex-col border-t border-neutral-200 bg-neutral-50 p-5 sm:p-8 lg:w-[400px] lg:border-l lg:border-t-0 lg:overflow-y-auto">
            <h2 className="text-2xl font-semibold text-neutral-900">{zh ? '做成你的作品' : 'Make it yours'}</h2>
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-purple-100 bg-white p-3">
              <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg"><CdnImage src={selection.image} alt="" fill sizes="56px" className="object-cover" /></div>
              <div className="min-w-0"><p className="text-xs text-purple-700">{selection.kind === 'gallery' ? (zh ? '灵感参考' : 'Gallery inspiration') : (zh ? '模板效果' : 'Template example')}</p><p className="mt-1 text-sm font-semibold text-neutral-900">{selection.title}</p></div>
            </div>
            <BrowsePreviewForm key={selection.detailHref} locale={locale} detailHref={selection.detailHref} createHref={selection.createHref} image={selection.image} onBusy={setBusy} />
            <div className="mt-3">
              <Link href={selection.detailHref} onClick={() => setSelection(null)} className="mt-3 block py-2 text-center text-sm font-medium text-blue-600 hover:underline">{zh ? '查看完整详情' : 'View full details'}</Link>
            </div>
          </aside>
        </>}
      </DialogPanel>
    </div>
  </Dialog>;
}
