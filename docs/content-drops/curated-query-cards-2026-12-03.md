# Curated Query cards — production integration (2026-12-03)

Review branch: `codex/curated-query-integration-20261203`. Includes both requested branch tips: `codex/search-content-roadmap-20261203` (d8cc1355) and `codex/seo-qa-real-images-20261203` (16ca0f32). Merge was conflict-free. No GitHub merge or production deployment performed.

## Behavior

- `lib/curatedSearchQueries.json`: 145 registry records, 17 active EN/ZH directions, 128 candidates excluded from rendering. Carries the original 130-source pool, 12 lost-slot proposals and explicit task variants, deduplicated by query; inactive records retain provenance and are not silently published.
- Example tags + subjects evidenced by own title/parameter values. Small explicit template capability mapping supplies output-task tags (e.g. relationship map versus dialogue card). Does not union example topics or parent-template topics into the scorer.
- ALL `requiredTags` must match the same example; each shared tag scores 1. Topic recommendations use their initial visible catalog window and score each example independently, never combine Miffy from one with an expression-sheet capability from another.
- Deduplicated by query family, max 3. Cards interleave after every 6 example tiles; a shorter grid gets its first qualifying card at the end. Extra cards appear only when enough example tiles are shown. No unrelated fillers.
- Uses EN/ZH query copy and locale-specific `/search?q=...&source=curated-query&query_id=...`. Other locales show no new cards until their copy is reviewed. The card navigates to search; it does not generate images or spend credits.
- View event fires on 50% visibility; click uses the same stable Query ID/slot/locale. Existing tracking includes source page URL. No new schema required.
- Set server env `CURATED_QUERY_CARDS_ENABLED=false` and rebuild/revalidate to disable the new surfaces. Candidate/active status also supports editorial rollback.
- Existing homepage prefill/WC cards remain on their current configuration; the new registry powers topic/example recommendations. No mass rewrite of catalog assets, URLs or tags.

## Verification

- `npm run eval:curated`: 7 passing contract tests, including real catalog fixtures, subject/task split, topic-only negative, cross-example union negative, lexical boundary, locale/URL encoding, max count/family uniqueness, and concrete matches for every active direction.
- `tsc --noEmit`: passed.
- `git diff --check`: passed.
- Browser, local integrated branch at port 3112:
  - Bluey example EN/ZH: correct localized card, full-card link, correct q + stable ID + locale; top search example is the Bluey relationship card.
  - ZH desktop visual inspection: card aligns with adjacent example cards and sits in the same grid, without new standalone navigation clutter.
  - `/topics/character-ip`: Miffy expression and Bluey relationship query cards appear; URLs verified.
  - Miffy expression example: Miffy card appears, click leads to search with Miffy expression example first.
  - VTOL drone example: zero curated cards; no packaging false recommendation.
- No paid generation triggered. No full production build or mobile viewport sweep; local route compilation and whole-project typecheck passed. Initial dev route compilation may exceed the browser navigation timeout; compiled routes loaded normally.

## Remaining limitations

The search engine still fills subsequent result positions with less relevant examples (Bluey search includes unrelated siblings; Miffy search includes other characters). This integration preserves the search behavior and does not claim to fix global ranking. The first-result checks are not a full 17-query quality certification. Miffy's existing search example “Make your own” link lacks subject params; that existing content/parameter issue is not changed by the new query card (which correctly preserves the full query).

Background local auth/provider requests and development overlays are not treated as successful login or production verification. No new social publication.

Detailed candidate/traffic research stays in [visual-search-adhoc audit](https://github.com/super-inbox/visual-search-adhoc/tree/codex/search-gap-weekly-20261203/search-audits/daily_reports/2026-12-03), not copied into the production repository.
