// Opt-in real-provider regression; does not generate images. Saves public URLs
// and verdicts only, never API keys or signed preview tokens.
const fs=require('node:fs');const Module=require('node:module');
require('dotenv').config({path:'.env.local',quiet:true});
const entry=`
import OpenAI from 'openai';import sharp from 'sharp';
import {fetchPublicReference} from './lib/publicReferenceFetch';
import {referenceQuality} from './lib/referencePageImages';
import {reviewReferenceImages} from './lib/referenceVisualReview';
export async function review(query,url){
 const image=await fetchPublicReference(url,8000000,2,AbortSignal.timeout(15000));
 const bytes=await sharp(image.bytes).resize({width:768,height:768,fit:'inside',withoutEnlargement:true}).jpeg({quality:80}).toBuffer();
 const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY,maxRetries:0,timeout:15000});
 const start=Date.now();const verdict=(await reviewReferenceImages(client,query,[{thumbnail:bytes,url}],AbortSignal.timeout(22000)))[0];return {verdict,accepted:referenceQuality(verdict)>0,reviewMs:Date.now()-start};
}`;
(async()=>{const b=await require('esbuild').build({stdin:{contents:entry,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',packages:'external',write:false});const m=new Module(process.cwd()+'/.visual-eval.cjs');m.paths=Module._nodeModulePaths(process.cwd());m._compile(b.outputFiles[0].text,m.filename||process.cwd()+'/.visual-eval.cjs');
const cases=JSON.parse(fs.readFileSync('scripts/configs/reference_visual_quality_eval.json','utf8'));const rows=[];
for(const c of cases){try{const r=await m.exports.review(c.query,c.url);rows.push({...c,...r,pass:r.accepted===c.expectedAccepted});}catch(e){rows.push({...c,error:String(e),pass:false});}}
fs.writeFileSync(process.env.AUDIT_OUTPUT||'/private/tmp/reference-visual-quality.json',JSON.stringify(rows,null,2));console.log(JSON.stringify(rows,null,2));if(rows.some(r=>!r.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
