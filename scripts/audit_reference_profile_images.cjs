const fs=require('node:fs');const {createHmac}=require('node:crypto');const {chromium}=require('playwright');
require('dotenv').config({path:'.env.local',quiet:true});
(async()=>{
 const rows=JSON.parse(fs.readFileSync(process.env.PROFILE_INPUT,'utf8'));const browser=await chromium.launch({headless:true,channel:'chrome'});const page=await browser.newPage({viewport:{width:1400,height:1000}});
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const image=url=>{const data=Buffer.from(JSON.stringify({url,expires:Date.now()+3600000})).toString('base64url');return 'http://localhost:3114/api/search-reference-image?token='+encodeURIComponent(data+'.'+createHmac('sha256',process.env.OPENAI_API_KEY).update('search-reference:'+data).digest('base64url'));};
 await page.setContent('<style>body{font:16px Arial;margin:24px}section{display:flex;gap:12px}article{width:240px;border:1px solid #ddd;padding:8px}img{width:240px;height:260px;object-fit:contain}h2{margin-top:30px}</style>'+rows.map(r=>'<h2>'+esc(r.query)+'</h2><section>'+(r.directions??[]).map(d=>'<article><img src="'+esc(image(d.imageUrl))+'"><p>'+esc(d.title)+'</p></article>').join('')+(!(r.directions??[]).length?'<p>No accepted reference'+(r.error?' (provider/review failure)':'')+'</p>':'')+'</section>').join(''),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>[...document.images].every(i=>i.complete),{},{timeout:45000}).catch(()=>{});
 const loaded=await page.locator('img').evaluateAll(es=>es.map(e=>e.naturalWidth>0));await page.screenshot({path:process.env.PROFILE_SCREENSHOT,fullPage:true});console.log(JSON.stringify({images:loaded.length,loaded:loaded.filter(Boolean).length}));await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1});
