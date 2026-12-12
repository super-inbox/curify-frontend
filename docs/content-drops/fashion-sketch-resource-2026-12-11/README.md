# Fashion sketch resource: one evidenced content gap

## Decision

Reuse the December 7 GSC baseline (Web final November 7–December 4, America/Los_Angeles) and December 8 fashion SERP review. Focused same-window query×page/device/country data confirmed that `fashion sketch template` (470 impressions), `fashion design template` (308), `fashion drawing template` (270) and `dress template` (267) all reached the existing gown generator, with zero clicks. Their combined 1,315 query impressions are not unique visitors or a page total. These queries mix blank sketch resources and generated concepts; no new KD or traffic forecast was invented.

The generator already explains its actual output. Repeating that copy would not supply blank sketch assets. Public competitor pages reconfirmed December 11 offer real downloads: [FashionDesign411](https://www.fashiondesign411.com/sketches/free-downloads/), [Made Good Designs](https://madegooddesigns.com/tools/fashion-croquis-template/). We did not copy their drawings or runtime-test their tools.

## Implementation

- New English resource `/resources/fashion-sketch-templates`: three original schematic drawing layouts, six one-page A4/US Letter PDFs, three editable SVGs, reuse licence and printing guidance.
- Blank outlines, front/back planning and six-look comparison are clearly distinguished from measured patterns, anatomical croquis systems and CAD/production flats. All layouts use one original figure; not three body types. No professional validation is claimed.
- The existing EN/ZH gown template and fashion topic link to the English resource. Resource links back to the existing generator, with an actual `inspiration_subject` example brief.
- Existing template URL/title/canonical/prompt/prices are unchanged. New EN route is self-canonical and in the sitemap; unlocalized variants are noindex with EN canonical and EN-only alternates, matching the existing resource convention.
- Existing click tracking records resource-link clicks (`fashion-sketch-resource:*`, `menu_link`), not completed downloads, saved files, completed generation or attributable revenue.
- Original vector/PDF artwork is reproducible with `python3 scripts/generate_fashion_sketch_resources.py` (ReportLab). Raster social preview is rendered from the front/back A4 PDF with `pdftoppm`.

## Validation

TypeScript no-emit passed. Local HTTP acceptance verifies all nine artwork files plus licence, one H1/canonical, EN index/FR fallback noindex, English-only sitemap, four contextual inbound links and six one-page PDF files. All six PDFs were rendered and visually checked for clipping and legibility. See `validation.json`.

In-app browser: desktop 1280/document1266 and mobile390/document376, all three previews loaded, no horizontal overflow. Actual resource→gown click prefilled the exact brief; reciprocal entry visible. No paid generation or OS download/save test was run. Existing shared header hydration warning/backend fetch availability are outside this resource change.

Preview: http://localhost:3053/resources/fashion-sketch-templates . Branch: `codex/seo-fashion-sketch-resource-20261211`. This is not production deployment or Google adoption; no GSC submission was made.

## Benefit review after deployment

Verify actual deployment revision/time and production downloads/body/metadata/sitemap/links first. Observe page discovery and Google query ownership, then complete 14 days (28 if sparse) of matching Web/Image, country and device data. Measure qualified clicks, download-link clicks, resource→generator clicks and attributable successful use where available. New page baseline is zero; compare the fashion cluster as well as each page to distinguish incremental traffic from simple redistribution. No promised CTR, revenue or authority-score increase; downloads alone do not establish business benefit. Keep the existing weekly review, do not add daily checks.
