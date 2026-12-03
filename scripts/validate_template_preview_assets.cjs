/** Canonical preview manifest → catalog. No random selection, silent fallback or upload. */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const PLACEHOLDER = '/template-preview-unavailable.svg';
function previewUrl(value) {
  if (!value || typeof value !== 'string') throw Error('Missing preview URL');
  const url = new URL(value, /^\/(images|video|audio)\//.test(value) ? 'https://cdn.curify-ai.com' : 'https://www.curify-ai.com');
  if (url.protocol !== 'https:') throw Error('Preview must use HTTPS');
  return url.href;
}
function validateManifest(templates, inspirations, manifest, { allowCatalogDrift = false } = {}) {
  const errors = []; const examples = new Map(inspirations.map(e => [e.id, e]));
  const active = templates.filter(t => t.allow_generation === true);
  for (const t of active) {
    const entry = manifest.templates?.[t.id];
    if (!entry) { errors.push(`${t.id}: missing canonical preview entry`); continue; }
    if (!allowCatalogDrift && t.og_image !== entry.url) errors.push(`${t.id}: catalog drift; run preview:sync after reviewing manifest`);
    if (!['ready','unavailable'].includes(entry.state)) errors.push(`${t.id}: invalid state`);
    if (entry.state === 'unavailable') {
      if (entry.url !== PLACEHOLDER || entry.source?.kind !== 'unavailable' || !entry.source.reason) errors.push(`${t.id}: unavailability must be explicit`);
      continue;
    }
    try { previewUrl(entry.url); } catch { errors.push(`${t.id}: invalid URL`); }
    if (entry.url === PLACEHOLDER) errors.push(`${t.id}: placeholder cannot be ready`);
    const owners = inspirations.filter(e => e.asset?.preview_image_url === entry.url).map(e => e.template_id);
    if (owners.length && !owners.includes(t.id)) errors.push(`${t.id}: preview belongs to a different template`);
    const source = entry.source;
    if (source?.kind === 'example') {
      const e = examples.get(source.example_id);
      if (!e || e.template_id !== t.id || e.asset?.preview_image_url !== entry.url) errors.push(`${t.id}: example owner or URL mismatch`);
    } else if (['origin_asset','catalog_asset'].includes(source?.kind)) {
      if (source.path !== entry.url) errors.push(`${t.id}: asset provenance mismatch`);
    } else errors.push(`${t.id}: missing provenance`);
  }
  for (const id of Object.keys(manifest.templates ?? {})) {
    if (!active.some(t => t.id === id)) errors.push(`${id}: orphaned manifest entry`);
  }
  return errors;
}
async function verifyRemote(url, fetcher = fetch) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetcher(url, {signal: AbortSignal.timeout(15000)});
      const type = (r.headers.get('content-type') || '').split(';')[0];
      await r.body?.cancel();
      if (r.status >= 500 || r.status === 429) { if (attempt < 2) continue; }
      return {url, status:r.status, content_type:type, ok:r.ok && type.startsWith('image/')};
    } catch (e) { if (attempt === 2) return {url,ok:false,error:e.name}; }
  }
}
async function main() {
  const args = new Set(process.argv.slice(2));
  const templates = JSON.parse(fs.readFileSync(path.join(ROOT,'public/data/nano_templates.json')));
  const examples = JSON.parse(fs.readFileSync(path.join(ROOT,'public/data/nano_inspiration.json')));
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT,'public/data/template_preview_assets.json')));
  const errors = validateManifest(templates,examples,manifest,{allowCatalogDrift:args.has('--write')});
  if (!fs.existsSync(path.join(ROOT,'public',PLACEHOLDER))) errors.push('Missing local unavailable preview');
  if (errors.length) throw Error(errors.join('\n'));
  if (args.has('--remote') || args.has('--write')) {
    const urls = [...new Set(Object.values(manifest.templates).filter(e=>e.state==='ready').map(e=>previewUrl(e.url)))];
    let cursor=0;const results=[];
    await Promise.all(Array.from({length:8},async()=>{while(cursor<urls.length){const url=urls[cursor++];results.push(await verifyRemote(url));}}));
    const reportIndex=process.argv.indexOf('--report');
    if(reportIndex>=0) fs.writeFileSync(process.argv[reportIndex+1],JSON.stringify({checked_at:new Date().toISOString(),results},null,2)+'\n');
    const failed=results.filter(r=>!r.ok);
    if(failed.length) throw Error(`Preview verification failed:\n${failed.map(r=>JSON.stringify(r)).join('\n')}`);
    console.log(`Verified ${results.length} remote preview assets (HTTP + image MIME)`);
  }
  if(args.has('--write')) {
    for(const t of templates) if(manifest.templates[t.id]) t.og_image=manifest.templates[t.id].url;
    fs.writeFileSync(path.join(ROOT,'public/data/nano_templates.json'),JSON.stringify(templates,null,2)+'\n');
    console.log('Synchronized reviewed preview manifest to catalog; rebuild template embeddings before deployment.');
  }
  console.log('Preview manifest and catalog agree');
}
module.exports = {previewUrl,validateManifest,verifyRemote};
if(require.main===module) main().catch(e=>{console.error(e.message);process.exit(1);});
