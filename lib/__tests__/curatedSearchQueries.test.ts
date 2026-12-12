import { describe, it, expect } from 'vitest';
import { recommendCuratedQueries, recommendTopicCuratedQueries, getCuratedExampleTags, CURATED_QUERIES } from '../curatedSearchQueries';
import { curatedQueryHref } from '../curatedQueryLink';
import images from '../../public/data/nano_inspiration.json';
import type { RawNanoImageRecord } from '../nano_pure';
const records = images as unknown as RawNanoImageRecord[];
const find = (id: string) => { const r = records.find(x => x.id === id); if (!r) throw Error(id); return r; };
describe('curated search recommendation contracts', () => {
  it('matches Bluey relationship and dialogue capabilities separately', () => {
    const a = recommendCuratedQueries([find('template-cartoon-character-map-learning-card-bluey')], 'en');
    expect(a.map(x => x.query)).toContain('Bluey character relationship map');
    expect(a.map(x => x.query)).not.toContain('Bluey story dialogue cards');
  });
  it('matches Miffy, but never mistakes Wukong for Miffy', () => {
    expect(recommendCuratedQueries([find('template-ip-character-expression-sheet-miffy')], 'en').map(x=>x.query)).toContain('Miffy character expression sheet');
    expect(recommendCuratedQueries([find('template-character-analysis-sun-wukong')], 'en').some(x=>x.query.includes('Miffy'))).toBe(false);
  });
  it('does not recommend packaging to an industrial drone', () => {
    expect(recommendCuratedQueries([find('template-industrial-design-concept-sketch-vtol-uav-drone')], 'en').some(x=>x.family==='packaging')).toBe(false);
  });
  it('requires subject and task on the same example and ignores topic-only tags', () => {
    const blank = {id:'test',template_id:'unknown',tags:[],topics:['miffy','expression-sheet'],params:{},asset:{image_url:'/test.jpg',preview_image_url:'/test.jpg'}} as RawNanoImageRecord;
    expect(recommendCuratedQueries([blank], 'en')).toEqual([]);
    expect(recommendCuratedQueries([{...blank,tags:['miffy']},{...blank,id:'test2',tags:['expression-sheet']}], 'en')).toEqual([]);
    expect(getCuratedExampleTags({...blank,params:{note:'coffeehouse design'}}).has('coffee')).toBe(false);
  });
  it('localizes query and destination, caps and deduplicates cards', () => {
    const cards=recommendCuratedQueries(records,'zh',100);
    expect(cards.length).toBeLessThanOrEqual(3);
    expect(new Set(cards.map(x=>x.family)).size).toBe(cards.length);
    const card=recommendCuratedQueries([find('template-cartoon-character-map-learning-card-bluey')],'zh')[0];
    expect(card.query).toBe('布鲁伊角色关系图');
    const url=new URL(curatedQueryHref('zh',card),'https://www.curify-ai.com');
    expect(url.pathname).toBe('/zh/search');expect(url.searchParams.get('q')).toBe(card.query);
    expect(recommendCuratedQueries(records,'fr')).toEqual([]);
  });
  it('every active query has a concrete matching example', () => {
    const signals = records.map(getCuratedExampleTags);
    for (const q of CURATED_QUERIES.filter(q=>q.status==='active')) expect(signals.some(s=>q.requiredTags.every(t=>s.has(t))), q.locales.en).toBe(true);
  });
  it('has valid unique IDs and only enables explicit EN/ZH entries', () => {
    expect(new Set(CURATED_QUERIES.map(q=>q.id)).size).toBe(CURATED_QUERIES.length);
    for (const q of CURATED_QUERIES.filter(q=>q.status==='active')) {
      expect(q.locales.en).toBeTruthy();expect(q.locales.zh).toBeTruthy();expect(q.requiredTags.length).toBeGreaterThan(0);
      expect(q.requiredTags.every(t=>q.tags.includes(t))).toBe(true);
    }
  });
});

describe('topic library footer recommendations', () => {
  it('offers the character library without a matching example', () => {
    const cards = recommendTopicCuratedQueries(['character', 'mbti'], 'en');
    expect(cards.some(card => card.family === 'growth-character-expression')).toBe(true);
    expect(cards.some(card => card.family === 'character-map-bluey')).toBe(true);
    expect(cards.some(card => card.family === 'packaging')).toBe(false);
  });
  it('prioritizes the page topic and deduplicates short/long query variants', () => {
    const cards = recommendTopicCuratedQueries(['packaging', 'design'], 'en');
    expect(['packaging', 'growth-food-packaging']).toContain(cards[0].family);
    expect(new Set(cards.map(card => card.family)).size).toBe(cards.length);
    expect(cards.length).toBeLessThanOrEqual(6);
  });
  it('keeps unmatched topics and unreviewed languages on the fallback', () => {
    expect(recommendTopicCuratedQueries(['unmatched-topic'], 'en')).toEqual([]);
    expect(recommendTopicCuratedQueries(['character'], 'fr')).toEqual([]);
  });
  it('uses active localized entries for Chinese links', () => {
    const cards = recommendTopicCuratedQueries(['character'], 'zh');
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      const entry = CURATED_QUERIES.find(query => query.id === card.id)!;
      expect(entry.status).toBe('active');
      expect(card.query).toBe(entry.locales.zh);
      expect(curatedQueryHref('zh', card)).toContain('/zh/search?');
    }
  });
});
