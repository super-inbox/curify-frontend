// Small reviewed public-preview pilot; leaves full-size artwork/downloads intact.
// Usage: node scripts/build_seo_preview_pilot.cjs /path/to/curify-gallery
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const sharp = require('sharp');
const gallery = process.argv[2];
if (!gallery) throw Error('Pass the existing curify-gallery checkout');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'public/seo-previews/20261208');
const recipes = [
  {id:'template-fashion-nail-art-design-cherry-blossom', source:'daily_inspirations/May_8/template-fashion-nail-art-design-cherry-blossom.jpg', mode:'subject-cover'},
  {id:'template-custom-character-card-enfp-fiery-little-sun-male', source:'daily_inspirations/Apr_3/template-custom-character-card-enfp-fiery-little-sun-male.jpg', mode:'whole-card'},
  {id:'template-fashion-inspired-gown-design-sheet-butterfly', source:'daily_inspirations/May_7/template-fashion-inspired-gown-design-sheet-butterfly.jpg', mode:'whole-sheet'},
];
(async () => {
  fs.mkdirSync(output, {recursive:true});
  const logo = await sharp(path.join(root,'public/logo.svg')).resize({width:64}).png().toBuffer();
  const results = [];
  for (const r of recipes) {
    const src = path.join(gallery,r.source);
    let image = sharp(src).rotate();
    if (r.mode === 'subject-cover') {
      image=image.resize(512,683,{fit:'cover',position:'centre'});
      const badge=await sharp({create:{width:80,height:26,channels:4,background:'#ffffffdd'}}).composite([{input:logo,gravity:'centre'}]).png().toBuffer();
      image=image.composite([{input:badge,left:424,top:649}]);
    } else if (r.mode === 'whole-card') {
      const art=await image.resize(512,659,{fit:'contain',background:'#ffffff'}).toBuffer();
      image=sharp({create:{width:512,height:683,channels:3,background:'#ffffff'}}).composite([{input:art,left:0,top:0},{input:logo,left:440,top:664}]);
    } else image=image.resize(512,683,{fit:'contain',background:'#ffffff'});
    const dest=path.join(output,r.id+'.webp');
    await image.webp({quality:88}).toFile(dest);
    results.push({...r,width:512,height:683,bytes:fs.statSync(dest).size,source_sha256:crypto.createHash('sha256').update(fs.readFileSync(src)).digest('hex'),sha256:crypto.createHash('sha256').update(fs.readFileSync(dest)).digest('hex')});
  }
  fs.writeFileSync(path.join(output,'provenance.json'),JSON.stringify({source_repo:'super-inbox/curify-gallery',public_preview_only:true,recipes:results},null,2)+'\n');
  console.log(results.map(r=>({id:r.id,bytes:r.bytes,mode:r.mode})));
})().catch(e=>{console.error(e.message);process.exit(1)});
