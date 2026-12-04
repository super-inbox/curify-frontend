import {describe,it,expect} from 'vitest';
import {selectTemplatePreview} from '../searchTemplatePreview';
import {buildNanoH1} from '../templateDisplayName';
import {buildSearchGenerationPlan} from '../searchGenerationPlan';
import {parseGenerationVerdicts,VALIDATION_CHECKS,hasExplicitExplanationIntent} from '../searchGenerationValidation';
describe('query-aware previews and task-preserving fallback',()=>{
 it('selects owned mountain-bike sample without changing the canonical template cover',()=>{
  const p=selectTemplatePreview('template-industrial-design-concept-sketch',{product_name:'mountain bike 3D view; requested subject and output: mountain bike 3d drawing'},'/robot.jpg');
  expect(p.preview_kind).toBe('matched_example');expect(p.og_image).toContain('mountain-bike');
 });
 it('does not pass another subject or another template off as a matching sample',()=>{
  const p=selectTemplatePreview('template-industrial-design-concept-sketch',{product_name:'sneaker design'},'/robot.jpg');
  expect(p.preview_kind).toBe('template_sample');expect(p.og_image).toBe('/robot.jpg');expect(p.requested_subject).toBe('sneaker design');
 });
 it('distinguishes missing sample from a failed image request',()=>{
  expect(selectTemplatePreview('template-lifestyle-habit-infographic',{topic:'Lifestyle Guide'},'/template-preview-unavailable.svg').preview_kind).toBe('unavailable');
 });
 it('strips provider suffixes without changing names that mention the provider as a subject',()=>{
  expect(buildNanoH1('Lifestyle Info Card Generator | Nano Banana','Fallback')).toBe('Lifestyle Info Card Generator');
  expect(buildNanoH1('Nano Banana Sculpture','Fallback')).toBe('Nano Banana Sculpture');
 });
 it('distinguishes explicit explanation intent without a product-specific exception',()=>{
  for(const q of ['what is food packaging design','explain logo design principles','什么是工业设计'])expect(hasExplicitExplanationIntent(q)).toBe(true);
  for(const q of ['food packaging design','logo design','运动鞋设计','a poster'])expect(hasExplicitExplanationIntent(q)).toBe(false);
 });
 it('does not substitute a rejected production task with an automatically injected explainer',async()=>{
  const primary={template_id:'template-food-product-packaging-design',params:{topic:'food packaging design'},confidence:0.9,reason:'packaging'};
  const plan=await buildSearchGenerationPlan('food packaging design','en',{
   candidateRetriever:async()=>[primary],targetedReranker:async()=>[primary],
   validator:async(_q,proposals)=>proposals.map(p=>({template_id:p.template_id,accepted:p.template_id==='template-education',reasons:p.template_id==='template-education'?[]:['task_mismatch']})),
  });
  expect(plan.directions).toEqual([]);expect(plan.status).toBe('no_match');
 });
 it('requires independent knowledge intent even when all per-candidate checks accept an explainer',()=>{
  const proposal={template_id:'template-education',params:{topic:'visual deliverable'}};
  const verdict={template_id:proposal.template_id,...Object.fromEntries(VALIDATION_CHECKS.map(c=>[c,true]))};
  for(const allowed of [false,undefined])expect(parseGenerationVerdicts({allows_general_explainer:allowed,verdicts:[verdict]},[proposal])[0]).toMatchObject({accepted:false,reasons:['task_mismatch']});
  expect(parseGenerationVerdicts({allows_general_explainer:true,verdicts:[verdict]},[proposal])[0].accepted).toBe(true);
 });
});
