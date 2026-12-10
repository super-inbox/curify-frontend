import { describe, it, expect } from 'vitest';
import { getMbtiExamplePath } from '../mbti-example-links';
import { getCanonicalUrl } from '../canonical';
import chars from '@/public/data/mbti_characters.json';
import examples from '@/public/data/nano_inspiration.json';

describe('ENFP discovery destinations', () => {
  it('links each retained card to its own existing example, without inventing IDs', () => {
    for (const char of chars.ENFP.slice(0, 6)) {
      const record = examples.find(x => x.asset.preview_image_url === char.img && x.template_id === char.templateSlug);
      expect(record, char.name).toBeDefined();
      expect(getMbtiExamplePath(char, 'en')).toBe(`/nano-template/${char.templateSlug.replace(/^template-/, '')}/example/${record!.id}`);
      expect(getMbtiExamplePath(char, 'zh')).toBe(`/zh${getMbtiExamplePath(char, 'en')}`);
    }
  });
  it('uses a real parent template for unavailable artwork instead of a fabricated example', () => {
    expect(getMbtiExamplePath({ img: '/missing.jpg', templateSlug: 'template-mbti-ghibli' }, 'en')).toBe('/nano-template/mbti-ghibli');
  });
  it('preserves locale and type in the public share destination', () => {
    expect(getCanonicalUrl('en', '/personality/ENFP')).toBe('https://www.curify-ai.com/personality/ENFP');
    expect(getCanonicalUrl('zh', '/personality/ENFP')).toBe('https://www.curify-ai.com/zh/personality/ENFP');
  });
});
