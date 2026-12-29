// Run against next start. Check raw SSR, without client-side hydration.
const assert = require('node:assert/strict');
const origin = process.env.TRAVEL_BASE || 'http://localhost:39229';
const templates = require('../public/data/nano_templates.json').filter(t=>t.topics.includes('travel'));
async function page(path) {
  const res = await fetch(origin + path);
  assert.equal(res.status, 200, path);
  const body = (await res.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');
  assert(!body.includes('__next_error__'),path);
  assert.equal(body.match(/<h1\b/g)?.length,1,path);
  return body;
}
(async()=>{
  for(const lang of ['en','zh','fr','ja','ko','tr','ru','de','es','hi']){
    const prefix=lang==='en'?'':'/'+lang;
    const path=prefix+'/topics/travel';
    const html=await page(path);
    assert(html.includes('rel="canonical" href="https://www.curify-ai.com'+path+'"'),path);
    for(const t of templates) assert(html.includes('href="'+prefix+'/nano-template/'+t.id.slice(9)+'"'),lang+' '+t.id);
    if(prefix)assert(!/View prompt|Make Wall Art|>Gallery<|template-travel\.category/.test(html),lang);
    assert(html.includes('/illustrations/travel/route.mp4'));
    console.log(lang,templates.length,'template routes');
  }
  const blog=await page('/blog/animated-travel-map');
  assert(blog.includes('/skills/travel-route.zip') && blog.includes('/skills/travel-route/SKILL.md'));
  assert((await page('/blog/social-media-publishing-workflow')).includes('/skills/social-publishing/SKILL.md'));
  const detail=await page('/fr/nano-template/travel');
  assert(!detail.includes('Example prompts') && detail.includes('/fr/topics/travel'));
  for (const path of ['/nano-template/city-miniature/example/template-city-miniature-tokyo','/nano-template/travel/example/template-travel-tokyo','/nano-template/travel/example/template-travel-osaka','/nano-template/series-travel/example/template-series-travel-kyoto-10-9-15-9-2026','/nano-template/3d-region-landmark-map/example/template-3d-region-landmark-map-japan']){
    const html=await page(path);
    assert(html.includes('rel="canonical" href="https://www.curify-ai.com'+path+'"'),path);
  }
  for(const file of ['skills/travel-route.zip','skills/social-publishing/SKILL.md','skills/travel-route/SKILL.md','illustrations/travel/route.mp4']){
    const res=await fetch(origin+'/'+file);
    assert.equal(res.status,200,file);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()),require('node:fs').readFileSync('public/'+file),file);
  }
  console.log('Downloads, articles, examples and template passed');
})().catch(e=>{console.error(e);process.exitCode=1});
