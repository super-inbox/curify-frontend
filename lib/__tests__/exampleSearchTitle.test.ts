import { describe, expect, it, vi } from 'vitest';
import { generateMetadata } from '@/app/[locale]/(static)/nano-template/[slug]/example/[exampleId]/page';
import { getWinterGuide } from '../winterGuides';
import examples from '@/public/data/nano_inspiration.json';

vi.mock('next-intl/navigation', () => ({createNavigation: () => ({})}));
vi.mock('next-intl/server', () => ({getTranslations: async () => () => '', setRequestLocale: () => {}}));

function metadata(exampleId: string, locale = 'en') {
  const slug = examples.find(e => e.id === exampleId)!.template_id.replace(/^template-/, '');
  return generateMetadata({params: Promise.resolve({slug, locale, exampleId})});
}

describe('example search metadata', () => {
  it.each([
    ['template-hairstyle-guide-infographic-women-asian-wavy','Wavy Hairstyles for Asian Women — Face Shape Guide'],
    ['template-hairstyle-guide-infographic-men-korean-short','Korean Short Hairstyles for Men — Visual Haircut Guide'],
    ['template-sport-rules-handdrawn-infographic-basketball','Basketball Rules Explained — Illustrated Guide'],
    ['template-fashion-nail-art-design-cherry-blossom','Cherry Blossom Nail Art: Pink Gel & Gold Foil'],
    ['template-mbti-naruto-gaara','Gaara — INFJ The Protector MBTI Character Card'],
  ])('retains the authored title for %s', async (id,title) => {
    const result = await metadata(id);
    expect(result.title).toBe(title);
    expect(result.openGraph?.title).toBe(title);
  });

  it('distinguishes opponents even if both labels only name the first team', async () => {
    for (const team of ['Argentina', 'Germany']) {
      const result = await metadata('template-sports-battle-brazil-vs-' + team.toLowerCase() + '-world-cup');
      expect(result.title).toBe('Brazil vs ' + team + ' — National Football Teams');
    }
  });

  it('uses the destination rather than a date-only asset label', async () => {
    const result = await metadata('template-travel-dubai-7-1-7-5');
    expect(result.title).toBe('Dubai — Travel Planning Map');
    expect(result.openGraph?.title).toBe(result.title);
    expect(result.description).not.toContain('Nano Banana Prompt:');
  });

  it('preserves seasonal guide titles and Chinese nail art metadata', async () => {
    const id = 'template-vocabulary-christmas-en-zh';
    expect((await metadata(id)).title).toBe(getWinterGuide('en', id)?.title);
    const nail = await metadata('template-fashion-nail-art-design-cherry-blossom', 'zh');
    expect(nail.title).toBe('樱花美甲：粉色凝胶与金箔细节');
    expect(nail.title).toBe(nail.openGraph?.title);
    expect(nail.robots).toEqual({ index: false, follow: true });
    expect(nail.alternates?.canonical).toBe('https://www.curify-ai.com/nano-template/fashion-nail-art-design');
  });

  it('uses the actual name when the asset label is incomplete', async () => {
    const {title} = await metadata('template-mbti-marvel-ogan');
    expect(title).toMatch(/^Logan\b/);
    expect(String(title).match(/\bMBTI\b/gi)).toHaveLength(1);
  });
});
