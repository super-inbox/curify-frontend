// Run with Chrome and Playwright. Failures are injected in the test browser only.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const editorial = "/blog/ai-industrial-design-concept-review";
const paths = [
  "/", "/about", "/tools/asl-video-translator", "/blog/dieline-generator-guide",
  "/nano-template/children-english-vocab-spelling",
  "/nano-template/children-english-vocab-spelling/example/template-children-english-vocab-spelling-weather",
  "/nano-banana-pro-prompts/462", "/nano-banana-pro-prompts/tag/kitchen-organization",
  "/topics/character", editorial,
];
const base = process.env.EDITORIAL_TEST_BASE || "http://localhost:39428";
// Run against a production build. For pre-deploy replay, set REPLAY_HTML to
// the local Dieline SSR HTML and EDITORIAL_TEST_BASE to the deployed origin.
// Set SHELL_CHUNK to the shared provider chunk ID if the build graph changes.
const chunkId = process.env.SHELL_CHUNK || "6483";
const cases = process.env.FAULT_MODES?.split(",") ?? ["normal", "no-js", "blocked-js", "shared-chunk", "delayed-failure", "hydration-mismatch"];
async function check(browser, path, mode) {
  const context = await browser.newContext({ viewport: {width:390,height:844}, isMobile:true, javaScriptEnabled: mode !== "no-js", serviceWorkers:"block" });
  try {
    let blocked = 0;
    let replay = "";
    if (process.env.REPLAY_HTML && path !== editorial) {
      const html = require("node:fs").readFileSync(process.env.REPLAY_HTML,"utf8");
      const bootstrap = html.match(/<script data-shell-bootstrap="">([\s\S]*?)<\/script>/);
      assert.ok(bootstrap);
      replay = bootstrap[1];
    }
    const errors = [];
    await context.route("**/*", async route => {
      const req = route.request();
      const url = decodeURIComponent(new URL(req.url()).pathname);
      if (!["GET","HEAD"].includes(req.method()) || url.includes("/interactions/track")) return route.abort();
      const shared = req.resourceType() === "script" &&
        url.startsWith("/_next/static/chunks/" + chunkId + "-");
      // Model an in-flight request that fails after Webpack starts waiting for it.
      if (mode === "delayed-failure" && shared) {
        blocked++;
        await new Promise(resolve => setTimeout(resolve, 8000));
        return route.abort();
      }
      if (req.resourceType() === "script" && (mode === "blocked-js" ||
        (mode === "shared-chunk" && shared))) {
        blocked++;
        return route.abort();
      }
      if ((replay || mode === "hydration-mismatch")  && req.resourceType() === "document") {
        const response = await route.fetch();
        const source = await response.text();
        // Replay the candidate inline at parse time. Remove just the test tag
        // so the unchanged production React tree still matches the document.
        let body = source;
        if (replay) body = body.replace(/<body[^>]*>/, tag => tag +
          "<script>" + replay + ";document.currentScript.remove()</script>");
        if (mode === "hydration-mismatch") body = body.replace(/<h[12]\b[^>]*>/i, "$&TEST-MISMATCH ");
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
      controls: document.querySelectorAll("main button:enabled,main input:enabled").length,
      title: document.title,
      recovered: !!document.querySelector("[data-shell-recovery=true]"),url:location.pathname,heading:document.querySelector(location.pathname === "/about" ? "main h2" : "main h1")?.innerText,
      canonical:[...document.querySelectorAll('head link[rel="canonical"]')].map(a=>a.href),
      length:document.body.innerText.length,mainLength:document.querySelector("main")?.innerText.length,
      error: document.documentElement.id==="__next_error__" || document.body.innerText.includes("Application error:")
    }))};
  } finally { await context.close(); }
}
(async()=>{
  const browser = await chromium.launch({channel:"chrome",headless:true});
  try {
    for(const mode of cases) {
      for (let i = 0; i < paths.length; i += 3) {
        const rows = await Promise.all(paths.slice(i, i + 3).map(p => check(browser, p, mode)));
        for (const row of rows) {
          console.log(JSON.stringify(row));
          const fail = reason => {
            console.error(mode, row.path, reason);
            process.exitCode = 1;
          };
          if (row.error || row.url !== row.path || row.status !== 200 || !(row.mainLength > 100) ||
              !row.title || !row.heading || row.heading.includes("TEST-MISMATCH") ||
              row.canonical.length !== 1 || row.canonical[0] !== "https://www.curify-ai.com" + row.path) {
            fail("Missing content or unexpected canonical");
          }
          if (mode === "delayed-failure" && row.path !== editorial) {
            if (!row.blocked || !row.recovered || row.controls) fail("Expected read-only recovery");
          } else if (mode === "normal" && (row.recovered || row.errors.length)) {
            fail("Unexpected fallback or runtime error");
          }
        }
      }
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
