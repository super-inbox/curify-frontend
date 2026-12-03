export type CuratedQueryCardData = { id: string; family: string; query: string };
export function curatedQueryHref(locale: string, card: CuratedQueryCardData): string {
  const prefix = locale === 'en' ? '' : `/${locale}`;
  return `${prefix}/search?${new URLSearchParams({q: card.query, source: 'curated-query', query_id: card.id})}`;
}
