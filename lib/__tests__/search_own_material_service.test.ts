import {beforeEach,describe,it,expect,vi} from 'vitest';
const mock=vi.hoisted(()=>({generate:vi.fn(),capabilities:vi.fn(),nano:vi.fn(),import:vi.fn()}));
vi.mock('@/services/freeformGenerate',()=>({freeformGenerateService:{generate:mock.generate,capabilities:mock.capabilities}}));
vi.mock('@/services/nanoGenerate',()=>({nanoGenerateService:{generate:mock.nano}}));
vi.mock('@/services/searchGenerationBatch',()=>({importSearchReference:mock.import}));
import {generateWithOwnMaterial} from '@/services/searchOwnMaterial';
const input:any={direction:{kind:'web_reference',template_id:'ref-1'},subject:'images/uploads/1/subject.jpg',brief:'My shoe campaign',params:{},styleParts:['lighting'],locale:'en',requiresImage:true,quotedCredits:5};
beforeEach(()=>{vi.clearAllMocks();mock.capabilities.mockResolvedValue({subject_and_style:true,credits_per_image:5});mock.import.mockResolvedValue('images/uploads/1/style.jpg');mock.generate.mockResolvedValue({success:true,project_id:'p1'});});
describe('search material request contract',()=>{
 it('sends subject and reference separately, without substituting the web reference for the subject',async()=>{
  await generateWithOwnMaterial(input);
  expect(mock.generate).toHaveBeenCalledWith(expect.objectContaining({reference_image_url:input.subject,style_reference_image_url:'images/uploads/1/style.jpg',source_prompt_id:'ref-1'}));
  expect(mock.generate.mock.calls[0][0].prompt).toContain('My shoe campaign');
 });
 it('fails closed against an older backend before importing or generating',async()=>{
  mock.capabilities.mockResolvedValue({subject_and_style:false,credits_per_image:5});
  await expect(generateWithOwnMaterial(input)).rejects.toThrow('not available');
  expect(mock.import).not.toHaveBeenCalled();expect(mock.generate).not.toHaveBeenCalled();
 });
 it('requires a new quote if the backend price changes',async()=>{
  mock.capabilities.mockResolvedValue({subject_and_style:true,credits_per_image:7});
  await expect(generateWithOwnMaterial(input)).rejects.toThrow('Price changed');expect(mock.generate).not.toHaveBeenCalled();
 });
 it('does not submit a required-input template without an upload',async()=>{
  await expect(generateWithOwnMaterial({...input,subject:undefined,direction:{template_id:'template-fashion-ecommerce'}})).rejects.toThrow('Upload');expect(mock.nano).not.toHaveBeenCalled();
 });
 it('reuses template generation with edited parameters and the uploaded subject',async()=>{
  await generateWithOwnMaterial({...input,direction:{template_id:'template-fashion-ecommerce'},params:{product:'my shoe'}});
  expect(mock.nano).toHaveBeenCalledWith(expect.objectContaining({template_id:'template-fashion-ecommerce',reference_image_url:input.subject,params:{product:'my shoe'}}),{locale:'en'});
  expect(mock.generate).not.toHaveBeenCalled();
 });
});

it('uses the imported reference alone when no personal subject was provided',async()=>{
 mock.capabilities.mockResolvedValue({subject_and_style:false,credits_per_image:5});
 await generateWithOwnMaterial({...input,subject:undefined,requiresImage:false,brief:'Clint Eastwood',styleParts:['palette']});
 const request=mock.generate.mock.calls[0][0];
 expect(request.reference_image_url).toBe('images/uploads/1/style.jpg');
 expect(request).not.toHaveProperty('style_reference_image_url');
 expect(request.prompt).toContain('Clint Eastwood');
 expect(request.prompt).toContain('palette');
 expect(mock.generate).toHaveBeenCalledTimes(1);
});
