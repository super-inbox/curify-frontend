import { describe, expect, it } from 'vitest';
import templates from '@/public/data/nano_templates.json';
import examples from '@/public/data/nano_inspiration.json';
import { fillPrompt } from '@/lib/nano_pure';

const template = templates.find(t => t.id === 'template-custom-character-card')!;
const prompt = template.locales.en.base_prompt;
const names = [
  'Cassian Vance', 'Lyra Sparkfire', 'Seraphina Moonwhisper',
  'Alaric Vance', 'Elias Thorne', 'Lyra Thorne',
];

describe('existing fantasy profile examples retain their own character', () => {
  const cards = examples.filter(e => e.template_id === template.id);
  it('provides complete, distinct seeds matching the six reviewed artwork names', () => {
    expect(cards.map(e => (e.params as Record<string, string>).character_name)).toEqual(names);
    for (const card of cards) {
      const params = card.params as Record<string, string>;
      for (const parameter of template.locales.en.parameters) {
        expect(params[parameter.name]?.trim(), `${card.id}: ${parameter.name}`).toBeTruthy();
      }
      expect(params.gender).toBe(card.id.endsWith('-female') ? 'Female' : 'Male');
    }
  });
  it('uses the selected name and tags rather than generating replacements', () => {
    for (const card of cards) {
      const params = card.params as Record<string, string>;
      const filled = fillPrompt(prompt, params);
      expect(filled).toContain(params.character_name);
      expect(filled).toContain(params.tags);
      expect(filled).toContain(params.character_archetype);
      expect(filled).not.toMatch(/\{(?:gender|personality_traits|character_archetype|character_title|tags|character_name)\}/);
    }
    const custom = fillPrompt(prompt, { ...cards[0].params, character_name: 'Mira Test', tags: 'Curious, Patient' });
    expect(custom).toContain('Mira Test');
    expect(custom).toContain('Curious, Patient');
    expect(custom).not.toContain('Cassian Vance');
  });
});
