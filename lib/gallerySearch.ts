import type { NanoPromptBase } from "@/types/nanoPrompts";
type GalleryRecord = { id: number; title: string; description?: string; promptText?: string; prompt?: string; imageUrl?: string; imageURL?: string; tags?: string[]; aliases?: string[] };
const normalize = (text: string) => (text ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const irregularPlurals: Record<string, string> = { women: 'woman', men: 'man', people: 'person' };
const stem = (word: string) => irregularPlurals[word] ?? (/^[a-z]{4,}s$/.test(word) ? word.slice(0, -1) : word);
const tokens = (text: string) => normalize(text).split(/\s+/).filter(Boolean).map(stem);
const stop = new Set(['a', 'an', 'the', 'of', 'with', 'and', 'for', 'create', 'generate', 'please']);
export function createGallerySearchIndex(records: readonly GalleryRecord[]) {
  return records.filter(record => !(record.tags ?? []).includes('revealing-female')).map(record => {
    const title = tokens(record.title), tags = tokens((record.tags ?? []).join(' '));
    const description = tokens(record.description ?? '');
    const all = new Set([...title, ...tags, ...description, ...tokens(record.promptText ?? record.prompt ?? ''), ...tokens((record.aliases ?? []).join(' '))]);
    return { record, title: new Set(title), tags: new Set(tags), description: new Set(description), all };
  });
}
export function searchGalleryIndex(index: ReturnType<typeof createGallerySearchIndex>, query: string, limit = 24): NanoPromptBase[] {
  const terms = [...new Set(tokens(query).filter(term => !stop.has(term)))];
  if (!terms.length) return [];
  const has = (set: Set<string>, term: string) => set.has(term) || (/[^\x00-\x7F]/.test(term) && [...set].some(word => word.includes(term)));
  return index.filter(entry => terms.every(term => has(entry.all, term)))
    .map(entry => ({ entry, score: terms.reduce((score, term) => score + (has(entry.title, term) ? 8 : 0) + (has(entry.tags, term) ? 5 : 0) + (has(entry.description, term) ? 3 : 0), 0) }))
    .sort((a, b) => b.score - a.score || b.entry.record.id - a.entry.record.id)
    .slice(0, limit).map(({ entry: { record } }) => ({ id: record.id, title: record.title ?? `Prompt ${record.id}`, description: record.description ?? '', prompt: record.promptText ?? record.prompt ?? '', imageURL: record.imageURL ?? record.imageUrl ?? '', tags: record.tags ?? [] }));
}
export function mixSearchExamples<T>(examples: readonly T[], gallery: readonly NanoPromptBase[]) {
  const mixed: ({kind: 'example'; item: T} | {kind: 'gallery'; item: NanoPromptBase})[] = [];
  const seen = new Set<number>();
  const uniqueGallery = gallery.filter(item => { if (seen.has(item.id)) return false; seen.add(item.id); return true; });
  for (let i = 0; i < Math.max(examples.length, uniqueGallery.length); i++) {
    if (i < examples.length) mixed.push({kind:'example',item:examples[i]});
    if (i < uniqueGallery.length) mixed.push({kind:'gallery',item:uniqueGallery[i]});
  }
  return mixed;
}
