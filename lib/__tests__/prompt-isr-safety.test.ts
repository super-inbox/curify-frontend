import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/services/api';

const mock = vi.hoisted(() => ({ detail: vi.fn(), list: vi.fn() }));
vi.mock('@/services/nanoPrompts', () => ({ nanoPromptsService: {getNanoPrompt: mock.detail, getNanoPromptsByTag: mock.list} }));
vi.mock('next/navigation', () => ({notFound: () => {throw new Error('NOT_FOUND');}, permanentRedirect: (url:string) => {throw new Error(`REDIRECT:${url}`);} }));
vi.mock('next-intl/server', () => ({setRequestLocale: vi.fn(), getMessages: async () => ({}), getTranslations: async () => Object.assign((key:string) => key, {has: () => false}) }));
vi.mock('@/lib/topicRegistry', () => ({getTopicsForTag: () => [], getTemplatesForTopic: () => []}));
vi.mock('@/lib/nano_utils', () => ({nanoRegistry: () => ({})}));
vi.mock('@/lib/nano_page_data', () => ({buildNanoFeedCards: () => []}));
vi.mock('@/lib/relatedTags', () => ({getRelatedTags: () => []}));
vi.mock('@/app/[locale]/(static)/nano-template/[slug]/NanoTemplateDetailClient', () => ({default: () => null}));
vi.mock('@/app/[locale]/_components/ShareButton', () => ({default: () => null}));
vi.mock('@/app/[locale]/_components/CuratedQueryFooter', () => ({default: () => null}));
vi.mock('@/app/[locale]/_components/RelatedTagsSection', () => ({default: () => null}));
vi.mock('@/app/[locale]/(static)/nano-banana-pro-prompts/[id]/GalleryReproduceSurface', () => ({default: () => null}));
vi.mock('@/app/[locale]/(static)/nano-banana-pro-prompts/[id]/PromptTagChips', () => ({default: () => null}));
vi.mock('@/app/[locale]/(static)/nano-banana-pro-prompts/PromptCard', () => ({default: () => null}));

import PromptPage, { generateMetadata, generateStaticParams as promptParams, revalidate as promptTTL } from '@/app/[locale]/(static)/nano-banana-pro-prompts/[id]/page';
import TagPage, { generateStaticParams as tagParams, revalidate as tagTTL } from '@/app/[locale]/(static)/nano-banana-pro-prompts/tag/[slug]/page';

const params = () => Promise.resolve({id:'462', locale:'en'});
const tagParamsValue = () => Promise.resolve({slug:'advanced', locale:'en'});
let errorLog: ReturnType<typeof vi.spyOn>;
beforeEach(() => { vi.stubGlobal('React', React); vi.clearAllMocks(); errorLog = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { errorLog.mockRestore(); vi.unstubAllGlobals(); });

describe('prompt ISR safety', () => {
  it('enables on-demand generation with the seven-day freshness window', () => {
    expect(promptParams()).toEqual([]);
    expect(tagParams()).toEqual([]);
    expect(promptTTL).toBe(604800);
    expect(tagTTL).toBe(604800);
  });

  it.each([new ApiError(503, 'Unavailable'), new TypeError('fetch failed')])('does not turn an upstream failure into a cached missing record: %s', async error => {
    mock.detail.mockRejectedValue(error);
    await expect(generateMetadata({params:params()})).rejects.toBe(error);
    await expect(PromptPage({params:params()})).rejects.toBe(error);
  });

  it('keeps a genuine upstream 404 as a missing record', async () => {
    mock.detail.mockRejectedValue(new ApiError(404, 'Missing prompt'));
    expect(await generateMetadata({params:params()})).toMatchObject({robots:{index:false,follow:false}});
    await expect(PromptPage({params:params()})).rejects.toThrow('NOT_FOUND');
  });

  it('keeps tag fetch freshness aligned and emits crawlable title and schema', async () => {
    mock.list.mockResolvedValue([]);
    const html = renderToStaticMarkup(await TagPage({params:tagParamsValue()}));
    expect(mock.list).toHaveBeenCalledWith('advanced', expect.objectContaining({revalidate: tagTTL}));
    expect(html).toMatch(/<h1[^>]*>advanced<\/h1>/);
    expect(html).toContain('CollectionPage');
  });

  it('does not cache an empty tag page on a backend outage', async () => {
    const error = new ApiError(502, 'Temporary failure');
    mock.list.mockRejectedValue(error);
    await expect(TagPage({params:tagParamsValue()})).rejects.toBe(error);
  });

  it('preserves unknown-tag 404 and alias redirect behavior', async () => {
    await expect(TagPage({params:Promise.resolve({locale:'en',slug:'not-a-real-tag-xyz'})})).rejects.toThrow('NOT_FOUND');
    await expect(TagPage({params:Promise.resolve({locale:'en',slug:'women'})})).rejects.toThrow('REDIRECT:/nano-banana-pro-prompts/tag/woman');
    expect(mock.list).not.toHaveBeenCalled();
  });

  it('preserves localized canonical policy and removes fabricated publication time', async () => {
    mock.detail.mockResolvedValue({id:462,title:'CAR-T illustration',description:'Educational visual',prompt:'Illustrate the stages of CAR-T.',imageURL:'https://cdn.curify-ai.com/test.jpg',tags:[],related:[]});
    const en = await generateMetadata({params:params()});
    const fr = await generateMetadata({params:Promise.resolve({id:'462',locale:'fr'})});
    expect(en.alternates?.canonical).toBe('/nano-banana-pro-prompts/462');
    expect(fr.alternates?.canonical).toBe(en.alternates?.canonical);
    expect(fr.robots).toEqual({index:false,follow:true});
    expect(en.openGraph).not.toHaveProperty('publishedTime', expect.any(String));
    const html = renderToStaticMarkup(await PromptPage({params:params()}));
    expect(html).toContain('CAR-T illustration');
    expect(html).not.toContain('datePublished');
  });
});
