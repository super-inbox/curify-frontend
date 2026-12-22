// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
const h=vi.hoisted(()=>({event:vi.fn(),action:vi.fn(),generate:vi.fn(),clipboard:vi.fn(),openStudio:vi.fn(),options:null as any}));
vi.mock('next-intl',()=>({useTranslations:()=> (key:string)=>key}));
vi.mock('next/link',()=>({default:({children,...props}:any)=>React.createElement('a',props,children)}));
vi.mock('jotai',async(importOriginal)=>({...await importOriginal<typeof import('jotai')>(),useAtom:()=>[null,vi.fn()]}));
vi.mock('@/services/useTracking',()=>({trackEvent:h.event,useTracking:()=>({track:h.event,trackAction:h.action})}));
vi.mock('@/services/useDirectGenerate',()=>({useDirectGenerate:(options:any)=>{h.options=options;return {generate:h.generate,clearWarning:vi.fn(),dismissAndGenerate:vi.fn(),isGenerating:false,duplicateWarning:null}}}));
vi.mock('@/lib/workspaceStudio',()=>({openWorkspaceStudio:h.openStudio}));
vi.mock('@/app/[locale]/_components/ReferenceImageUpload',()=>({default:({value,onChange}:any)=>React.createElement('input',{'aria-label':'Uploaded reference',value:value||'',onChange:(e:any)=>onChange(e.target.value||null)})}));
vi.mock('@/services/useFreeformGenerate',()=>({useFreeformGenerate:()=>({generate:vi.fn(),isGenerating:false})}));
vi.mock('@/lib/template_workflows',()=>({getTemplateWorkflows:()=>[],videoShowWorkflow:()=>({key:'video'}),packPdfWorkflow:()=>({key:'pack-pdf'})}));
vi.mock('@/lib/template_packs',()=>({getPackTiers:()=>[]}));
import ReproduceWorkbench from '@/app/[locale]/_components/ReproduceWorkbench';
const props={locale:'en',templateId:'template-test',parameters:[{name:'subject',label:'Subject',type:'text' as const,description:'Subject'}],initialParams:{subject:'cat'},basePrompt:'Draw {{subject}}',allowGeneration:true,trackingContentId:'template-test:cat',col1:{mode:'source' as const,image:React.createElement('img',{alt:'source',src:'/source.png'}),sourceReferenceUrl:'/source.png',copyText:'Draw cat',shareUrl:'/example/cat',title:'Cat'}};
beforeEach(()=>{vi.clearAllMocks();vi.stubGlobal('React',React);Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:h.clipboard.mockResolvedValue(undefined)}});});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
describe('mobile workbench entry',()=>{
 it('links directly to the parameter area without generating or signing in',()=>{
  render(React.createElement(ReproduceWorkbench,props));
  const entry=screen.getByRole('link',{name:'remixThis'});
  expect(entry.getAttribute('href')).toBe('#customize');expect(document.querySelector('#customize')).not.toBeNull();
  fireEvent.click(entry);expect(h.generate).not.toHaveBeenCalled();
  expect(h.event).toHaveBeenCalledWith(expect.objectContaining({contentId:'generation:entry_click:template-test:cat'}));
 });
 it('records one edit milestone, without recording parameter values',()=>{
  render(React.createElement(ReproduceWorkbench,props));
  const input=screen.getByDisplayValue('cat');fireEvent.change(input,{target:{value:'private dog'}});fireEvent.change(input,{target:{value:'private rabbit'}});
  const edits=h.event.mock.calls.filter(([e])=>e.contentId.includes('params_edit'));expect(edits).toHaveLength(1);
  expect(JSON.stringify(edits)).not.toContain('private');
 });
 it('records prompt copying as copy, never as a generation',async()=>{
  render(React.createElement(ReproduceWorkbench,{...props,allowGeneration:false}));
  expect(screen.queryByRole('link',{name:'remixThis'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'copyPrompt'}));
  await waitFor(()=>expect(h.action).toHaveBeenCalledWith(expect.anything(),'copy'));
  expect(h.generate).not.toHaveBeenCalled();expect(h.action).not.toHaveBeenCalledWith(expect.anything(),'generate');
 });
});

describe('explicit example reference handoff',()=>{
 const source='https://cdn.curify-ai.com/images/nano_insp/rose.jpg';
 const photoProps={...props,optionalImageUpload:true,col1:{...props.col1,sourceReferenceUrl:source}};
 it('keeps browsing free of generation and only passes a reference after selection',()=>{
  render(React.createElement(ReproduceWorkbench,photoProps));
  expect(h.options.referenceImageUrl).toBeUndefined();
  fireEvent.click(screen.getByRole('checkbox',{name:'Use this example as a visual reference'}));
  fireEvent.change(screen.getByDisplayValue('cat'),{target:{value:'blue rose nails'}});
  expect(h.generate).not.toHaveBeenCalled();expect(h.options.referenceImageUrl).toBe(source);
  h.options.onConfirmed();
  expect(h.openStudio).toHaveBeenCalledWith('en',expect.objectContaining({tasks:[expect.objectContaining({reference:source,params:{subject:'blue rose nails'}})]}));
  expect(JSON.stringify(h.event.mock.calls)).not.toContain(source);
 });
 it('can clear the source or replace it with an upload',()=>{
  render(React.createElement(ReproduceWorkbench,photoProps));
  const checkbox=screen.getByRole('checkbox',{name:'Use this example as a visual reference'});
  fireEvent.click(checkbox);fireEvent.click(checkbox);expect(h.options.referenceImageUrl).toBeUndefined();
  fireEvent.click(checkbox);fireEvent.change(screen.getByLabelText('Uploaded reference'),{target:{value:'https://example.test/upload.png'}});
  expect((checkbox as HTMLInputElement).checked).toBe(false);expect(h.options.referenceImageUrl).toBe('https://example.test/upload.png');
 });
 it('does not advertise reference support on text-only tutorials or foreign sources',()=>{
  const {rerender}=render(React.createElement(ReproduceWorkbench,{...photoProps,optionalImageUpload:false}));
  expect(screen.queryByRole('checkbox')).toBeNull();
  rerender(React.createElement(ReproduceWorkbench,{...photoProps,col1:{...photoProps.col1,sourceReferenceUrl:'https://example.test/rose.jpg'}}));
  expect(screen.queryByRole('checkbox')).toBeNull();
 });
});
