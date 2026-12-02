/**
 * update-og-images.cjs
 *
 * Purpose:
 * Automatically populate `og_image` for EN locales in nano_template_seo.json
 * using the reviewed canonical template_preview_assets.json manifest.
 *
 * Selection rule:
 *   The reviewed manifest URL, after remote verification.
 *
 * Files expected:
 *   public/data/nano_template_seo.json
 *   public/data/template_preview_assets.json
 *
 * -----------------------------
 * HOW TO RUN
 * -----------------------------
 *
 * From project root:
 *
 *   node scripts/update-og-images.cjs
 *
 * After running:
 *
 *   - nano_template_seo.json will be updated
 *   - only `locales.en.seo.og_image` fields are modified
 *
 * Recommended:
 *   Commit changes after verifying diff.
 *
 */

const fs = require("fs");
const path = require("path");

const seoPath = path.join(
  process.cwd(),
  "public",
  "data",
  "nano_template_seo.json"
);

const manifestPath = path.join(process.cwd(), "public/data/template_preview_assets.json");
if (!fs.existsSync(seoPath)) throw new Error("nano_template_seo.json not found");
const {spawnSync} = require("node:child_process");
const check = spawnSync(process.execPath, [path.join(__dirname, "validate_template_preview_assets.cjs"), "--remote"], {stdio:"inherit"});
if (check.status !== 0) process.exit(check.status ?? 1);
const seoJson = JSON.parse(fs.readFileSync(seoPath, "utf8"));
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const templatePreviewMap = new Map(Object.entries(manifest.templates).map(([id, entry]) => [id, entry.url]));

let updated = 0;

/**
 * Update EN locale og_image
 */
for (const tpl of seoJson.templates || []) {
  const templateId = tpl.id;

  if (!tpl.locales) continue;
  if (!tpl.locales.en) continue;

  const preview = templatePreviewMap.get(templateId);

  if (!preview) continue;

  if (!tpl.locales.en.seo) {
    tpl.locales.en.seo = {};
  }

  tpl.locales.en.seo.og_image = preview;

  updated++;
}

/**
 * Save updated file
 */
fs.writeFileSync(
  seoPath,
  JSON.stringify(seoJson, null, 2)
);

console.log(`✅ Updated og_image for ${updated} templates`);
console.log("Done.");