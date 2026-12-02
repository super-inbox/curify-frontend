// Precompute fixed catalog embeddings, never user-query embeddings.
const fs=require('fs'),path=require('path'),os=require('os');
const esbuild=require('esbuild');
(async()=>{
 const root=path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'curify-template-index-'));
 try {
  const file=path.join(dir,'retrieval.cjs');
  await esbuild.build({entryPoints:[path.join(root,'lib/searchTemplateRetrieval.ts')],bundle:true,platform:'node',format:'cjs',outfile:file,logLevel:'silent',tsconfig:path.join(root,'tsconfig.json')});
  const mod=require(file);
  if(process.argv.includes('--check')) {if(!mod.hasCurrentTemplateEmbeddings())throw Error('Template vectors are stale. Rebuild before deploy.');console.log('Template vector fingerprint matches');return;}
  require('dotenv').config({path:path.join(root,'.env.local'),quiet:true});
  const OpenAI=require('openai');const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY,maxRetries:0,timeout:60000});
  const docs=mod.getTemplateDocumentsForBuild(),entries=[];
  for(let i=0;i<docs.length;i+=128){
   const batch=docs.slice(i,i+128);const response=await client.embeddings.create({model:'text-embedding-3-small',input:batch.map(d=>d.text),encoding_format:'float'});
   for(const row of response.data.sort((a,b)=>a.index-b.index)) {
    const vector=Float32Array.from(row.embedding);
    if(vector.length!==1536)throw Error('Unexpected embedding dimension');
    entries.push({template_id:batch[row.index].template_id,vector:Buffer.from(vector.buffer).toString('base64')});
   }
  }
  fs.writeFileSync(path.join(root,'lib/generated/search-template-embeddings.json'),JSON.stringify({model:'text-embedding-3-small',documentsHash:mod.TEMPLATE_DOCUMENTS_HASH,entries})+'\n');
  console.log(`Precomputed ${entries.length} template vectors`);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e.message);process.exit(1)});
