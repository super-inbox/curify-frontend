// Start the frontend first. Pass its base URL as the first argument.
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const base = process.argv[2] || 'http://localhost:3000';
async function page(path) {
  const response = await fetch(new URL(path, base));
  assert.equal(response.status, 200, path);
  const doc = new JSDOM(await response.text()).window.document;
  assert.notEqual(doc.documentElement.id, '__next_error__', path);
  return doc;
}

for (const [path, prefix] of [['/blog', ''], ['/blog?category=design-branding', ''], ['/zh/blog', '/zh']]) {
  const doc = await page(path);
  const links = [...doc.querySelectorAll('a[href]')].filter(a => a.querySelector('h2'));
  assert.ok(links.length > 1, path);
  for (const link of links) assert.ok(link.getAttribute('href').startsWith(prefix + '/blog/'), link.href);
}

const imagePath = '/seo-previews/20261228/enfp-ja-trip.webp';
for (const path of ['/ja/topics/mbti-enfp', '/es/topics/mbti-enfp', '/ja/topics/mbti-istp']) {
  const doc = await page(path);
  const imgs = doc.querySelectorAll('img[src="' + imagePath + '"]');
  assert.equal(imgs.length, Number(path === '/ja/topics/mbti-enfp'), path);
  if (imgs.length) {
    assert.match(imgs[0].alt, /旅行/);
    assert.equal(imgs[0].closest('figure').querySelector('a').getAttribute('href'), '/ja/nano-template/mbti-stereotype-vs-reality-infographic');
    const image = await fetch(new URL(imagePath, base));
    assert.equal(image.status, 200);
    assert.match(image.headers.get('content-type'), /image\/webp/);
  }
}

for (const prefix of ['', '/zh']) {
  const doc = await page(prefix + '/tools/asl-video-translator');
  const example = doc.querySelector('a[href="#asl-video-example"]');
  assert.equal(Boolean(example), !prefix);
  assert.ok(doc.querySelector('#reproduce button'));
  if (!prefix) {
    assert.match(doc.querySelector('meta[name="description"]').content, /draft English transcript and SRT subtitles/);
    const main = doc.querySelector('h1').closest('main');
    assert.match(main.textContent, /\d+ credits per minute/);
    assert.match(main.querySelector('button').textContent, /Translate an ASL video/);
    assert.ok(doc.querySelector('video#asl-video-example[controls]'));
  }
}
console.log('Blog links, localized ENFP card and ASL entry passed');
