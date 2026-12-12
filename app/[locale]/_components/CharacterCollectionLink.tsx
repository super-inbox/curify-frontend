import Link from 'next/link';
import { getCanonicalPath } from '@/lib/canonical';
import { getCharacterCollection, hasCharacterCollections } from '@/lib/character_collections';

export default function CharacterCollectionLink({ templateId, locale }: { templateId: string; locale: string }) {
  const group = getCharacterCollection(templateId);
  if (!group || !hasCharacterCollections(locale)) return null;
  return <nav aria-label={locale === 'zh' ? '角色模板分类' : 'Character template collection'} className="mt-4 text-sm">
    <Link href={getCanonicalPath(locale, `/topics/character#${group.id}`)} className="font-semibold text-purple-700 underline hover:text-purple-900">
      {locale === 'zh' ? `← 浏览更多${group.zh}` : `← Browse more ${group.en.toLowerCase()}`}
    </Link>
  </nav>;
}
