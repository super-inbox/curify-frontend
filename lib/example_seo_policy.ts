import { routing } from '@/i18n/routing';
import { getCanonicalUrl } from '@/lib/canonical';
import { templateExamplesIndexable } from '@/lib/example_indexing';

type ExampleSeoInput = {
  locale: string;
  slug: string;
  /** Decoded catalog ID. URL encoding happens exactly once here. */
  exampleId: string;
  topics: readonly string[];
  indexExamples?: boolean | null;
  requiresImageUpload?: boolean;
  allowI18n: boolean;
  templateLocales: readonly string[];
};

/** Shared by detail and viewer routes; preserves the existing example eligibility policy. */
export function getExampleSeoPolicy(input: ExampleSeoInput) {
  const { locale, slug, exampleId, topics, indexExamples, requiresImageUpload, allowI18n, templateLocales } = input;
  const examplesIndexable = templateExamplesIndexable(topics, indexExamples, requiresImageUpload);
  const localeThin = !allowI18n && locale !== 'en' && locale !== 'zh';
  const noindex = !examplesIndexable || localeThin;
  const templateLanguages = templateLocales.filter(l => routing.locales.some(supported => supported === l));
  const primaryTemplateLocale = templateLanguages.includes('en') ? 'en' : templateLanguages[0] ?? 'en';
  const templateLocale = templateLanguages.includes(locale) ? locale : primaryTemplateLocale;
  const examplePath = `/nano-template/${slug}/example/${encodeURIComponent(exampleId)}`;
  const canonical = examplesIndexable
    ? getCanonicalUrl(localeThin ? 'en' : locale, examplePath)
    : getCanonicalUrl(templateLocale, `/nano-template/${slug}`);

  // A viewer or excluded demo is not an independently indexable language alternative.
  const languages: Record<string, string> = {};
  if (!noindex) {
    const eligibleLocales = allowI18n ? routing.locales : ['en', 'zh'];
    for (const lang of eligibleLocales) languages[lang] = getCanonicalUrl(lang, examplePath);
    languages['x-default'] = getCanonicalUrl('en', examplePath);
  }
  return { canonical, languages, noindex, examplesIndexable, localeThin };
}

/** Prompt detail content is English-only, including when its viewer uses a localized UI. */
export function getPromptGalleryCanonical(id: string) {
  return getCanonicalUrl('en', `/nano-banana-pro-prompts/${encodeURIComponent(id)}`);
}
