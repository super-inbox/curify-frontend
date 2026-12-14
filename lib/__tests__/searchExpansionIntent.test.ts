import {describe, expect, it} from 'vitest';
import {makeSearchExpansionIntent} from '../searchExpansionIntent';
import templates from '../../public/data/nano_templates.json';

describe('original intent survives expanded retrieval', () => {
  it.each([
    ['fitness anatomy guide infographic', 'Fitness anatomical illustrated guide with muscle diagrams', true],
    ['fitness anatomy guide infographic', 'Travel planning map and illustrated guide', false],
    ['fitness anatomy guide infographic', 'Fitness portrait of a muscular athlete', false],
    ['volcano vocabulary card', 'Volcano vocabulary flashcards', true],
    ['volcano vocabulary card', 'Animal vocabulary flashcards', false],
    ['wine label', 'Wine packaging label design', true],
    ['wine label', 'Shipping label printer', false],
    ['cat sticker pack', 'Cute cat sticker sheet', true],
    ['cat sticker pack', 'Cat studio photography portrait', false],
    ['cat sticker pack and character profile card', 'Cat character profile card', true],
    ['cat sticker pack and character profile card', 'Cat sticker sheet', true],
    ['cat sticker pack and character profile card', 'Dog sticker sheet', false],
    ['cat stickers and dog portrait', 'Cat sticker sheet', true],
    ['cat stickers and dog portrait', 'Dog studio portrait', true],
    ['cat stickers and dog portrait', 'Horse studio portrait', false],
    ['watercolor travel map', 'Watercolor illustrated travel map', true],
    ['watercolor travel map', 'Watercolor flower poster', false],
    ['watercolor travel map', 'Watercolor flower map', false],
    ['fitness anatomical infographic', 'Fitness nutrition infographic', false],
    ['korean vocabulary flashcards', 'Culinary vocabulary flashcards', false],
    ['poster', 'Landscape poster', true],
  ])('%s / %s -> %s', (query, evidence, accepted) => {
    expect(makeSearchExpansionIntent(query)(evidence)).toBe(accepted);
  });
  it('incidental prompt mentions cannot establish the output type', () => {
    expect(makeSearchExpansionIntent('wine label')('Wine region map with labels', '3D region landmark map')).toBe(false);
    expect(makeSearchExpansionIntent('wine label')('Wine bottle label', 'Bottle packaging label')).toBe(true);
  });
  it('keeps category expansion for template capabilities, not gallery identity', () => {
    expect(makeSearchExpansionIntent('sandwich poster')('Food poster')).toBe(true);
    expect(makeSearchExpansionIntent('sandwich poster', 'gallery')('Food poster')).toBe(false);
  });
  it('checks actual template capability across unrelated template families', () => {
    const fits = makeSearchExpansionIntent('fitness anatomy guide infographic');
    for (const id of ['template-equipment-muscle-guide', 'template-training-muscle-equipment']) {
      const template = templates.find(t => t.id === id)!;
      expect(fits(JSON.stringify(template.locales)), id).toBe(true);
    }
    for (const id of ['template-travel', 'template-mbti-ghibli', 'template-varieties-food-poster']) {
      const template = templates.find(t => t.id === id);
      expect(template, id).toBeDefined();
      expect(fits(JSON.stringify(template!.locales)), id).toBe(false);
    }
  });
});
