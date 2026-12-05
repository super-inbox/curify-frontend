import {describe,it,expect} from 'vitest';
import {makeExampleSubjectGate} from '../exampleSubjectEvidence';
import {missingGenerationInput,unsupportedGenerationConstraint} from '../searchGenerationRequirements';
import {generationContract,structuralRejection,parseGenerationVerdicts,VALIDATION_CHECKS} from '../searchGenerationValidation';
import {buildSearchGenerationPlan} from '../searchGenerationPlan';
import records from '@/public/data/nano_inspiration.json';
const planet = {template_id:'template-space-planet-fact-infographic',params:{planet_name:'Jupiter'}};
describe('identity, capability and input boundaries',()=>{
 it('keeps style requirements even when a compound subject was already checked',()=>{
  const map=records.find(r=>r.id==='template-watercolor-world-map-illustration-southeast-asia')!;
  expect(makeExampleSubjectGate('Southeast Asia watercolor map')(map,'Watercolor World Map Illustration',true)).toBe(true);
  expect(makeExampleSubjectGate('Southeast Asia vintage map')(map,'Watercolor World Map Illustration',true)).toBe(false);
 });
 it('preserves educational purpose without relaxing the entity or explicit style',()=>{
  const jupiter=records.find(r=>r.id==='template-space-planet-fact-infographic-jupiter')!;
  const title='Space Planet Fact Infographic Generator Planet Fact Infographic';
  expect(makeExampleSubjectGate('Jupiter educational poster')(jupiter,title)).toBe(true);
  expect(makeExampleSubjectGate('Mars educational poster')(jupiter,title)).toBe(false);
  expect(makeExampleSubjectGate('Jupiter vintage infographic')(jupiter,title)).toBe(false);
 });
 it.each(['Venus flashcards','Mars presentation slides','Neptune vintage infographic'])('does not let an approving model erase %s',q=>{
  expect(structuralRejection(planet,'en',q)).toBe('constraint_mismatch');
 });
 it('distinguishes native vintage support from putting a style in an entity slot',()=>{
  expect(unsupportedGenerationConstraint('Saturn vintage infographic',generationContract(planet)!.base_prompt,{planet_name:'Saturn vintage infographic'})).toBe(true);
  const guide=generationContract({template_id:'template-vintage-ultimate-guide-infographic',params:{topic:'Saturn'}})!;
  expect(unsupportedGenerationConstraint('Saturn vintage infographic',guide.base_prompt)).toBe(false);
  expect(unsupportedGenerationConstraint('Saturn watercolor illustration','Create an illustration in {visual_style}.',{visual_style:'watercolor'})).toBe(false);
 });
 it('does not treat references to unsupported formats as capability evidence',()=>{
  expect(unsupportedGenerationConstraint('history slides','Create a raster image. This is not editable slides.')).toBe(true);
  expect(unsupportedGenerationConstraint('biology flashcards','Create a flashcard ontology mindmap.')).toBe(true);
 });
 it('cannot substitute an event calendar for a retrospective timeline',()=>{
  const prompt=generationContract({template_id:'template-annual-event-calendar-infographic',params:{topic:'2027 review'}})!.base_prompt;
  expect(unsupportedGenerationConstraint('2027 year in review timeline',prompt)).toBe(true);
  expect(missingGenerationInput('2027 review',prompt)).toBe('timeline_events');
 });
 it('preserves the object role when two templates share a board layout',()=>{
  const prompt=generationContract({template_id:'template-brand-identity-moodboard-visual-system-poster',params:{}})!.base_prompt;
  expect(unsupportedGenerationConstraint('bicycle design presentation board',prompt)).toBe(true);
  expect(unsupportedGenerationConstraint('bicycle brand identity presentation board',prompt)).toBe(false);
  const ip=generationContract({template_id:'template-brand-ip-full-design-board',params:{}})!.base_prompt;
  expect(unsupportedGenerationConstraint('bicycle design presentation board',ip)).toBe(true);
  expect(unsupportedGenerationConstraint('bicycle mascot character presentation board',ip)).toBe(false);
 });
 it('requires source briefs across subjects, not only the audited sneaker query',()=>{
  const board=generationContract({template_id:'template-industrial-design-product-presentation-board',params:{}})!.base_prompt;
  expect(missingGenerationInput('bicycle presentation board',board)).toBe('design_brief');
  const timeline=generationContract({template_id:'template-history-timeline-infographic',params:{}})!.base_prompt;
  expect(missingGenerationInput('2027 company annual review',timeline)).toBe('timeline_events');
  expect(missingGenerationInput('Roman empire timeline',timeline)).toBe(null);
 });
 it('returns needs_input and zero credits when a suitable timeline lacks events',async()=>{
  const id='template-serpentine-timeline-infographic';
  const p=await buildSearchGenerationPlan('2027 review','en',{candidateRetriever:async()=>[{template_id:id}],targetedReranker:async()=>[],validator:async()=>[]});
  expect(p).toMatchObject({status:'needs_input',directions:[],total_credits:0});
 });
 it('rejects invented source quotes even when all boolean audit checks pass',()=>{
  const row={template_id:planet.template_id,...Object.fromEntries(VALIDATION_CHECKS.map(k=>[k,true])),parameter_grounding:[{key:'planet_name',kind:'query',source_quote:'user supplied Saturn'}]};
  expect(parseGenerationVerdicts({verdicts:[row]},[planet],'Jupiter')[0].accepted).toBe(false);
  row.parameter_grounding[0].source_quote='Jupiter';
  expect(parseGenerationVerdicts({verdicts:[row]},[planet],'Jupiter')[0].accepted).toBe(true);
 });
});
