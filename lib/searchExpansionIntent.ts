import {FORMAT_TOKENS} from './searchSubject';
import {CONCEPT_SYNONYMS} from './template_concept_expansion';

const stop = new Set(['a', 'an', 'the', 'and', 'or', 'for', 'with', 'of', 'in', 'to', 'create', 'make', 'generate', 'design']);
// Output synonyms describe capabilities, not broad topical associations.
const formats = [
  ['infographic', 'diagram', 'chart', 'visual guide', 'illustrated guide', 'anatomical guide', 'anatomical illustration'],
  ['poster', 'wallpaper', 'wall art'],
  ['flashcard', 'vocabulary card', 'learning card', 'knowledge card', 'word card'],
  ['sticker', 'sticker pack', 'sticker sheet'],
  ['character profile', 'character card', 'character sheet', 'character design specification sheet'],
  ['packaging', 'package', 'label', 'box'],
  ['map', 'travel map'],
  ['tutorial', 'guide', 'step by step', 'how to'],
  ['timeline'],
  ['comparison', 'versus'],
  ['photo', 'photograph', 'photography', 'portrait'],
];
const formatWords = new Set([...FORMAT_TOKENS, 'chart', 'sticker', 'profile', 'guide', 'tutorial', 'map', 'timeline', 'comparison', 'versus', 'photograph', 'photography', 'portrait']);
const isFormatWord = (word: string) => formatWords.has(word) || (word.endsWith('s') && formatWords.has(word.slice(0, -1)));
const aliases: Record<string, string[]> = {
  fitness: ['fitness', 'exercise', 'workout', 'gym', 'training', 'muscle'],
  anatomy: ['anatomy', 'anatomical', 'muscle activation', 'muscle diagram'],
  anatomical: ['anatomy', 'anatomical', 'muscle activation', 'muscle diagram'],
};
const normalize = (s: string) => s.toLowerCase().replace(/[-_]/g, ' ');
const contains = (text: string, term: string) => new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`, 'i').test(text);

/** Content subject excludes recognized output phrases, including their modifiers. */
export function searchIntentSubjects(query: string): string[] {
  const q = normalize(query);
  return (q.match(/[a-z]+/g) ?? []).filter(t => !stop.has(t) && !isFormatWord(t)
    && !(t === 'character' && /character (?:profile|card|sheet|design specification sheet)/.test(q))
    && !(['vocabulary', 'learning', 'knowledge', 'word'].includes(t) && /\b(?:cards?|flashcards?)\b/.test(q)));
}

/** Split distinct requested outputs and carry a shared subject into bare outputs. */
export function splitSearchIntents(query: string): string[] {
  const q = normalize(query);
  const clauses = q.split(/\s+(?:and|or)\s+/);
  if (clauses.length < 2 || !clauses.every(clause => formats.some(group => group.some(term => contains(clause, term))))) return [q];
  const shared = searchIntentSubjects(clauses[0]);
  return clauses.map(clause => searchIntentSubjects(clause).length || !shared.length ? clause : `${shared.join(' ')} ${clause}`);
}

/** Cheap semantic output variants, with the user's subject preserved on every path. */
export function searchIntentRetrievalQueries(query: string): string[] {
  return [...new Set(splitSearchIntents(query).flatMap(clause => {
    const subject = searchIntentSubjects(clause).join(' ');
    return [clause, ...formats.filter(group => group.some(term => contains(clause, term)))
      .flatMap(group => group.map(term => `${subject} ${term}`.trim()))];
  }))].slice(0, 16);
}

/** Keep the original subject AND requested output when adding expanded results.
 * Multi-output requests may match either output; unrelated format-only matches
 * never qualify. Existing multilingual gates remain authoritative.
 * Template capabilities may use category synonyms; Gallery images must carry
 * their own subject rather than inherit a category from a retrieval tag.
 */
export function makeSearchExpansionIntent(query: string, kind: 'template' | 'gallery' = 'template'): (evidence: string, outputEvidence?: string) => boolean {
  const q = normalize(query);
  // Separate explicit tasks (cat stickers AND dog portraits) should not
  // require one candidate to depict both subjects. Shared-subject requests
  // continue through the combined output check below.
  const clauses = splitSearchIntents(query);
  if (clauses.length > 1) {
    const gates = clauses.map(clause => makeSearchExpansionIntent(clause, kind));
    return (evidence: string, outputEvidence?: string): boolean => gates.some(gate => gate(evidence, outputEvidence));
  }
  const tokens: string[] = q.match(/[a-z]+/g) ?? [];
  const subjects = searchIntentSubjects(query);
  const groups = subjects.map(t => {
    const entry = CONCEPT_SYNONYMS[t];
    const synonyms = kind === 'template' && !entry?.suppressWhen?.some(word => tokens.includes(word))
      ? entry?.synonyms ?? [] : [];
    return aliases[t] ?? [t, ...synonyms];
  });
  const requestedFormats = formats.filter(group => group.some(term => contains(q, term)));
  const multipleOutputs = /\b(?:and|or)\b/.test(q) && requestedFormats.length > 1;
  return (evidence: string, outputEvidence?: string) => {
    if (!/^[\x20-\x7e]+$/.test(query)) return true;
    const text = normalize(evidence);
    if (!groups.every(group => group.some(term => contains(text, term)))) return false;
    const output = normalize(outputEvidence ?? evidence);
    const matches = requestedFormats.map(group => group.some(term => contains(output, term))
      || (group[0] === 'infographic' && /guide/.test(output) && /anatom(?:y|ical)/.test(text)));
    return multipleOutputs ? matches.some(Boolean) : matches.every(Boolean);
  };
}
