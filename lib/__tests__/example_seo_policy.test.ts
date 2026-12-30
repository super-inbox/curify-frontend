import { describe, expect, it } from 'vitest';
import { getExampleSeoPolicy, getPromptGalleryCanonical } from '../example_seo_policy';
import { buildNanoTemplateMetadata } from '../nano_seo_utils';
import templates from '@/public/data/nano_templates.json';
import examples from '@/public/data/nano_inspiration.json';

const origin = 'https://www.curify-ai.com';
function actualPolicy(id: string, locale: string) {
  const e = examples.find(e => e.id === id)!;
  expect(e).toBeTruthy();
  const t = templates.find(t => t.id === e.template_id)!;
  return getExampleSeoPolicy({ locale, slug: t.id.replace(/^template-/, ''), exampleId: e.id,
    topics: t.topics, indexExamples: 'index_examples' in t ? t.index_examples as boolean : undefined,
    requiresImageUpload: ('image_input' in t && t.image_input === 'required') || ('requires_image_upload' in t && !!t.requires_image_upload),
    allowI18n: !!e.allow_i18n, templateLocales: Object.keys(t.locales) });
}

describe('detail and viewer SEO targets', () => {
  it('keeps real English and translated knowledge examples self-canonical', () => {
    for (const locale of ['en', 'zh', 'fr', 'ko']) {
      const p = actualPolicy('template-mbti-naruto-itachi', locale);
      const prefix = locale === 'en' ? '' : `/${locale}`;
      expect(p.noindex).toBe(false);
      expect(p.canonical).toBe(`${origin}${prefix}/nano-template/mbti-naruto/example/template-mbti-naruto-itachi`);
      expect(p.languages[locale]).toBe(p.canonical);
      expect(p.languages['x-default']).toBe(`${origin}/nano-template/mbti-naruto/example/template-mbti-naruto-itachi`);
    }
  });
  it('does not advertise excluded demos as language alternatives, even with allow_i18n', () => {
    for (const locale of ['en', 'zh', 'fr']) {
      const p = actualPolicy('template-fashion-nail-art-design-cherry-blossom', locale);
      expect(p.noindex).toBe(true);
      expect(p.languages).toEqual({});
      const t = templates.find(t => t.id === 'template-fashion-nail-art-design')!;
      const metadata = buildNanoTemplateMetadata({ templateId: t.id, localeStr: locale, slug: 'fashion-nail-art-design', nanoMessages: {} });
      expect(p.canonical).toBe(metadata.alternates?.canonical);
    }
  });
  it('sends untranslated knowledge fallbacks to the English example, with no alternate group', () => {
    const p = getExampleSeoPolicy({ locale: 'fr', slug: 'knowledge', exampleId: 'lesson 1', topics: ['learning'], allowI18n: false, templateLocales: ['en', 'zh'] });
    expect(p.noindex).toBe(true);
    expect(p.canonical).toBe(`${origin}/nano-template/knowledge/example/lesson%201`);
    expect(p.languages).toEqual({});
    const en = getExampleSeoPolicy({ locale: 'en', slug: 'knowledge', exampleId: 'lesson 1', topics: ['learning'], allowI18n: false, templateLocales: ['en', 'zh'] });
    expect(Object.keys(en.languages)).toEqual(['en', 'zh', 'x-default']);
  });
  it('honors explicit template eligibility overrides and required photo uploads', () => {
    const input = { locale: 'en', slug: 'test', exampleId: 'sample', topics: ['learning'], allowI18n: true, templateLocales: ['en'] };
    expect(getExampleSeoPolicy({ ...input, requiresImageUpload: true }).noindex).toBe(true);
    expect(getExampleSeoPolicy({ ...input, indexExamples: false }).noindex).toBe(true);
    expect(getExampleSeoPolicy({ ...input, requiresImageUpload: true, indexExamples: true }).noindex).toBe(false);
  });
  it('uses the actual primary template language for excluded demos instead of a nonexistent locale', () => {
    const p = getExampleSeoPolicy({ locale: 'fr', slug: 'design', exampleId: 'sample', topics: ['design'], allowI18n: true, templateLocales: ['zh'] });
    expect(p.canonical).toBe(`${origin}/zh/nano-template/design`);
    expect(p.languages).toEqual({});
  });
  it('keeps English-only prompt viewers on the English content target', () => {
    expect(getPromptGalleryCanonical('1416')).toBe(`${origin}/nano-banana-pro-prompts/1416`);
  });
});

describe('Travel social previews', () => {
  it.each([
    ['en', 'template-travel-dubai-7-1-7-5'],
    ['zh', 'template-travel-xishuangbanna'],
  ])('uses the selected %s image for OG and Twitter', (localeStr, id) => {
    const example = examples.find(e => e.id === id)!;
    expect(example.template_id).toBe('template-travel');
    expect(example.locales).toHaveProperty(localeStr);
    const metadata = buildNanoTemplateMetadata({
      templateId: 'template-travel', localeStr, slug: 'travel', nanoMessages: {},
    });
    expect(metadata.openGraph?.images).toEqual([{url: expect.stringContaining(example.asset.preview_image_url!)}]);
    expect(metadata.twitter?.images).toEqual([expect.stringContaining(example.asset.preview_image_url!)]);
  });
});
