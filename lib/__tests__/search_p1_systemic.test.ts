import {withReferenceAbort} from '../publicReferenceFetch';
import {it,expect} from 'vitest';
import {makeExampleSubjectGate} from '../exampleSubjectEvidence';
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
 expect(referenceQuality({visible_text:'Body organs',complete_for_task:true,artifact_dominates:true,subject_match:true,output_match:false,inspectable:true,quality:5})).toBe(0);
 expect(referenceQuality({visible_text:'Body organs',complete_for_task:true,artifact_dominates:true,subject_match:true,output_match:true,inspectable:true,quality:2})).toBe(0);
 expect(referenceQuality({visible_text:'Body organs',complete_for_task:true,artifact_dominates:true,subject_match:true,output_match:true,inspectable:true,quality:4})).toBe(4);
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

it('rejects placeholder text even when a model mistakenly approves the layout',()=>{expect(referenceQuality({visible_text:'Human Anatomy Title 01 Title 02',complete_for_task:true,artifact_dominates:true,subject_match:true,output_match:true,inspectable:true,quality:5})).toBe(0);});
