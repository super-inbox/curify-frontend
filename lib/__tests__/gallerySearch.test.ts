import {describe,it,expect} from 'vitest';
import catalog from '@/public/data/nanobanana.json';
import {createGallerySearchIndex,searchGalleryIndex,mixSearchExamples} from '../gallerySearch';
const index=createGallerySearchIndex(catalog);
describe('gallery retrieval and mixed examples',()=>{
 it('matches irregular plurals while preserving content filtering',()=>{const singular=searchGalleryIndex(index,'sexy woman').map(p=>p.id);expect(singular.length).toBeGreaterThan(0);expect(searchGalleryIndex(index,'sexy women').map(p=>p.id)).toEqual(singular);expect(searchGalleryIndex(index,'sexy women').every(p=>!p.tags.includes('revealing-female'))).toBe(true)});
 it('finds a real prompt by title phrase, not an exact tag',()=>{expect(searchGalleryIndex(index,'cherry blossom',100).some(p=>p.id===4316)).toBe(true)});
 it('requires every meaningful query term',()=>{expect(searchGalleryIndex(index,'cherry impossiblexyz')).toEqual([])});
 it('excludes revealing imagery',()=>{const i=createGallerySearchIndex([{id:1,title:'test',tags:['revealing-female']}]);expect(searchGalleryIndex(i,'test')).toEqual([])});
 it('searches prompt text and plural tags',()=>{const i=createGallerySearchIndex([{id:1,title:'Demo',promptText:'blue porcelain',tags:['flowers']}]);expect(searchGalleryIndex(i,'porcelain flower')).toHaveLength(1)});
 it('interleaves and deduplicates gallery ids without dropping examples',()=>{const g=searchGalleryIndex(index,'cherry blossom',2);const mixed=mixSearchExamples(['a','b','c'],[...g,...g]);expect(mixed.map(p=>p.kind)).toEqual(['example','gallery','example','gallery','example'])});
 it('supports either source alone and empty queries',()=>{const g=searchGalleryIndex(index,'cherry blossom',2);expect(mixSearchExamples([],g)).toHaveLength(2);expect(mixSearchExamples(['a'],[])).toHaveLength(1);expect(searchGalleryIndex(index,' ')).toEqual([])});
});
