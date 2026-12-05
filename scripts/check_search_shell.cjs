const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 const page=await browser.newPage({viewport:{width:1500,height:1100}});
 const starts=[];page.on('request',r=>{if(r.url().includes('/api/search-'))starts.push(new URL(r.url()).pathname)});
 let release;const held=new Promise(r=>release=r);
 await page.route('**/api/search-results',async route=>{await held;await route.continue()});
 await page.goto('http://localhost:3114/en/search?q=sneaker%20design',{waitUntil:'domcontentloaded',timeout:120000});
 await page.locator('section[aria-label^="Generate"]').waitFor({timeout:30000});
 await page.waitForFunction(()=>document.querySelector('[data-examples-state="loading"]'));
 await page.waitForResponse(r=>r.url().includes('/api/search-generation-plan'),{timeout:60000}).catch(()=>{});
 const before={requests:starts.slice(),heading:await page.locator('section[aria-label^="Generate"]').getAttribute('aria-label'),loading:await page.locator('[data-examples-state="loading"]').count(),falseNoResults:(await page.locator('body').innerText()).includes('No results for')};
 if(!starts.includes('/api/search-generation-plan')||!starts.includes('/api/search-web-references')||before.falseNoResults)throw Error('shell blocked or false empty state');
 await page.screenshot({path:'/private/tmp/search-shell-held.png'});
 release();await page.locator('[data-examples-state="settled"]').waitFor({timeout:60000});
 fs.writeFileSync('/private/tmp/search-shell-held.json',JSON.stringify({syntheticDelay:true,before,after:'examples settled'},null,2));
 console.log(JSON.stringify(before));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
