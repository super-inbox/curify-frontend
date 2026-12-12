import catalog from './curatedSearchQueries.json';
import type { RawNanoImageRecord } from './nano_pure';

import type { CuratedQueryCardData } from './curatedQueryLink';
export type { CuratedQueryCardData } from './curatedQueryLink';
type Query = { id: string; family: string; status: string; topics: string[]; tags: string[]; requiredTags: string[]; locales: Partial<Record<string, string>>; source: string; variant?: string };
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
const growthTasks: Record<string, string[]> = {
  "template-industrial-design-concept-sketch": [
    "task:industrial-concept"
  ],
  "template-food-product-packaging-design": [
    "task:food-packaging"
  ],
  "template-chocolate-giftbox-packaging": [
    "task:food-packaging"
  ],
  "template-middle-eastern-lifestyle-gift-box": [
    "task:food-packaging"
  ],
  "template-interior-design-mood-board-generator": [
    "task:interior-moodboard"
  ],
  "template-interior-design-moodboard": [
    "task:interior-moodboard"
  ],
  "template-whimsical-travel-map": [
    "task:travel-map"
  ],
  "template-world-travel-map-illustration": [
    "task:travel-map"
  ],
  "template-tourist-spot-watercolor-map-infographic": [
    "task:travel-map"
  ],
  "template-watercolor-world-map-illustration": [
    "task:travel-map"
  ],
  "template-3d-region-landmark-map": [
    "task:travel-map"
  ],
  "template-cuisine-food-vocab-poster": [
    "task:cuisine-poster"
  ],
  "template-recipe": [
    "task:recipe-guide"
  ],
  "template-premium-recipe-card-infographic": [
    "task:recipe-guide"
  ],
  "template-food-recipe-tip-infographic": [
    "task:recipe-guide"
  ],
  "template-houseplant-care-guide-infographic": [
    "task:plant-care"
  ],
  "template-pet-care-guide": [
    "task:pet-care"
  ],
  "template-home-lifestyle-guide-infographic": [
    "task:lifestyle-guide"
  ],
  "template-lifestyle-info-card": [
    "task:lifestyle-guide"
  ],
  "template-lifestyle-watercolor-infographic": [
    "task:lifestyle-guide"
  ],
  "template-lifestyle-habit-infographic": [
    "task:lifestyle-guide"
  ],
  "template-history-timeline-infographic": [
    "task:history-timeline"
  ],
  "template-historical-evolution-timeline-infographic": [
    "task:history-timeline"
  ],
  "template-serpentine-timeline-infographic": [
    "task:history-timeline"
  ],
  "template-watercolor-travel-journal-collage": [
    "task:travel-journal"
  ],
  "template-vintage-travel-scrapbook-poster": [
    "task:travel-journal"
  ],
  "template-nutrition-food-guide-poster": [
    "task:nutrition-guide"
  ],
  "template-travel-packing-guide-infographic": [
    "task:travel-packing"
  ],
  "template-ip-character-expression-sheet": [
    "task:character-expression"
  ],
  "template-9-grid-ecommerce-product-lifestyle-moodboard": [
    "task:product-moodboard"
  ]
};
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
  for (const task of [...(templateTasks[image.template_id] ?? []), ...(growthTasks[image.template_id] ?? [])]) tags.add(task);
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
  // Stable surface-level variety: short exploration and precise long queries
  // both receive distribution, without adjacent near-duplicate family cards.
  const seed = images.reduce((n, image) => [...image.id].reduce((v,c) => (v*31+c.charCodeAt(0))>>>0,n),0);
  const preferredVariant = seed % 2 ? 'short' : 'long';
  const seen = new Set<string>();
  return candidates.filter(q => best.has(q.id))
    .sort((a,b) => best.get(b.id)! - best.get(a.id)! || Number(b.variant===preferredVariant)-Number(a.variant===preferredVariant) || a.id.localeCompare(b.id))
    .filter(q => { if (seen.has(q.family)) return false; seen.add(q.family); return true; })
    .slice(0, Math.max(0, Math.min(3, limit)))
    .map(q => ({ id: q.id, family: q.family, query: q.locales[locale]! }));
}

/** Footer exploration uses the topic's library, not the current example's
 * subject/capability. Keep the stricter example matcher above for inline cards. */
export function recommendTopicCuratedQueries(
  topics: readonly string[], locale: string, limit = 6,
): CuratedQueryCardData[] {
  if (process.env.CURATED_QUERY_CARDS_ENABLED === 'false' || !['en', 'zh'].includes(locale)) return [];
  const orderedTopics = [...new Set(topics.map(topic => topic.trim().toLowerCase()).filter(Boolean))];
  const rank = (query: Query) => Math.min(...query.topics.map(topic => orderedTopics.indexOf(topic)).filter(index => index >= 0));
  const seen = new Set<string>();
  return CURATED_QUERIES.filter(query => query.status === 'active' && query.locales[locale] && Number.isFinite(rank(query)))
    .sort((a, b) => rank(a) - rank(b) || Number(b.variant === 'long') - Number(a.variant === 'long') || a.id.localeCompare(b.id))
    .filter(query => { if (seen.has(query.family)) return false; seen.add(query.family); return true; })
    .slice(0, Math.max(0, Math.min(6, limit)))
    .map(query => ({ id: query.id, family: query.family, query: query.locales[locale]! }));
}
