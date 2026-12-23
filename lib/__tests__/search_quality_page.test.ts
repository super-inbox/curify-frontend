import {it,vi,expect} from 'vitest';
import fs from 'node:fs';
vi.mock('next/headers',()=>({headers:async()=>new Headers({'user-agent':'local-review'})}));
vi.mock('next/navigation',()=>({redirect:(s:string)=>{throw Error('REDIRECT '+s)}}));
vi.mock('next-intl/server',()=>({getTranslations:async(arg:any)=>{
 const locale=arg?.locale||'en';let d:any=JSON.parse(fs.readFileSync(`${process.cwd()}/messages/${locale}/nano.json`,'utf8'));
 const fn:any=(k:string)=>k.split('.').reduce((o:any,p:string)=>o?.[p],d)??k;fn.has=(k:string)=>k.split('.').reduce((o:any,p:string)=>o?.[p],d)!=null;fn.raw=fn;return fn;
}}));
vi.mock('@/services/nanoPrompts',()=>({nanoPromptsService:{listByTag:async()=>[],getByTag:async()=>[],getNanoPromptsByTag:async()=>[]}}));
vi.mock('@/app/[locale]/(public)/search/SearchResultsClient',()=>({default:()=>null}));
vi.mock('@/lib/searchRewrite',()=>({getMultiQueryPaths:async()=>({rewrites:['fitness infographic','travel seoul'],decomposition:{}}),flattenPaths:()=>['fitness infographic','travel seoul']}));
import {buildSearchResults as Page} from '@/lib/searchResults.server';
import {matchToolIntent} from '@/lib/searchIndex';

const page = async(q:string):Promise<any> => Page({params:Promise.resolve({locale:'en'}),searchParams:Promise.resolve({q})});
it('routes Chinese subtitles before image retrieval',async()=>{
 await expect(page('字幕翻译')).rejects.toThrow('REDIRECT /en/tools/bilingual-subtitles');
});
it('retains case-sensitive pasted sources in a tool chooser',async()=>{
 const r=await page('https://www.youtube.com/watch?v=AbCdEf12345');
 expect(r.props.sourceUrl).toBe('https://www.youtube.com/watch?v=AbCdEf12345');
});
it('retrieves cubism and Spanish industrial design',async()=>{
 const cubism=await page('cubism');expect(cubism.props.inspirations[0].id).toContain('picasso');
 const es=await page('diseño industrial'), en=await page('industrial design');
 expect(es.props.inspirations.slice(0,4).map((x:any)=>x.id)).toEqual(en.props.inspirations.slice(0,4).map((x:any)=>x.id));
});
it('keeps original subjects despite irrelevant rewrite paths',async()=>{
 const art=await page('art movements');expect(art.props.inspirations[0].id).toContain('art-history');
 expect(art.props.inspirations.some((x:any)=>/fitness|yoga|posture/.test(x.id))).toBe(false);
 const tulip=await page('盆栽郁金香的种植图解');
 expect(tulip.props.inspirations).toHaveLength(0);expect(tulip.props.matchedTemplates).toHaveLength(0);
});
it('surfaces exact packaging and language-specific content',async()=>{
 await expect(page('dieline to 3d box')).rejects.toThrow('REDIRECT /en/tools/packaging-mockup');
 const box=await page('magnetic box mockup');expect(box.props.galleryPrompts[0].id).toBe(2026102001);
 const poem=await page('infographic poem in filipino');expect(poem.props.galleryPrompts[0].id).toBe(2026102002);
 const bilingual=await page('infographic poem in filipino and korea');expect(bilingual.props.galleryPrompts).toHaveLength(0);
 const gown=await page('peacock dress');expect(gown.props.inspirations[0].id).toContain('peacock-couture');
});

it.each(['Salvador Dali', 'Salvador Dalí'])('finds the painting instead of Dali travel: %s', async q => {
 const r=await page(q);
 expect(r.props.inspirations[0]?.id).toContain('the-persistence-of-memory');
 expect(r.props.inspirations.some((x:any)=>x.id.includes('travel'))).toBe(false);
 expect(r.props.matchedTemplates.map((x:any)=>x.template_id)).toEqual(['template-classical-famous-painting-analysis-cartoon-infographic']);
});
it.each(['Damien Hirst', 'flanderization'])('does not substitute unrelated rewrite results for %s', async q => {
 const r=await page(q);
 expect(r.props.inspirations).toHaveLength(0);
 expect(r.props.matchedTemplates).toHaveLength(0);
});

// Exercise the actual server redirect ordering, not only the shared matcher.
import toolEval from '@/scripts/configs/tool_search_eval_set.json';
for (const row of toolEval.cases) {
 it(`server tool eval: ${row.locale} / ${row.query}`, async () => {
   try {
     await Page({params:Promise.resolve({locale:row.locale}),searchParams:Promise.resolve({q:row.query})});
     expect(row.expected).toBeNull();
   } catch (error) {
     const message=String(error);
     if (!message.includes('REDIRECT ')) throw error;
     const href=message.split('REDIRECT ')[1];
     const url=new URL(href, 'https://example.test');
     if (row.expected) {
       expect(url.pathname).toBe(row.expected);
       expect(url.searchParams.get('from_search')).toBe(row.query);
     } else expect(url.pathname).not.toContain('/tools');
   }
 });
}

it.each(['reading about kite', '风筝'])('finds the new educational kite example: %s', async q => {
 const r=await page(q);
 expect(r.props.inspirations[0]?.id).toContain('how-a-kite-flies-20261107');
 expect(r.props.inspirations.every((x:any)=>x.id.includes('kite'))).toBe(true);
});
it('keeps basketball rules on the requested sport and format', async()=>{
 const r=await page('basketball rules');
 expect(r.props.inspirations.length).toBeGreaterThan(0);
 expect(r.props.inspirations.every((x:any)=>x.id.includes('basketball') && x.id.includes('rules'))).toBe(true);
});
it.each(['pizza box', 'tajikistan', 'leggings'])('does not fill real gaps with other subjects: %s', async q=>{
 const r=await page(q);expect(r.props.inspirations).toHaveLength(0);
});
it('limits Chinese costume examples to actual costumes',async()=>{
 const r=await page('chinese costume');
 expect(r.props.inspirations.length).toBeGreaterThan(0);
 expect(r.props.inspirations.some((x:any)=>/baiji|panda|angelica|americas/.test(x.id))).toBe(false);
});
it('normalizes the observed weather typo without unrelated rewrites',async()=>{
 const r=await page('weaather and seasons');
 expect(r.props.inspirations.length).toBeGreaterThan(0);
 expect(r.props.inspirations.some((x:any)=>/walter-white/.test(x.id))).toBe(false);
});
it('routes the legacy World Cup topic slug', async()=>{
 await expect(page('wc-portugal')).rejects.toThrow('/topics/portugal-world-cup');
});
it.each([
 ['my videos','workspace'], ['my workplace','workspace'],
 ['hacer un video','video'], ['generar un video a partir de un link de diapositiva','slides'],
 ['how long does it take to upload a video','upload'], ['translate','translate'], ['combine','combine'],
 ['/Users/example/Pictures/input.jpg','local-file'],
])('handles task/help intent without image search: %s',async(q,kind)=>{
 const r=await page(q);expect(r.props.kind).toBe(kind);expect(r.props.inspirations).toBeUndefined();
});

it('surfaces an existing leggings gallery reference rather than unrelated retouching',async()=>{
 const r=await page('leggings');
 expect(r.props.galleryPrompts.map((x:any)=>x.id)).toContain(4152);
 expect(r.props.inspirations).toHaveLength(0);
});

it('retrieves the exact existing gallery title instead of generic spotlight rewrites',async()=>{
 const r=await page('glamour under the spotlight');
 expect(r.props.galleryPrompts.map((x:any)=>x.id)).toContain(750);
 expect(r.props.inspirations).toHaveLength(0);
});

// The saved review cases are executable, not a report-only list.
import auditSet from '@/scripts/configs/search_quality_audit_20261107.json';
type AuditCase = { query: string; required_id?: string; required_gallery_id?: number; exclude_subjects?: string[]; empty_examples?: boolean; help_kind?: string; redirect_path?: string };
for (const c of auditSet.cases as AuditCase[]) {
 it(`saved full-audit case: ${c.query}`, async()=>{
   if (c.redirect_path) { await expect(page(c.query)).rejects.toThrow(c.redirect_path); return; }
   const r=await page(c.query);
   if (c.help_kind) { expect(r.props.kind).toBe(c.help_kind); return; }
   const ids=(r.props.inspirations ?? []).map((x:any)=>x.id);
   if (c.required_id) expect(ids).toContain(c.required_id);
   if (c.empty_examples) expect(ids).toHaveLength(0);
   if (c.required_gallery_id) expect(r.props.galleryPrompts.map((x:any)=>x.id)).toContain(c.required_gallery_id);
   for (const excluded of c.exclude_subjects ?? []) expect(ids.some((id:string)=>id.includes(excluded))).toBe(false);
 });
}

it.each([
 ['i love you in asl','i-love-you'],
 ['thank you in asl','thank-you'],
 ['please in asl','please'],
 ['我爱你手语','i-love-you'],
 ['asl short sentences',''],
])('finds ASL phrase study examples: %s',async(q,suffix)=>{
 const r=await page(q);
 expect(r.props.inspirations.slice(0,10).some((x:any)=>x.id.startsWith('template-asl-short-phrase-sequence') && x.id.endsWith(suffix))).toBe(true);
});

it.each([
 ["xi'an travel poster", 'xian-city-wall-muslim-quarter'],
 ['xi`an', 'xian'],
 ['回民街', 'xian-city-wall-muslim-quarter'],
 ['纸袋', 'paper-bag-20261119'],
 ['travel maps soel', 'travel-seoul'],
])('preserves the November 19 design demand: %s', async(q,id) => {
 const r=await page(q);
 expect(r.props.inspirations.slice(0,5).some((x:any)=>x.id.includes(id))).toBe(true);
 expect(r.props.inspirations.some((x:any)=>/world-cup|japan|brazil/.test(x.id))).toBe(false);
});
it('does not substitute other languages for Amharic',async()=>{
 const r=await page('amharic language');
 expect(r.props.inspirations).toHaveLength(0);
 expect(r.props.matchedTemplates).toHaveLength(0);
});
it('recognizes credit help before content retrieval',async()=>{
 const r=await page('check my credits');expect(r.props.kind).toBe('credits');
});

import threeViewAudit from '@/scripts/configs/search_quality_audit_20261126.json';
import { matchesSubject, subjectGroups } from '@/lib/searchQuality';
for (const c of threeViewAudit.cases) {
 it(`three-view demand survives unrelated rewrites: ${c.query}`, async()=>{
  const r=await page(c.query);
  // Current catalog has no concrete matching example for these subjects.
  expect(r.props.inspirations).toHaveLength(0);
  expect(r.props.matchedTemplates).toHaveLength(0);
  expect(r.props.galleryPrompts).toHaveLength(0);
 });
}
it('requires both the requested object and orthographic format',()=>{
 expect(matchesSubject('手链 三视图','bracelet orthographic front side top drawing')).toBe(true);
 expect(matchesSubject('手链 三视图','bracelet perspective drawing')).toBe(false);
 expect(matchesSubject('手链 三视图','chair orthographic drawing')).toBe(false);
 expect(matchesSubject('椅子 三视图','chair three-view drawing')).toBe(true);
 expect(matchesSubject('戒指 三视图','ring 三视图')).toBe(true);
 expect(matchesSubject('鞋子 三视图','shoes orthographic drawing')).toBe(true);
});
it.each(['手链','bracelet design','bracelet perspective drawing','bracelet 3D view'])('does not impose three-view format on %s',q=>{
 expect(subjectGroups(q)).toEqual([]);
});

it.each(['mountain bike','moutain bike'])('retains the actual mountain bike for %s',async q=>{
 const r=await page(q);expect(r.props.inspirations.slice(0,5).map((x:any)=>x.id)).toContain('template-bilingual-object-structure-labeling-mountain-bike');
 expect(['template-bilingual-object-structure-labeling-mountain-bike','template-industrial-design-concept-sketch-mountain-bike-3d-20261201-v3']).toContain(r.props.inspirations[0]?.id);
 expect(r.props.inspirations.some((x:any)=>/mountain-walk|mountain-flora|mountain-lake/.test(x.id))).toBe(false);
});
it.each(['belgium map','angus young','mode im alten rom','costume australia'])('does not substitute another entity for %s',async q=>{
 const r=await page(q);expect(r.props.inspirations).toHaveLength(0);
});
it.each([
 ['south east asia map','template-watercolor-world-map-illustration-southeast-asia'],
 ['japan map','template-watercolor-world-map-illustration-japan'],
 ['spain map','template-whimsical-travel-map-spain'],
])('finds the requested map without unrelated countries: %s',async(q,id)=>{
 const r=await page(q);expect(r.props.inspirations.some((x:any)=>x.id===id)).toBe(true);
 expect(r.props.inspirations.some((x:any)=>/south-america|thailand|brazil/.test(x.id))).toBe(false);
});
it('uses the existing gelato branding mockup for ice-cream packaging',async()=>{
 const r=await page('ice cream packaging');
 expect(r.props.inspirations.map((x:any)=>x.id)).toEqual(['template-brand-identity-moodboard-visual-system-poster-crema-gelato']);
});
it.each(['serpentine timeline','蛇形时间线'])('retrieves the new serpentine examples: %s',async q=>{
 const r=await page(q);expect(r.props.inspirations.length).toBeGreaterThanOrEqual(5);
 const template=JSON.parse(fs.readFileSync('public/data/nano_templates.json','utf8')).find((x:any)=>x.id==='template-serpentine-timeline-infographic');
 expect(template.locales.en.parameters.find((x:any)=>x.name==='milestones').type).toBe('textarea');
 expect(r.props.inspirations.filter((x:any)=>x.id.startsWith('template-serpentine-timeline-infographic-')).length).toBeGreaterThanOrEqual(3);
 expect(r.props.inspirations.some((x:any)=>x.id.endsWith('timeline-infographic-architecture-history'))).toBe(true);
});

it.each(['Jensen Huang', '黄仁勋', 'Jensen Huang expression sheet', '黄仁勋表情包'])('finds the existing Jensen expression sheet: %s', async q => {
 const r = await page(q);
 const example = r.props.inspirations.find((x:any) => x.id === 'd7683254-4e11-4f65-98a4-12a6b6508aac');
 expect(example).toBeDefined();
 const catalog=JSON.parse(fs.readFileSync('public/data/nano_inspiration.json','utf8'));
 expect(catalog.find((x:any)=>x.id===example.id).params.character_name).toBe('Jensen Huang (黄仁勋)');
 const template=JSON.parse(fs.readFileSync('public/data/nano_templates.json','utf8')).find((x:any)=>x.id==='template-ip-character-expression-sheet');
 expect(template.image_input).toBe('required');
 expect(template.locales.en.base_prompt).toContain('{character_name}');
 expect(template.locales.en.parameters[0].placeholder).not.toContain('Jensen');
});

it.each([
 ['mountain bike 3d drawing', 'template-industrial-design-concept-sketch-mountain-bike-3d-20261201-v3'],
 ['moutain bike 3d drawing', 'template-industrial-design-concept-sketch-mountain-bike-3d-20261201-v3'],
 ['山地车3D绘图', 'template-industrial-design-concept-sketch-mountain-bike-3d-20261201-v3'],
 ['Jupiter structure diagram', 'template-space-planet-fact-infographic-jupiter-structure-20261201-v2'],
 ['木星结构图', 'template-space-planet-fact-infographic-jupiter-structure-20261201-v2'],
 ['秘鲁太阳神印蒂 人物档案', 'template-character-analysis-inti-profile-20261201-v2'],
 ['Inti profile', 'template-character-analysis-inti-profile-20261201-v2'],
])('retrieves the visually reviewed example: %s', async (q, id) => {
 const result = await page(q);
 expect(result.props.inspirations.slice(0, 5).map((r:any) => r.id)).toContain(id);
});

it.each([
 ['warren buffett', 'warren-buffett-life'],
 ['巴菲特', 'warren-buffett-life'],
 ['buffett and munger', 'buffett-munger-partnership'],
 ['巴菲特与芒格', 'buffett-munger-partnership'],
 ['buffett and gates', 'buffett-gates-philanthropy'],
 ['巴菲特与盖茨', 'buffett-gates-philanthropy'],
])('finds the reviewed Buffett bilingual drop: %s', async (q, subject) => {
 const r=await page(q);
 const ids=r.props.inspirations.slice(0,10).map((x:any)=>x.id);
 expect(ids.some((id:string)=>id.includes(`${subject}-en-20261202`))).toBe(true);
 expect(ids.some((id:string)=>id.includes(`${subject}-zh-20261202`))).toBe(true);
 if(subject !== 'warren-buffett-life') {
  const other=subject.includes('munger')?'buffett-gates':'buffett-munger';
  expect(ids.some((id:string)=>id.includes(other))).toBe(false);
 }
});


it.each([
 ['sneaker design', /nanjing|weather|solar-term/],
 ['human anatomy infographic', /costume|robe|opera|sleep-disorder|human-torch|template-asl/],
 ['food packaging design', /template-food-paella|photo-doodle|varieties-food/],
 ['lifestyle guide infographic poster', /fruit-commercial|photo-grid|fashion-ecommerce/],
])('keeps subject and requested artifact through every retrieval path: %s',async(q,off)=>{
 const r=await page(q as string);const ids=r.props.inspirations.map((x:any)=>x.id);
 expect(ids.length).toBeGreaterThan(0);expect(ids.some((id:string)=>(off as RegExp).test(id))).toBe(false);
});

it('keeps watercolor map results instead of travel merchandise',async()=>{const r=await page('watercolor travel map');expect(r.props.inspirations.length).toBeGreaterThan(0);expect(r.props.inspirations.some((x:any)=>/travel-journal|vocabulary|matching-chart|template-3d-region-landmark/.test(x.id))).toBe(false);});

it('ranks the anatomy structure example ahead of adjacent human science',async()=>{
 const r=await page('human anatomy infographic');
 expect(r.props.inspirations[0].id).toBe('template-bilingual-object-structure-labeling-human-body');
 expect(r.props.inspirations.some((x:any)=>x.id.includes('human-brain-usage'))).toBe(true);
});

it('returns local examples in the first response while preserving tool routing',async()=>{
 const shell:any=await Page({params:Promise.resolve({locale:'en'}),searchParams:Promise.resolve({q:'sneaker design'})},{phase:'shell'});
 expect(shell.props.initialPending).not.toBe(true);
 expect(shell.props.inspirations.length).toBeGreaterThan(0);
 await expect(Page({params:Promise.resolve({locale:'en'}),searchParams:Promise.resolve({q:'dieline to 3d box'})},{phase:'shell'})).rejects.toThrow('REDIRECT /en/tools/packaging-mockup');
});

it('retrieves owned learning artifacts while keeping subject and HSK level',async()=>{
 const observed:any[]=[];
 for(const query of ['kids english animals vocabulary cards','reading leasons hsk','hsk graded reading poster','reading leasons hsk 9']){
  const r=await page(query);const items=r.props.inspirations;
  observed.push({query,ids:items.slice(0,10).map((x:any)=>x.id),count:items.length});
  console.log('CONTENT_DEMAND_CASE '+JSON.stringify({query,ids:items.slice(0,10).map((x:any)=>[x.id,x.template_id]),count:items.length}));
  if(query==='reading leasons hsk 9')expect(items).toHaveLength(0);
  else {
   expect(items.length,query).toBeGreaterThan(0);
   if(query.includes('hsk'))expect(items.every((x:any)=>x.template_id==='template-hsk-bilingual-reading-text-lesson-poster')).toBe(true);
   else expect(items.every((x:any)=>!/mbti|species/.test(x.template_id))).toBe(true);
  }
 }
 console.log('CONTENT_DEMAND_AFTER '+JSON.stringify(observed));
});
