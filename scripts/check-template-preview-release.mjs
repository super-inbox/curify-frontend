import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const base = process.argv[2] || "http://localhost:3056";
const site = "https://www.curify-ai.com";
const paths = [
  "/nano-template/fashion-nail-art-design",
  "/nano-template/fashion-inspired-gown-design-sheet",
  ...["istp","isfp","entj","enfp"].map(type => "/ja/topics/mbti-" + type),
  "/nano-template/mbti-naruto/example/template-mbti-naruto-Minato-Namikaze",
  "/es/nano-template/mbti-generic/example/template-mbti-generic-Marvel-Thor-Strange-Banner-Loki",
  "/es/topics/mbti-enfp",
  "/topics/mbti-istp",
];

async function check(path, index) {
  const res = await fetch(base + path);
  assert.equal(res.status, 200);
  const doc = new JSDOM(await res.text()).window.document;
  const canonical = doc.querySelector('link[rel="canonical"]')?.href;
  assert.equal(canonical, site + path);
  assert.equal(doc.querySelectorAll("h1").length, 1);
  const desc = doc.querySelector('meta[name="description"]')?.content;
  assert.ok(desc);
  if (index === 0) {
    assert.match(doc.title, /6 Nail Art Designs/);
    assert.match(desc, /cherry blossoms/);
  }
  if (index === 1) {
    assert.match(doc.title, /Dress Design Ideas/);
    assert.match(desc, /PDF or SVG/);
    assert.ok(doc.querySelector('a[href*="/resources/fashion-sketch-templates"]'));
  }
  const img = doc.querySelector('meta[property="og:image"]')?.content;
  const pictures = Array.from(doc.images, el => decodeURIComponent(el.src));
  if (index < 8) {
    const page = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'), el => JSON.parse(el.textContent))
      .find(item => item.primaryImageOfPage);
    assert.equal(page?.url, canonical);
    assert.equal(page.primaryImageOfPage.contentUrl, img);
    if (path.startsWith("/ja/")) {
      assert.ok(img.endsWith(path.slice(-4)+"-ja-trip.webp"));
      assert.ok(pictures.includes(new URL(img).pathname));
    }
    const pic = await fetch(img.replace(site, base));
    assert.ok(pic.ok && pic.headers.get("content-type")?.startsWith("image/"), img);
    await pic.body.cancel();
  } else assert.ok(!pictures.some(src => src.includes("-ja-trip.webp")));
  console.log("PASS", path, doc.title.slice(0,62), img?.split("/").pop());
}
for (let i=0;i<paths.length;i+=2) {
  await Promise.all(paths.slice(i,i+2).map((p,j)=>check(p,i+j).catch(e=>{
    console.error("FAIL",p,e.message);
    process.exitCode=1;
  })));
}
