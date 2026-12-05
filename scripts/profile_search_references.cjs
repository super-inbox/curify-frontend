// Real-provider profiling, no generation. Bypass only the final result cache;
// replaySources optionally holds discovery constant for a controlled comparison.
const fs=require('node:fs');const Module=require('node:module');
require('dotenv').config({path:'.env.local',quiet:true});
(async()=>{
 let code;
 if(process.env.PROFILE_BUNDLE)code=fs.readFileSync(process.env.PROFILE_BUNDLE,'utf8');
 else {const build=await require('esbuild').build({stdin:{contents:"export {getSearchWebReferences} from './lib/searchWebReferences';",resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',packages:'external',write:false,plugins:[{name:'server-only-profile',setup(b){b.onResolve({filter:/^server-only$/},()=>({path:'server-only',namespace:'empty'}));b.onLoad({filter:/.*/,namespace:'empty'},()=>({contents:''}));}}]});code=build.outputFiles[0].text;}
 if(process.env.SAVE_PROFILE_BUNDLE)fs.writeFileSync(process.env.SAVE_PROFILE_BUNDLE,code);
 const m=new Module(process.cwd()+'/.reference-profile.cjs');m.paths=Module._nodeModulePaths(process.cwd());m._compile(code,process.cwd()+'/.reference-profile.cjs');
 const queries=process.env.QUERIES_JSON?JSON.parse(process.env.QUERIES_JSON):['sneaker design','lifestyle guide infographic poster','food packaging design','mountain bike 3d drawing','watercolor travel map','human anatomy infographic'];
 const replay=process.env.REPLAY_LEDGER?JSON.parse(fs.readFileSync(process.env.REPLAY_LEDGER,'utf8')):null;const rows=[];
 for(const query of queries){const row={query};try{const directions=await m.exports.getSearchWebReferences(query,'en',{bypassCache:true,onProfile:p=>row.profile=p,...(replay?{replaySources:replay.find(r=>r.query===query).profile.sources}:{})});row.directions=directions.map(d=>{let imageUrl;try{imageUrl=JSON.parse(Buffer.from(new URL(d.reference_image_url,'https://example.com').searchParams.get('token').split('.')[0],'base64url').toString()).url;}catch{}return {title:d.title,confidence:d.confidence,source_url:d.source_url,imageUrl};});}catch(e){row.error=String(e);}rows.push(row);fs.writeFileSync(process.env.PROFILE_OUTPUT||'/private/tmp/reference-profile.json',JSON.stringify(rows,null,2));console.log(JSON.stringify({query,totalMs:row.profile?.totalMs,firstAcceptedMs:row.profile?.firstAcceptedMs,count:row.directions?.length,error:row.error}));}
})().catch(e=>{console.error(e);process.exitCode=1});
