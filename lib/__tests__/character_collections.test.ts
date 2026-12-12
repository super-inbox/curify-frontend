import { describe, expect, it } from 'vitest';
import { CHARACTER_COLLECTIONS, getCharacterCollection, hasCharacterCollections } from '../character_collections';
import templates from '@/public/data/nano_templates.json';
import examples from '@/public/data/nano_inspiration.json';

describe('character collection navigation', () => {
  it('curates real, unique templates with existing artwork and a single return destination', () => {
    const seen = new Set<string>();
    for (const group of CHARACTER_COLLECTIONS) {
      for (const id of group.templateIds) {
        expect(seen.has(id), id).toBe(false); seen.add(id);
        expect(templates.some(t => t.id === id), id).toBe(true);
        expect(examples.some(e => e.template_id === id && (e.asset?.preview_image_url || e.asset?.image_url)), id).toBe(true);
        expect(getCharacterCollection(id)?.id).toBe(group.id);
      }
    }
  });
  it('does not classify unrelated biography or production tools as character cards', () => {
    expect(getCharacterCollection('template-artist-biography-infographic')).toBeUndefined();
    expect(getCharacterCollection('template-fashion-nail-art-design')).toBeUndefined();
  });
  it('limits the authored grouping to English and Chinese', () => {
    expect(hasCharacterCollections('en')).toBe(true);
    expect(hasCharacterCollections('zh')).toBe(true);
    expect(hasCharacterCollections('fr')).toBe(false);
  });
});
