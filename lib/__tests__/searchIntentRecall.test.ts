import {describe, it, expect} from 'vitest';
import examples from '../../public/data/nano_inspiration.json';
import messages from '../../messages/en/nano.json';
import gallery from '../../public/data/nanobanana.json';
import {makeExampleSubjectGate} from '../exampleSubjectEvidence';
import {makeSearchExpansionIntent, searchIntentRetrievalQueries} from '../searchExpansionIntent';
import {createGallerySearchIndex, searchGalleryIndex} from '../gallerySearch';
const titles = messages as Record<string, {title?: string; category?: string}>;
const accepted = (query: string, id: string) => {
 const record=examples.find(r=>r.id===id)!;
 expect(record).toBeDefined();
 const m=titles[record.template_id];
 return makeExampleSubjectGate(query)(record, `${m.title} ${m.category}`);
};
describe('real catalog recall, not just lower result counts',()=>{
 it('retains the existing volcano knowledge card',()=>{
  expect(accepted('volcano vocabulary card','template-education-card-volcano')).toBe(true);
 });
 it('retains both cat sticker and character sheet examples independently',()=>{
  const q='cat sticker pack and character profile card';
  for(const id of ['template-original-character-sticker-pack-cucurella-cat','template-original-character-sticker-pack-lucky-cat','template-ip-character-design-specification-sheet-cat-orange']) expect(accepted(q,id),id).toBe(true);
  expect(accepted(q,'template-brand-vi-full-visual-pack-mockup-mika-cat-bakery')).toBe(false);
 });
 it('retrieves actual Gallery sticker work through output synonyms',()=>{
  const index=createGallerySearchIndex(gallery);
  const gate=makeSearchExpansionIntent('sticker pack','gallery');
  const results=searchIntentRetrievalQueries('sticker pack').flatMap(q=>searchGalleryIndex(index,q,100)).filter(r=>gate([r.title,r.description,r.prompt].join(' ')));
  expect(results.some(r=>r.id===3946)).toBe(true);
 });
 it('keeps exact Gallery results for either requested output',()=>{
  const index=createGallerySearchIndex([{id:1,title:'Cat sticker sheet'},{id:2,title:'Cat character profile card'},{id:3,title:'Cat photography portrait'}]);
  const q='cat sticker pack and character profile card';
  const results=searchIntentRetrievalQueries(q).flatMap(path=>searchGalleryIndex(index,path)).filter(r=>makeSearchExpansionIntent(q,'gallery')(r.title));
  expect(new Set(results.map(r=>r.id))).toEqual(new Set([1,2]));
 });
});
