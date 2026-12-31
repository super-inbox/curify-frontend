// Read-only browser acceptance; no generation, form submission or tracking writes.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = process.env.EDITORIAL_TEST_BASE || 'http://localhost:3047';
const output = process.env.EDITORIAL_TEST_OUTPUT;
const slugs = ['ai-industrial-design-concept-review', 'social-media-publishing-workflow', 'animated-travel-map'];
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const results = [];
  try {
    for (const mode of ['normal', 'no-js', 'blocked-scripts']) {
      for (const slug of slugs) {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: mode !== 'no-js' });
        await context.route('**/interactions/track', route => route.abort());
        if (mode === 'blocked-scripts') await context.route('**/_next/static/**/*.js*', route => route.abort());
        await context.route('https://fonts.googleapis.com/**', route => route.abort());
        await context.route('https://fonts.gstatic.com/**', route => route.abort());
        const page = await context.newPage();
        page.setDefaultTimeout(15000);
        console.log('Checking', slug, mode);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const response = await page.goto(`${base}/blog/${slug}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
        assert.equal(response.status(), 200);
        await page.locator('article h1').waitFor();
        assert.equal(await page.locator('h1').count(), 1);
        assert.equal(await page.locator('head link[rel="canonical"]').getAttribute('href'), `https://www.curify-ai.com/blog/${slug}`);
        assert.equal(await page.locator('link[rel="canonical"]').count(), 1);
        const text = await page.locator('article').innerText();
        assert.ok(text.length > 5000, `Missing article body: ${slug}`);
        assert.equal(await page.locator('[data-blog-cta="hero"]').count(), 1);
        assert.equal(await page.locator('[data-blog-cta="footer"]').count(), 1);
        assert.equal(await page.locator('section[aria-labelledby="related-articles"] a').count(), 3);
        assert.ok((await page.locator('article img').first().evaluate(image => image.closest('a')?.getAttribute('href'))).startsWith('/'));
        assert.ok(!text.includes('Application error:'));
        assert.deepEqual(errors, []);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `Mobile overflow: ${slug}`);
        if (mode === 'normal') {
          const sharedBlog = slug !== 'ai-industrial-design-concept-review';
          if (sharedBlog) {
            await page.locator('nav[aria-label="Breadcrumb"] a[href="/blog"]').waitFor();
            await page.locator('form input[type="text"]:visible').first().waitFor();
            for (const name of ['E-commerce', 'Education', 'Packaging', 'Stickers']) {
              await page.getByRole('button', { name, exact: true }).waitFor();
            }
            await page.locator('article a[href^="/skill-download/"]').first().waitFor();
          } else {
            const html = await response.text();
            assert.ok(!html.includes('"messages":{') && !html.includes('\\"messages\\":{'), 'A global client message catalogue leaked into the article');
            assert.ok(!html.includes('Join Curify to Globalize'), 'The unrelated sign-in UI leaked into the article');
          }
          await page.setViewportSize({width: 1440, height: 1000});
          if (sharedBlog) {
            await page.locator('header button[aria-label="More"]').waitFor();
            await page.getByRole('button', { name: '中文', exact: true }).waitFor();
            await page.locator('header button[aria-label="Log in"]').waitFor();
          }
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
        }
        results.push({ slug, mode, status: response.status(), textChars: text.length, canonicalInHead: true, twoCTAs: true, relatedArticles: 3, noPageErrors: true, noMobileOverflow: true });
        await context.close();
      }
    }
    const page = await browser.newPage();
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.route('https://fonts.gstatic.com/**', route => route.abort());
    await page.route('**/interactions/track', route => route.abort());
    for (const slug of slugs) {
      await page.goto(`${base}/zh/blog/${slug}`, {waitUntil: 'domcontentloaded'});
      assert.match(await page.locator('meta[name="robots"]').getAttribute('content'), /noindex/);
      assert.equal(await page.locator('head link[rel="canonical"]').getAttribute('href'), `https://www.curify-ai.com/blog/${slug}`);
    }
    for (const slug of ['asl-resources', 'ai-packaging-design-guide']) {
      const response = await page.goto(`${base}/blog/${slug}`, {waitUntil: 'domcontentloaded', timeout: 90000});
      assert.equal(response.status(), 200);
      assert.equal(await page.locator('h1').count(), 1);
    }
    if (output) fs.writeFileSync(output, JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
