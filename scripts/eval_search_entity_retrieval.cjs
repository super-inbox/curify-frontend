// Explicit live evaluation; calls text/embedding APIs, never image generation.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),esbuild=require('esbuild');
(async()=>{
 const root=path.resolve(__dirname,'..');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'entity-eval-'));
 try {
 const entry=`export {buildSearchGenerationPlan} from '${root}/lib/searchGenerationPlan';export {retrieveTemplateCandidatesForQuery} from '${root}/lib/searchTemplateRetrieval';export {rerankTemplateCandidatesForQuery} from '${root}/lib/searchTemplateMatch';export {validateGenerationProposals} from '${root}/lib/searchGenerationValidation';`;
 const outfile=path.join(dir,'eval.cjs');
 await esbuild.build({stdin:{contents:entry,resolveDir:root,loader:'ts'},bundle:true,platform:'node',format:'cjs',outfile,tsconfig:path.join(root,'tsconfig.json'),plugins:[{name:'cli-cache',setup(b){b.onResolve({filter:/^next\/cache$/},()=>({path:'next/cache',namespace:'cli'}));b.onLoad({filter:/.*/,namespace:'cli'},()=>({contents:'export const unstable_cache=(fn)=>fn;',loader:'js'}));}}]});
 require('dotenv').config({path:process.env.SEARCH_EVAL_ENV_FILE||path.join(root,'.env.local'),quiet:true});
 const m=require(outfile);const config=require('./configs/search_entity_retrieval_eval.json');const catalog=require('../public/data/nano_templates.json');
 const language=new Set(catalog.filter(t=>t.generation_constraints?.requires_explicit_language_learning).map(t=>t.id));
 const results=[];
 for(const c of config.cases){
  let candidates=[],reranked=[];const start=Date.now();
  const plan=await m.buildSearchGenerationPlan(c.query,'en',{
   candidateRetriever:async q=>{candidates=await m.retrieveTemplateCandidatesForQuery(q,{strict:true});return candidates;},
   targetedReranker:async(q,ids)=>{reranked=await m.rerankTemplateCandidatesForQuery(q,ids,{strict:true});return reranked;},
   validator:m.validateGenerationProposals,
  });
  const pass=plan.status==='ready'&&plan.source==='similarity'&&plan.directions.some(d=>c.expected_any.includes(d.template_id))&&(!c.forbid_language_learning||plan.directions.every(d=>!language.has(d.template_id)));
  const result={id:c.id,query:c.query,pass,elapsed_ms:Date.now()-start,candidates,reranked,plan};results.push(result);
  console.log(JSON.stringify({id:c.id,pass,source:plan.source,templates:plan.directions.map(d=>d.template_id)}));
 }
 const out=process.env.SEARCH_EVAL_REPORT || path.join(os.tmpdir(),'search-entity-eval-report.json');fs.writeFileSync(out,JSON.stringify(results,null,2)+'\n');console.log(`Report: ${out}`);
 if(results.some(r=>!r.pass))process.exitCode=1;
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e.name);process.exitCode=1;});
