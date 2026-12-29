// Local-only. Mock the file response and simulate a sign-in in a second tab.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.TRAVEL_BASE || 'http://localhost:39232';
assert.equal(new URL(base).hostname,'localhost');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for(const asset of ['travel-project','travel-skill','publishing-skill']){
      const ctx=await browser.newContext({viewport:{width:390,height:844}});
      const page=await ctx.newPage();
      page.setDefaultTimeout(12000);
      const requests=[];
      await ctx.route('**/*',async route=>{
        const req=route.request(),url=new URL(req.url());
        if(url.origin!==base||url.pathname.includes('/interactions/'))return route.abort();
        if(url.pathname==='/api/skill-download'){
          requests.push([req.method(),url.searchParams.get('asset')]);
          if(req.headers().authorization!=='Bearer local-fixture')return route.fulfill({status:401});
          return route.fulfill({headers:{'Content-Disposition':'attachment'},body:'local fixture'});
        }
        return route.continue();
      });
      const slug=asset==='publishing-skill'?'social-media-publishing-workflow':'animated-travel-map';
      await page.goto(base+'/blog/'+slug,{waitUntil:'domcontentloaded'});
      if(asset==='travel-skill')await page.evaluate(()=>{
        localStorage.setItem('curifyUser',JSON.stringify({user_id:'reader'}));
        localStorage.setItem('access_token','expired-fixture');
      });
      await page.locator('#skill a[href="/skill-download/'+asset+'"]').click();
      await page.getByText('Continue with email',{exact:true}).first().waitFor();
      assert.equal(await page.locator('main a[href="/blog/'+slug+'#skill"]').count(),1);
      const tab=await ctx.newPage();
      await tab.goto(base+'/blog/'+slug,{waitUntil:'domcontentloaded'});
      const download=page.waitForEvent('download');
      await tab.evaluate(()=>{
        localStorage.setItem('access_token','local-fixture');
        localStorage.setItem('curifyUser',JSON.stringify({user_id:'reader'}));
      });
      assert.equal((await download).suggestedFilename(),asset==='travel-project'?'travel-route.zip':'SKILL.md');
      assert.deepEqual(requests,Array(asset==='travel-skill'?2:1).fill(['POST',asset]));
      console.log('Passed',asset);
      await ctx.close();
    }
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
