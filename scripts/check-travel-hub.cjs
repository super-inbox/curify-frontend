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
    assert(!html.includes('/illustrations/travel/route.mp4'));
    assert(!html.includes('cursor-pointer font-semibold text-purple-700'));
    for (const slug of ['animated-travel-map','social-media-publishing-workflow']){
      assert.equal(html.split('href="/blog/'+slug+'"').length,2,lang+' '+slug);
    }
    assert.equal(html.split('Skill · EN').length,3,lang);
    console.log(lang,templates.length,'template routes');
  }
  const blog=await page('/blog/animated-travel-map');
  assert(blog.includes('/illustrations/travel/route.mp4'));
  assert(blog.includes('/skill-download/travel-project') && blog.includes('/skill-download/travel-skill'));
  assert((await page('/blog/social-media-publishing-workflow')).includes('/skill-download/publishing-skill'));
  const detail=await page('/fr/nano-template/travel');
  assert(!detail.includes('Example prompts') && detail.includes('/fr/topics/travel'));
  for (const path of ['/nano-template/city-miniature/example/template-city-miniature-tokyo','/nano-template/travel/example/template-travel-tokyo','/nano-template/travel/example/template-travel-osaka','/nano-template/series-travel/example/template-series-travel-kyoto-10-9-15-9-2026','/nano-template/3d-region-landmark-map/example/template-3d-region-landmark-map-japan']){
    const html=await page(path);
    assert(html.includes('rel="canonical" href="https://www.curify-ai.com'+path+'"'),path);
  }
  for(const file of ['skills/travel-route.zip','skills/social-publishing/SKILL.md','skills/travel-route/SKILL.md']){
    const res=await fetch(origin+'/'+file);
    assert(!res.ok,file);
  }
  for(const asset of ['travel-project','travel-skill','publishing-skill']){
    const res=await fetch(origin+'/api/skill-download?asset='+asset,{method:'POST'});
    assert.equal(res.status,401,asset);
    assert.match(res.headers.get('cache-control'),/no-store/);
    assert.match(await page('/skill-download/'+asset), /name="robots" content="noindex/);
  }
  const xml=await (await fetch(origin+'/sitemap-blogs.xml')).text();
  for(const slug of ['animated-travel-map','social-media-publishing-workflow']){
    assert.equal(xml.split('<loc>https://www.curify-ai.com/blog/'+slug+'</loc>').length,2);
    assert(!xml.includes('/zh/blog/'+slug));
  }
  for(const file of ['illustrations/travel/route.mp4']){
    const res=await fetch(origin+'/'+file);
    assert.equal(res.status,200,file);
    assert.deepEqual(Buffer.from(await res.arrayBuffer()),require('node:fs').readFileSync('public/'+file),file);
  }
  console.log('Downloads, articles, examples and template passed');
})().catch(e=>{console.error(e);process.exitCode=1});
