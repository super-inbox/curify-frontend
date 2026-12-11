import Link from 'next/link';
import { getCanonicalPath } from '@/lib/canonical';
import { CHARACTER_COLLECTIONS } from '@/lib/character_collections';
import { buildNanoFeedCards, buildTemplateImageGridItems } from '@/lib/nano_page_data';
import { nanoRegistry } from '@/lib/nano_utils';
import { getImageViewsForTemplate } from '@/lib/nano_example_utils';
import { toTemplateStripCard } from '@/lib/nano_pure';
import type { PageLocale } from '@/lib/locale_utils';
import ExampleImagesGrid from '@/app/[locale]/(static)/nano-template/[slug]/ExampleImagesGrid';
import TemplateStrip from './TemplateStrip';

export default function CharacterCollections({ locale, contentLocale, translate }: { locale: string; contentLocale: PageLocale; translate: (key: string) => string }) {
  const zh = locale === 'zh';
  return <div className="mx-auto max-w-[1600px] px-4 pb-8 sm:px-6 lg:px-8">
    <nav aria-label={zh ? '选择角色内容分类' : 'Choose a character collection'} className="mb-6 flex flex-wrap gap-2">
      {CHARACTER_COLLECTIONS.map(group => <a key={group.id} href={`#${group.id}`} className="rounded-full border border-purple-100 bg-purple-50 px-4 py-2 text-sm font-semibold text-purple-700 hover:bg-purple-100">{zh ? group.zh : group.en}</a>)}
    </nav>
    {CHARACTER_COLLECTIONS.map(group => {
      const cards = buildNanoFeedCards(nanoRegistry, contentLocale, { templateIds: [...group.templateIds], perTemplateMaxImages: 1, strictLocale: false, translate, limit: group.templateIds.length }).map(toTemplateStripCard);
      const examples = group.templateIds.flatMap(id => buildTemplateImageGridItems(getImageViewsForTemplate(nanoRegistry, id, contentLocale).slice(0, 1))).slice(0, 4);
      return <section key={group.id} id={group.id} className="mb-10 scroll-mt-6" aria-labelledby={`${group.id}-heading`}>
        <h2 id={`${group.id}-heading`} className="text-2xl font-semibold tracking-tight text-neutral-900">{zh ? group.zh : group.en}</h2>
        <p className="mt-2 mb-4 max-w-3xl text-sm leading-6 text-neutral-600">{zh ? group.descriptionZh : group.description}</p>
        <ExampleImagesGrid items={examples} locale={locale} fixedCols={4} showAllExamples desktopOpensExample showCaption imageContext={zh ? group.zh : group.en} />
        <h3 className="mt-5 mb-3 text-base font-semibold text-neutral-900">{zh ? '选择具体模板' : 'Choose a template'}</h3>
        <TemplateStrip cards={cards} trackPrefix={`character-collection:${group.id}`} maxRows={group.templateIds.length} />
        {group.id === 'mbti-characters' && <Link href={getCanonicalPath(locale, '/topics/mbti')} className="mt-3 inline-block text-sm font-semibold text-purple-700 underline">{zh ? '浏览更多 MBTI 人物内容 →' : 'Explore more MBTI character visuals →'}</Link>}
        {group.id === 'character-design' && <Link href={getCanonicalPath(locale, '/topics/character-ip')} className="mt-3 inline-block text-sm font-semibold text-purple-700 underline">{zh ? '浏览更多角色 IP 设计 →' : 'Explore more character IP design →'}</Link>}
      </section>;
    })}
  </div>;
}
