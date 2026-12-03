import catalog from './curatedSearchQueries.json';
import type { RawNanoImageRecord } from './nano_pure';

import type { CuratedQueryCardData } from './curatedQueryLink';
export type { CuratedQueryCardData } from './curatedQueryLink';
type Query = { id: string; family: string; status: string; topics: string[]; tags: string[]; requiredTags: string[]; locales: Partial<Record<string, string>>; source: string };
export const CURATED_QUERIES: readonly Query[] = catalog;

// Subject tags are grounded in this example, never its template's possible subjects.
const subjectAliases: Record<string, string[]> = {
  bluey: ['bluey', '布鲁伊'], miffy: ['miffy', '米菲'],
  'game-of-thrones': ['game of thrones', 'gameofthrones', '权力的游戏'],
  hsk: ['hsk', 'hsk1', 'hsk2', 'hsk3'], geography: ['geography', '地理'],
  coffee: ['coffee', '咖啡'], 'coffee-brewing': ['coffee brewing', '咖啡冲煮'],
  'sports-nutrition': ['sports nutrition', '运动营养'],
  'human-body': ['human body', '人体'],
  'learning-journey': ['learning and growth path', 'learning journey', '学习成长路径'],
};
// Output capabilities, not broad template topics. Kept separate from entity extraction.
const templateTasks: Record<string, string[]> = {
  'template-cartoon-character-map-learning-card': ['character-map'],
  'template-cartoon-mini-script-learning-card': ['story-dialogue'],
  'template-industrial-design-product-presentation-board': ['product-presentation'],
  'template-poetry-ink-wash-illustration': ['poetry-illustration'],
  'template-portrait-retouching-blueprint': ['portrait-retouching'],
  'template-hsk-bilingual-reading-text-lesson-poster': ['hsk-reading'],
  'template-annual-event-calendar-infographic': ['event-calendar'],
  'template-ip-character-expression-sheet': ['expression-sheet'],
  'template-chinese-character-learning-poster': ['chinese-character-learning'],
  'template-equipment-muscle-guide': ['fitness', 'anatomy'],
};
function hasPhrase(text: string, phrase: string): boolean {
  if (/[^\x00-\x7F]/.test(phrase)) return text.includes(phrase);
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}\\p{N}_])${escaped}($|[^\\p{L}\\p{N}_])`, 'iu').test(text);
}
export function getCuratedExampleTags(image: RawNanoImageRecord): Set<string> {
  const tags = new Set((image.tags ?? []).map(t => t.toLowerCase()));
  const text = [
    ...Object.values(image.locales ?? {}).map(l => l?.title ?? ''),
    ...Object.values(image.params ?? {}).map(v => String(v ?? '').slice(0, 1000)),
  ].join('\n').toLowerCase();
  for (const [tag, aliases] of Object.entries(subjectAliases)) {
    if (aliases.some(alias => hasPhrase(text, alias))) tags.add(tag);
  }
  for (const task of templateTasks[image.template_id] ?? []) tags.add(task);
  return tags;
}
export function recommendCuratedQueries(
  images: readonly RawNanoImageRecord[], locale: string, limit = 3,
): CuratedQueryCardData[] {
  // Only reviewed locale variants ship; no English card silently inserted into another language.
  if (process.env.CURATED_QUERY_CARDS_ENABLED === 'false' || (locale !== 'en' && locale !== 'zh')) return [];
  const candidates = CURATED_QUERIES.filter(q => q.status === 'active' && q.locales[locale]);
  const best = new Map<string, number>();
  for (const image of images) {
    const signals = getCuratedExampleTags(image);
    for (const q of candidates) {
      // Match all constraints on ONE example, never union different subjects across a topic page.
      if (!q.requiredTags.length || !q.requiredTags.every(tag => signals.has(tag))) continue;
      const score = new Set(q.tags.filter(tag => signals.has(tag))).size;
      if (score > 0) best.set(q.id, Math.max(score, best.get(q.id) ?? 0));
    }
  }
  const seen = new Set<string>();
  return candidates.filter(q => best.has(q.id))
    .sort((a,b) => best.get(b.id)! - best.get(a.id)! || a.id.localeCompare(b.id))
    .filter(q => { if (seen.has(q.family)) return false; seen.add(q.family); return true; })
    .slice(0, Math.max(0, Math.min(3, limit)))
    .map(q => ({ id: q.id, family: q.family, query: q.locales[locale]! }));
}
