// Run with Chrome and Playwright. Failures are injected in the test browser only.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const paths = ["/blog/ai-industrial-design-concept-review", "/blog/dieline-generator-guide", "/about"];
const base = process.env.EDITORIAL_TEST_BASE || "http://localhost:39428";
const cases = process.env.FAULT_MODES?.split(",") ?? ["normal", "no-js", "blocked-js", "shared-chunk", "delayed-failure", "hydration-mismatch"];
async function check(browser, path, mode) {
  const context = await browser.newContext({ viewport: {width:390,height:844}, isMobile:true, javaScriptEnabled: mode !== "no-js", serviceWorkers:"block" });
  try {
    let blocked = 0;
    let replay = "";
    if (process.env.REPLAY_HTML && path.endsWith("dieline-generator-guide")) {
      const html = require("node:fs").readFileSync(process.env.REPLAY_HTML,"utf8");
      const bootstrap = html.match(/<script data-article-recovery="">([\s\S]*?)<\/script>/);
      assert.ok(bootstrap);
      replay = bootstrap[1];
    }
    const errors = [];
    await context.route("**/*", async route => {
      const req = route.request();
      const url = decodeURIComponent(new URL(req.url()).pathname);
      if (!["GET","HEAD"].includes(req.method()) || url.includes("/interactions/track")) return route.abort();
      // Model an in-flight request that fails after Webpack starts waiting for it.
      if (mode === "delayed-failure" && /\/(1740|6483|7676)-.*\.js$/.test(url)) {
        blocked++;
        await new Promise(resolve => setTimeout(resolve, 8000));
        return route.abort();
      }
      if (req.resourceType() === "script" && (mode === "blocked-js" ||
        (mode === "shared-chunk" && /\/6483-/.test(url)))) {
        blocked++;
        return route.abort();
      }
      if ((replay || mode === "hydration-mismatch") && path!=="/about" && req.resourceType() === "document") {
        const response = await route.fetch();
        const source = await response.text();
        // Replay the candidate inline at parse time. Remove just the test tag
        // so the unchanged production React tree still matches the document.
        let body = source;
        if (replay) body = body.replace("</article>", () =>
          "<script>" + replay + ";document.currentScript.remove()</script></article>");
        if (mode === "hydration-mismatch") body = body.replace(/<h1\b[^>]*>/i, "$&TEST-MISMATCH ");
        assert.notEqual(body, source);
        return route.fulfill({response,body});
      }
      return route.continue();
    });
    const page = await context.newPage();
    page.on("pageerror", err => errors.push(err.message.slice(0,115)));
    const r = await page.goto(base + path, {waitUntil:"domcontentloaded",timeout:100000});
    page.on("console", m=>{if (m.type()==="error" && /chunkload|hydration/i.test(m.text())) errors.push(m.text().slice(0,100))});
    await page.waitForLoadState("load",{timeout:12000}).catch(()=>{});
    // A chunk rejection can replace successful SSR after the load event.
    await page.waitForTimeout(mode === "shared-chunk" ? 20000 : 3500);
    return {path,mode,status:r.status(),blocked,errors:errors.slice(0,2),...await page.evaluate(()=>({
      controls: document.querySelectorAll("article form, article button").length,
      title: document.title,
      recovered: !!document.querySelector("[data-article-recovery=true]"),url:location.pathname,heading:document.querySelector("h1")?.innerText,
      canonical:[...document.querySelectorAll('head link[rel="canonical"]')].map(a=>a.href),
      length:document.body.innerText.length,article:document.querySelector("article")?.innerText.length,
      error: document.documentElement.id==="__next_error__" || document.body.innerText.includes("Application error:")
    }))};
  } finally { await context.close(); }
}
(async()=>{
  const browser = await chromium.launch({channel:"chrome",headless:true});
  try {
    for(const mode of cases) {
      const rows=await Promise.all(paths.map(p=>check(browser,p,mode)));
      for(const row of rows) {
        console.log(JSON.stringify(row));
        if (row.path.endsWith("dieline-generator-guide")) {
          if (mode === "delayed-failure" && process.env.REPLAY_HTML) {
            assert.ok(row.blocked && row.recovered && !row.controls && row.title.includes("Dieline"));
          }
          if (mode === "normal") assert.ok(!row.recovered && !row.errors.length);
        }
        if(row.path!=="/about" && (row.error || row.url!==row.path || row.status!==200 || !row.heading || row.heading.includes("TEST-MISMATCH") || !(row.article>2000) || row.canonical.length!==1 || row.canonical[0]!=="https://www.curify-ai.com"+row.path)) process.exitCode=1;
      }
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
