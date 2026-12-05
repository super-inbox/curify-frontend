import {withReferenceAbort} from '../publicReferenceFetch';
import {it,expect} from 'vitest';
import {makeExampleSubjectGate,makeExampleArtifactFit} from '../exampleSubjectEvidence';
import {extractPageImages,referenceQuality} from '../referencePageImages';
import {generationContract,structuralRejection} from '../searchGenerationValidation';
it('does not let inherited subject tags establish a concrete example identity',()=>{
 const gate=makeExampleSubjectGate('human anatomy infographic');
 expect(gate({params:{subject:'Beijing opera armor'}},'Costume Infographic')).toBe(false);
 expect(gate({params:{subject:'human body'},tags:['anatomy']},'Bilingual Object Structure')).toBe(true);
 expect(gate({params:{subject:'Human Torch'},tags:['infographic']},'Marvel Character Infographic')).toBe(false);
 const shoe=makeExampleSubjectGate('sneaker design');
 expect(shoe({params:{subject:'Nanjing'}},'City Weather Design')).toBe(false);
 expect(shoe({params:{subject:'sneakers'}},'Product Photo')).toBe(true);
 expect(makeExampleSubjectGate('lifestyle guide infographic poster')({params:{topic:'fitness routine'}},'Home Lifestyle Guide Infographic')).toBe(true);
});
it('recovers declared project images when the social preview is a logo',()=>{
 const html='<meta property="og:image" content="/logo.png"><script type="application/ld+json">{"image":{"@type":"ImageObject","contentUrl":"/project.jpg"}}</script><img src="/avatar.jpg" alt="avatar"><img data-src="/design.jpg" width="900"><img src="http://127.0.0.1/private">';
 expect(extractPageImages(html,'https://example.com/project')).toEqual(['https://example.com/logo.png','https://example.com/project.jpg','https://example.com/design.jpg']);
 expect(referenceQuality({observed_subject:'human anatomy',subject_evidence:'labeled body parts',subject_relation:'exact',source_subject_relation:'unknown',artifact_area_fraction:0.9,presentation:'standalone_artifact',visible_text:'Body organs',complete_for_task:true,artifact_dominates:true,subject_match:true,output_match:false,inspectable:true,quality:5})).toBe(0);
 expect(referenceQuality({observed_subject:'human anatomy',subject_evidence:'labeled body parts',subject_relation:'exact',source_subject_relation:'unknown',artifact_area_fraction:0.9,presentation:'standalone_artifact',visible_text:'Body organs',complete_for_task:true,artifact_dominates:true,subject_match:true,output_match:true,inspectable:true,quality:2})).toBe(0);
 expect(referenceQuality({observed_subject:'human anatomy',subject_evidence:'labeled body parts',subject_relation:'exact',source_subject_relation:'unknown',artifact_area_fraction:0.9,presentation:'standalone_artifact',visible_text:'Body organs',complete_for_task:true,artifact_dominates:true,subject_match:true,output_match:true,inspectable:true,quality:4})).toBe(4);
});
it('packaging contract preserves a broad brief without mandatory invented label facts',()=>{
 const proposal={template_id:'template-food-product-packaging-design',params:{topic:'food packaging design'}};
 expect(structuralRejection(proposal)).toBeNull();
 const contract=generationContract(proposal)!;
 expect(contract.rendered_prompt).toContain('otherwise omit them');
 expect(contract.rendered_prompt).toContain('do not choose a specific food');
});

it('bounds even a DNS promise that never resolves',async()=>{const controller=new AbortController();const request=withReferenceAbort(new Promise(()=>{}),controller.signal);controller.abort();await expect(request).rejects.toThrow('reference_timeout');});

it('consumes a DNS rejection after cancellation',async()=>{const controller=new AbortController();controller.abort();await expect(withReferenceAbort(Promise.reject(Error('dns failed')),controller.signal)).rejects.toThrow('reference_timeout');});

it('ranks later subject images above generic page covers before the bounded fetch',()=>{const html='<meta property="og:image" content="/cover.jpg">'+Array.from({length:6},(_,i)=>`<img src="/generic${i}.jpg" width="900">`).join('')+'<img src="/project-7.jpg" alt="Bicycle concept design" width="1000">';expect(extractPageImages(html,'https://example.com','bicycle concept design')[0]).toBe('https://example.com/project-7.jpg');});

it('rejects placeholder text even when a model mistakenly approves the layout',()=>{expect(referenceQuality({observed_subject:'human anatomy',subject_evidence:'labeled body parts',subject_relation:'exact',source_subject_relation:'unknown',artifact_area_fraction:0.9,presentation:'standalone_artifact',visible_text:'Human Anatomy Title 01 Title 02',complete_for_task:true,artifact_dominates:true,subject_match:true,output_match:true,inspectable:true,quality:5})).toBe(0);});

it('rejects broad-family agreement and small environmental mockups despite positive relevance votes',()=>{
 const good={visible_text:'',observed_subject:'running shoe concept',subject_evidence:'athletic sole and breathable upper',subject_relation:'exact',source_subject_relation:'unknown',artifact_area_fraction:0.8,presentation:'product_design',complete_for_task:true,artifact_dominates:true,subject_match:true,output_match:true,inspectable:true,quality:4};
 expect(referenceQuality(good)).toBe(4);
 expect(referenceQuality({...good,source_subject_relation:'sibling'})).toBe(0);
 for(const subject_relation of ['broader','sibling','unknown'])expect(referenceQuality({...good,subject_relation})).toBe(0);
 expect(referenceQuality({...good,artifact_area_fraction:0.2})).toBe(0);
 expect(referenceQuality({...good,presentation:'environment_mockup'})).toBe(0);
 expect(referenceQuality({...good,artifact_area_fraction:1.2})).toBe(0);
 expect(referenceQuality({...good,subject_evidence:''})).toBe(0);
});
it('ranks own requested artifact above tag-only adjacent knowledge across subjects',()=>{
 for(const query of ['human anatomy infographic','bicycle structure diagram','木星结构图']){
  const fit=makeExampleArtifactFit(query);
  expect(fit({params:{subject:'example'}},'Bilingual Object Structure Labeling')).toBeGreaterThan(fit({tags:['anatomy','structure']},'Science Facts Infographic'));
 }
 for(const [query,exact,adjacent] of [['company timeline','Company Timeline','Company Profile'],['city map','Watercolor Map','Travel Journal'],['product comparison','Product Comparison','Product Photo']]){
  const fit=makeExampleArtifactFit(query);expect(fit({},exact)).toBeGreaterThan(fit({tags:[query]},adjacent));
 }
 expect(makeExampleArtifactFit('human facts')({},'Structure Labeling')).toBe(0);
});

it('observes images without the requested label before reconciling subtype evidence',async()=>{
 const {reviewReferenceImages}=await import('../referenceVisualReview');
 const calls:any[]=[];
 const client={chat:{completions:{create:async(args:any)=>{calls.push(args);return {choices:[{message:{content:JSON.stringify({images:calls.length===1?[{index:0,subject:'hiking boot',features:'rugged ankle support',presentation:'product_design',artifact_area_fraction:0.8,visible_text:'',inspectable:true,quality:4}]:[{index:0,subject_relation:'sibling'}]})}}]};}}}};
 const result=await reviewReferenceImages(client as any,'sneaker design',[{thumbnail:Buffer.from('test'),url:'https://example.com/HIKER.jpg'}]);
 expect(JSON.stringify(calls[0])).not.toContain('sneaker');
 expect(JSON.stringify(calls[1])).toContain('hiking boot');
 expect(JSON.stringify(calls[1])).toContain('HIKER.jpg');
 expect(result[0].subject_relation).toBe('sibling');
});
it('does not let task-aware approval override query-blind composition evidence',async()=>{
 const {reviewReferenceImages}=await import('../referenceVisualReview');let call=0;
 const client={chat:{completions:{create:async()=>({choices:[{message:{content:JSON.stringify({images:++call===1?[{index:0,subject:'portfolio banner',features:'small thumbnails under sales heading',presentation:'marketing_banner',artifact_area_fraction:0.2,visible_text:'Design services'}]:[{index:0,visible_text:'Package design',presentation:'standalone_artifact',artifact_area_fraction:0.9,subject_relation:'exact',source_subject_relation:'unknown',observed_subject:'food packaging',subject_evidence:'box',complete_for_task:true,artifact_dominates:true,subject_match:true,output_match:true,inspectable:true,quality:5}]})}}]})}}};
 const [rating]=await reviewReferenceImages(client as any,'food packaging design',[{thumbnail:Buffer.from('test'),url:'https://example.com/portfolio.jpg'}]);
 expect(call).toBe(1);expect(referenceQuality(rating)).toBe(0);
});

it('chooses a declared adequate responsive image without downloading both original and fallback',()=>{
 const urls=extractPageImages('<img src="/original.jpg" srcset="/small.jpg 320w, /medium.jpg 800w, /huge.jpg 3000w" alt="design">','https://example.com');
 expect(urls).toEqual(['https://example.com/medium.jpg']);
});
it('records failed as well as successful stage durations',async()=>{
 const {createReferenceTimer}=await import('../referenceTiming');const events:any[]=[];const timer=createReferenceTimer(Date.now(),events);
 await expect(timer('fetch',async()=>{throw Error('failed')},{source:2})).rejects.toThrow('failed');
 expect(events[0]).toMatchObject({stage:'fetch',source:2,ok:false});expect(events[0].durationMs).toBeGreaterThanOrEqual(0);
});

it('still rejects a private address supplied through the request DNS cache',async()=>{
 const {fetchPublicReference}=await import('../publicReferenceFetch');
 const cache=new Map([['example.com',Promise.resolve([{address:'127.0.0.1',family:4}])]]);
 await expect(fetchPublicReference('https://example.com/image.jpg',100,2,AbortSignal.timeout(100),cache)).rejects.toThrow('private_reference_host');
});
