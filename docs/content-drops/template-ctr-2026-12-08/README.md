# Template CTR: scoped content, previews and shared mobile toolbar

Existing branch: `codex/template-ctr-content-20261208`. This release extends the earlier nail/character content and preset correction with the reviewed gown copy, a shared header fix and exactly three public-preview variants. Analysis lives in curify-gtm `docs/seo/low-ctr-nail-character-2026-12-08.md` and `docs/seo/fashion-intent-ctr-2026-12-08.md`.

## Shared versus template-specific scope

- Shared Header: the existing mobile/tablet search and language controls now occupy normal document flow. Desktop sidebar/top bar and card/action styling remain unchanged. The More button exposes its expanded state.
- Nail: retain the earlier inspiration/generation copy and theme presets. One cherry-blossom preview uses a subject-centered 3:4 crop and a small corner logo.
- Character: retain the earlier visual-profile output definition and six repaired preset maps. One ENFP preview keeps the entire card and adds a small brand footer outside the artwork; it is not a chatbot character-file export.
- Fashion: EN/ZH copy explains generated gown concept artwork, existing watercolor/pencil/ink examples and review steps. Retain the title/URL and clarify that blank croquis, CAD, sewing patterns and measured production packs are separate outputs. One butterfly preview retains the full gown/design sheet and its existing corner logo.

Public previews come from the existing owned originals in `super-inbox/curify-gallery`, not from the earlier AI-edited mock. Rebuild with `node scripts/build_seo_preview_pilot.cjs /path/to/curify-gallery`. Source paths/hashes, output hashes and recipe modes are retained beside the three WebP assets in `public/seo-previews/20261208/provenance.json`. Their immutable CDN copies are under `https://cdn.curify-ai.com/images/seo-previews/20261208/`; all three were checked for HTTP200, image MIME and matching SHA256.

Only the three example preview URLs and three canonical template previews are changed; manifest provenance points to those same examples. Full-size image URLs, downloadable originals, pricing, generation prompts and example order/count are unchanged in this follow-up. No shared CTA rewrite or new style/export capability. The earlier character prompt fix remains part of the branch history.

## Validation

- TypeScript `tsc --noEmit --incremental false`: pass.
- Existing preview manifest tests: 7 pass, plus local catalog/provenance validation.
- Retrieval fingerprint: pass. Every template ID and exact embedding input text was compared with the pre-preview baseline; only image metadata changed, so existing vectors were retained and the document fingerprint refreshed. No paid embedding request.
- Browser acceptance: 18 combinations (three templates, EN/ZH,320/390/1440px); HTTP200, expected canonical, mobile toolbar above H1, no horizontal overflow, desktop mobile-toolbar hidden. More menu and search overlay open/close successfully. Lazy below-fold images can be pending in the initial snapshot; this is not a failed-image count.
- Three pilot example parameter maps hydrate the generation fields. Language switch preserves the query selection. No generation, payment or credit-spend test was triggered.
- `git diff --check`: pass.

The default Vitest command attempted Storybook, whose configuration is absent in this checkout; the focused preview tests were rerun successfully with the existing `vitest.unit.config.ts`. This is a test-runner selection issue, not a product failure.

Local preview is acceptance evidence, not deployment. Asset availability does not imply the new page HTML is live. After actual deployment, record Google recrawl/thumbnail adoption, then compare14 full days (28 if sparse), separating Web/Image, market/device and qualified generation outcomes. No CTR/ranking increase is claimed.
