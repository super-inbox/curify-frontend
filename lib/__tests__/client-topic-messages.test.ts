import { describe, expect, it } from 'vitest';
import { createTranslator } from 'next-intl';
import { readFileSync } from 'node:fs';
import { routing } from '@/i18n/routing';
import { pickClientMessages } from '@/lib/client-messages';

describe('topic client payload', () => {
  for (const locale of routing.locales) {
    it(`preserves all client topic labels in ${locale} without mutating server prose`, () => {
      const catalog = JSON.parse(readFileSync(new URL(`../../messages/${locale}/topics.json`, import.meta.url), 'utf8'));
      const original = JSON.stringify(catalog);
      const source = { ...catalog, navigation: {create: 'Create'}, nano: {body: 'Server only'} };
      const client = pickClientMessages(source, []);
      const serverT = createTranslator({ locale, messages: catalog, namespace: 'topics' });
      const clientT = createTranslator({ locale, messages: client, namespace: 'topics' });
      for (const [id, entry] of Object.entries(catalog.topics) as Array<[string, Record<string, unknown>]>) {
        if (typeof entry.displayName === 'string') {
          expect(clientT(`${id}.displayName`)).toBe(serverT(`${id}.displayName`));
          expect(client.topics[id]).toEqual({displayName: entry.displayName});
        }
      }
      expect(JSON.stringify(catalog)).toBe(original);
      expect(client.topicPage).toEqual(catalog.topicPage);
      expect(client.navigation).toEqual(source.navigation);
      expect(client).not.toHaveProperty('nano');
      expect(JSON.stringify(client.topics).length).toBeLessThan(JSON.stringify(catalog.topics).length * 0.1);
    });
  }

  it('retains explicitly required blog bodies and leaves unrelated namespaces intact', () => {
    const source = { topics: { learning: {displayName:'Learning', intro:'Server prose'} }, blog: { untouched: {title:'Title', body:'Article body'} }, payments: {failure:'Retry'} };
    const client = pickClientMessages(source, ['blog.untouched']);
    expect(client.blog).toEqual(source.blog);
    expect(client.payments).toEqual(source.payments);
    expect(source.topics.learning.intro).toBe('Server prose');
  });
});
