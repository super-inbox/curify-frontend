const {chromium}=require('playwright');const fs=require('node:fs');
const queries=process.env.QUERIES_JSON?JSON.parse(process.env.QUERIES_JSON):['sneaker design','lifestyle guide infographic poster','food packaging design','mountain bike 3d drawing','watercolor travel map','human anatomy infographic'];
const out=process.env.AUDIT_DIR||'/private/tmp/mixed-search-audit';fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({headless:true,channel:'chrome'});const results=[];
 for(let n=0;n<queries.length;n++){
  const query=queries[n];const page=await browser.newPage({viewport:{width:1500,height:1100}});const t=Date.now();const row={query,locale:'en',baseline:process.env.AUDIT_BASELINE||'10ec02ea local with real providers',responses:[],failures:[]};
  const requestStarts=new Map();page.on('request',r=>{if(/\/api\/search-(generation-plan|web-references)(?:\?|$)/.test(r.url()))requestStarts.set(r,Date.now());});
  page.on('response',async response=>{if(/\/api\/search-(generation-plan|web-references)(?:\?|$)/.test(response.url())){try{
   const headersMs=Date.now()-t;let body;
   if((response.headers()['content-type']??'').includes('application/x-ndjson')){const events=(await response.text()).trim().split('\n').filter(Boolean).map(JSON.parse);body={directions:events.filter(e=>e.type==='reference').map(e=>e.direction),streamEvents:events.map(e=>({type:e.type,reason:e.reason}))};}
   else body=await response.json();
   row.responses.push({endpoint:new URL(response.url()).pathname,status:response.status(),headersMs,elapsedMs:Date.now()-t,requestDurationMs:requestStarts.has(response.request())?Date.now()-requestStarts.get(response.request()):null,body});
  }catch{}}});
  page.on('requestfailed',r=>{if(r.url().includes('/api/search-'))row.failures.push({endpoint:new URL(r.url()).pathname,error:r.failure()?.errorText,elapsedMs:Date.now()-t})});
  try{
   await page.addInitScript(()=>{window.__referenceStreamEvents=[];const original=window.fetch.bind(window);window.fetch=async(...args)=>{const response=await original(...args);if(String(args[0]).includes('/api/search-web-references')&&response.headers.get('content-type')?.includes('application/x-ndjson')){void(async()=>{const reader=response.clone().body.getReader();const decoder=new TextDecoder();let buffer='';try{while(true){const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done});let end;while((end=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,end);buffer=buffer.slice(end+1);if(line.trim()){const event=JSON.parse(line);window.__referenceStreamEvents.push({type:event.type,atMs:performance.now(),id:event.direction?.template_id,progress:event.progress});}}if(done)break;}}catch{}})();}return response;};window.__mixedTimes={};new MutationObserver(()=>{const cards=[...document.querySelectorAll('section[aria-label^="Generate"] article')];for(const kind of ['Template','Web reference'])if(!window.__mixedTimes[kind]&&cards.some(c=>c.textContent.includes(kind)))window.__mixedTimes[kind]=performance.now();}).observe(document,{childList:true,subtree:true});});
   const pendingResponses=['search-generation-plan','search-web-references'].map(endpoint=>page.waitForResponse(r=>new URL(r.url()).pathname==='/api/'+endpoint,{timeout:65000}).then(()=>endpoint).catch(()=>endpoint+':not_received'));
   await page.goto('http://localhost:3114/en/search?q='+encodeURIComponent(query),{waitUntil:'domcontentloaded',timeout:120000});
   row.domReadyMs=Date.now()-t;
   row.responseWait=await Promise.all(pendingResponses);
   await page.waitForFunction(()=>{const s=document.querySelector('section[aria-label^="Generate"]');return s && s.dataset.referenceState==='settled' && !document.querySelector('[data-examples-state="loading"],[data-examples-state="expanding"]') && !s.textContent.includes('Matching templates') && !s.textContent.includes('Finding web references') && !s.getAttribute('aria-busy')?.includes('true')},{},{timeout:75000}).catch(()=>{row.waitTimedOut=true});
   await page.waitForFunction(()=>[...document.querySelectorAll('section[aria-label^="Generate"] img')].every(i=>i.complete),{},{timeout:15000}).catch(()=>{});
   const section=page.locator('section[aria-label^="Generate"]');
   if(await section.count()){
    row.section=await section.innerText();row.cards=await section.locator('article').evaluateAll(es=>es.map(e=>({title:e.querySelector('h3')?.textContent,image:e.querySelector('img')?.src,loaded:e.querySelector('img')?.complete&&e.querySelector('img')?.naturalWidth>0,links:[...e.querySelectorAll('a')].map(a=>({text:a.textContent,href:a.href})),selected:e.querySelector('input')?.checked})));
    row.firstCardMs=await page.evaluate(()=>window.__mixedTimes);
    if(row.cards.length>5)throw Error('card_cap_exceeded');
    const boxes=section.locator('input[type="checkbox"]');
    row.selectionChecks=[];
    for(let i=0;i<Math.min(2,await boxes.count());i++){
      await boxes.nth(i).click();
      const selected=await boxes.evaluateAll(es=>es.filter(e=>e.checked).length);
      const text=await section.innerText();
      if(!text.includes('Total: '+selected*5))throw Error('credit_total_mismatch');
      row.selectionChecks.push({toggled:i,selected,credits:selected*5});
    }
    for(let i=Math.min(2,await boxes.count())-1;i>=0;i--)await boxes.nth(i).click();
    await section.screenshot({path:out+'/'+n+'-directions.png'});
   }
   row.streamEvents=await page.evaluate(()=>window.__referenceStreamEvents??[]);
   row.exampleLinks=await page.locator('a[href*="/example/"]').evaluateAll(es=>es.slice(0,10).map(a=>({title:a.closest('.group')?.querySelector('p[title]')?.textContent,href:a.href,image:a.querySelector('img')?.src})));
   const examples=page.locator('section').filter({has:page.getByRole('heading',{name:'Examples',exact:true})});
   if(await examples.count())await examples.first().screenshot({path:out+'/'+n+'-examples.png'});
   await page.screenshot({path:out+'/'+n+'-page.png',fullPage:false});
   const customize=row.cards?.flatMap(c=>c.links).find(l=>l.text==='Customize');
   if(customize){
    const expected=Object.fromEntries(new URL(customize.href).searchParams);
    const response=await page.goto(customize.href,{waitUntil:'domcontentloaded',timeout:120000});
    const matched=await page.waitForFunction(values=>{const actual=[...document.querySelectorAll('input,textarea,select')].map(e=>e.value);return Object.values(values).every(v=>actual.includes(v));},expected,{timeout:15000}).then(()=>true).catch(()=>false);
    row.destination={url:page.url(),status:response.status(),expectedParams:expected,prefillMatched:matched};
    if(!matched)throw Error('destination_prefill_mismatch');
   }
  }catch(e){row.error=String(e)}
  row.totalMs=Date.now()-t;results.push(row);fs.writeFileSync(out+'/ledger.json',JSON.stringify(results,null,2));console.log(JSON.stringify({query,cards:row.cards?.length,responses:row.responses.map(r=>({endpoint:r.endpoint,status:r.status,elapsedMs:r.elapsedMs,count:r.body.directions?.length})),error:row.error,timeout:row.waitTimedOut}));await page.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
