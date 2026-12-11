# Example/viewer indexing policy and scoped return links

## Review branch and dependencies

Branch `codex/seo-index-links-20261211` combines the existing character topic (`144f07c3`) and fashion worksheet (`4af672f6`) candidates so new return links have real destinations. The dependency merge is `cfaad0f9`. Its single adjacent template-header conflict was resolved by retaining both links. Source branches and frontend main were not changed; no deployment or GSC submission occurred.

## New changes

- `lib/example_seo_policy.ts` shares the existing knowledge/demo classifier, upload signal and explicit override across example-detail and template-viewer metadata. Existing `allow_i18n`/EN-ZH eligibility is preserved; this does not certify all translated content or change the sitemap experiment/whitelist.
- Excluded demos and thin locale fallbacks now emit no hreflang group. Eligible knowledge examples keep self-canonical and eligible alternates.
- A demo's final target is its parent template's actual localized canonical (matching existing template metadata); a thin knowledge locale targets the English example. Viewer canonical uses the same target, an absolute URL and no ids/from/media state. Viewers remain noindex, without hreflang. English-only prompt-gallery viewers correctly retain an English canonical even under localized UI.
- Example IDs are encoded once; actual space-bearing upload-demo IDs were checked. Routes, titles, classifier eligibility, prices, prompt inputs, generation and shared card styles are preserved. No robot blocking or mass index opening.
- Existing example→template breadcrumbs and generic topic links remain. New scoped links: EN/ZH gown examples→English printable resource; EN/ZH examples in the20 curated character templates→their exact group fragment. Unrelated templates/locales gain neither link nor empty spacing wrapper. The gown template now reuses the same resource-link component instead of duplicated inline markup.
- Character group scroll margin is96px so a returned group title is not hidden under the sticky header; this changes anchor landing position only.

## Validation

- 15 unit tests passed: real English/translated knowledge examples, excluded demos, actual parent-template canonicals, thin-locale fallback, explicit overrides, required uploads, English-only prompt target and original classifier/collection tests.
- TypeScript no-emit and diff checks passed.
- Rendered HTTP matrix:21 detail/viewer cases across EN/ZH/FR/KO, knowledge/demo/upload/fallback and valid image-state parameters. Noindex pages have zero hreflang; canonical is a single expected absolute URL.
- Links: all12 English gown examples, a Chinese gown sample, three character-group representatives in both EN/ZH, unrelated English nail and French controls; destination pages HTTP200. These are representative shared-component checks, not a full crawl of every character example.
- In-app browser actual clicks: gown example→worksheet resource; character example→correct group; Chinese mobile example→Chinese group. Mobile390/document376, heading top96px; viewport reset. Simplified character cards also visually verified in this combined branch.
- A video-viewer state on an image-only item returns404 under existing behavior; valid image state was used for positive invariance checks. No paid generation, native file save or public sharing was tested. Existing shared development-header hydration/API availability warnings are outside this change.

Evidence: `http-validation.json`, `browser-validation.json`, `link-audit.json`. Re-run `npx vitest run --config vitest.unit.config.ts lib/__tests__/example_seo_policy.test.ts lib/__tests__/example_indexing.test.ts lib/__tests__/character_collections.test.ts`, `npx tsc --noEmit --incremental false`, and `SEO_PREVIEW_URL=http://localhost:3054 python3 scripts/validate_seo_index_links.py` against a running preview.

## Remaining

Code completion is not production acceptance or Google adoption. After a successful production revision, sample head canonical/hreflang/robots and actual destination links, include localized/fallback/viewer cases, then use the existing Monday review. This does not complete new Nail Art/Product Photography collections, global discovery-card UI routing, whole-site index cleanup or query-benefit review. No automatic GSC submission or guaranteed traffic/authority increase.

Preview: http://localhost:3054/topics/character and http://localhost:3054/nano-template/fashion-inspired-gown-design-sheet/example/template-fashion-inspired-gown-design-sheet-butterfly .
