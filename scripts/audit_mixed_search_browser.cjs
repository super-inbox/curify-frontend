const {chromium}=require('playwright');const fs=require('node:fs');
const queries=process.env.QUERIES_JSON?JSON.parse(process.env.QUERIES_JSON):['sneaker design','lifestyle guide infographic poster','food packaging design','mountain bike 3d drawing','watercolor travel map','human anatomy infographic'];
const out=process.env.AUDIT_DIR||'/private/tmp/mixed-search-audit';fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({headless:true,channel:'chrome'});const results=[];
 for(let n=0;n<queries.length;n++){
  const query=queries[n];const page=await browser.newPage({viewport:{width:1500,height:1100}});const t=Date.now();const row={query,locale:'en',baseline:process.env.AUDIT_BASELINE||'10ec02ea local with real providers',responses:[],failures:[]};
  page.on('response',async response=>{if(/\/api\/search-(generation-plan|web-references)(?:\?|$)/.test(response.url())){try{row.responses.push({endpoint:new URL(response.url()).pathname,status:response.status(),elapsedMs:Date.now()-t,body:await response.json()})}catch{}}});
  page.on('requestfailed',r=>{if(r.url().includes('/api/search-'))row.failures.push({endpoint:new URL(r.url()).pathname,error:r.failure()?.errorText,elapsedMs:Date.now()-t})});
  try{
   await page.goto('http://localhost:3114/en/search?q='+encodeURIComponent(query),{waitUntil:'domcontentloaded',timeout:120000});
   row.domReadyMs=Date.now()-t;
   await page.waitForFunction(()=>{const s=document.querySelector('section[aria-label^="Generate"]');return s && !s.textContent.includes('Matching templates') && !s.textContent.includes('Finding web references') && !s.getAttribute('aria-busy')?.includes('true')},{},{timeout:75000}).catch(()=>{row.waitTimedOut=true});
   await page.waitForFunction(()=>[...document.querySelectorAll('section[aria-label^="Generate"] img')].every(i=>i.complete),{},{timeout:15000}).catch(()=>{});
   const section=page.locator('section[aria-label^="Generate"]');
   if(await section.count()){
    row.section=await section.innerText();row.cards=await section.locator('article').evaluateAll(es=>es.map(e=>({title:e.querySelector('h3')?.textContent,image:e.querySelector('img')?.src,loaded:e.querySelector('img')?.complete&&e.querySelector('img')?.naturalWidth>0,links:[...e.querySelectorAll('a')].map(a=>({text:a.textContent,href:a.href})),selected:e.querySelector('input')?.checked})));
    await section.screenshot({path:out+'/'+n+'-directions.png'});
   }
   row.exampleLinks=await page.locator('a[href*="/example/"]').evaluateAll(es=>es.slice(0,10).map(a=>({title:a.textContent,href:a.href,image:a.querySelector('img')?.src})));
   await page.screenshot({path:out+'/'+n+'-page.png',fullPage:false});
  }catch(e){row.error=String(e)}
  row.totalMs=Date.now()-t;results.push(row);fs.writeFileSync(out+'/ledger.json',JSON.stringify(results,null,2));console.log(JSON.stringify({query,cards:row.cards?.length,responses:row.responses.map(r=>({endpoint:r.endpoint,status:r.status,elapsedMs:r.elapsedMs,count:r.body.directions?.length})),error:row.error,timeout:row.waitTimedOut}));await page.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
