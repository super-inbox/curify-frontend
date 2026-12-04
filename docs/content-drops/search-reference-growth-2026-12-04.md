# Search discovery and web-reference generation

Status: implementation under review; not deployed by this task. Integrate into `codex/p0-input-recovery-20261204`, not main.

## Behavior

- Curated registry expands from 17 to 45 active EN/ZH queries. Fourteen new active capability groups each offer short exploration and longer output-specific wording. Existing candidate IDs are reused where wording matches.
- The lifestyle-guide pair remains inactive because the reported preview badcase has not been resolved.
- Short/long variants share a family; stable example-set hashing distributes both variants without adjacent near-duplicates. Existing per-example subject requirements and the three-card cap remain. Topic and example surfaces reuse the existing integration, without promoting generic topic tags to subject evidence.
- Search independently loads internal generation templates and online references. Desktop has at most five cards. Up to four internal templates take precedence; relevant web references fill remaining positions, without forcing empty slots full.
- References are opt-in and explicitly labeled, with source links. Selection contributes the shared five-credit image price. Preview images show the full composition; no auto-generation occurs when candidates arrive.
- Reference generation fetches signed, verified image bytes, uploads them through the existing authenticated image endpoint, then calls `nano-freeform/generate` with the stored asset and original search request. Authentication, credit checks, polling, workspace results and failures reuse existing services. Template generation remains on its own endpoint.

## Online reference contract

OpenAI Responses web search provides cited source pages. Page-declared OG/Twitter previews are fetched and decoded; small images are rejected, and vision checks actual subject/design relevance. Image-byte duplicates are removed. This is a quality filter, not a claim of exhaustive web coverage or user preference. Sources may include commercial examples when visually relevant.

Page and image fetches allow public HTTPS only; DNS addresses are validated and pinned, redirects revalidated, bytes/time/pixels bounded. Signed image URLs expire after one hour. Images are transcoded to JPEG before the authenticated import. No arbitrary browser-provided external URL is sent directly to the generation backend.

The API has an in-process bounded cache, concurrent provider-call limit, and per-IP request limit. These are per-instance controls, not a distributed quota system. A failed provider or inaccessible reference cannot block internal template use. The browser bounds the reference request to 55 seconds. Selected expired references fail with a refresh message rather than silently becoming text-to-image.

Configuration:
- Existing `OPENAI_API_KEY` enables discovery and signs short-lived image tokens.
- `SEARCH_WEB_REFERENCES_ENABLED=false` disables external discovery without affecting internal generation.
- `SEARCH_WEB_REFERENCE_MODEL` defaults to `gpt-4.1-mini`; image relevance uses `gpt-4o-mini`.
- `SEARCH_REFERENCE_PUBLIC_DNS=true` is optional for local VPN fake-IP DNS only. Resolves public A records through Google DNS and still validates/pins the result. Not required in ordinary production DNS.
- Existing `CURATED_QUERY_CARDS_ENABLED=false` disables curated cards.

## Validation and limits

Offline catalog matching: 4,082 examples; 261 previously eligible, 512 now eligible (+251). These counts do not measure page traffic, exposure, CTR, or certify every destination's search quality. The reproducible script is `scripts/audit_curated_coverage.ts`.

Browser regression script covers templates arriving before references, five-card cap, external opt-in, multi-select totals, EN/ZH failure fallback, grid geometry and mobile overflow. Live checks are separate from fixture-driven UI tests. Unit tests cover signed reference expiry/tampering, public-URL restrictions, metadata extraction, authenticated import/freeform request construction and mixed generation dispatch.

Observed checks: 15 unit tests passed; TypeScript passed. A captured real `sneaker design` response rendered one internal template plus three real external shoe images, all loaded without fallback. The current industrial-template robot preview remains the previously recorded separate badcase. The industrial-drone Example page displayed an industrial-design query card; the Food Topic page displayed a recipe query card. A fresh packaging query returned two references; a fresh sneaker-concept query returned none, and a repeated sneaker-design retrieval also returned none after filtering. The renderer check used the captured successful provider response to make inspection repeatable; it is not a claim of deterministic reference availability.

Paid image generation is not part of this validation. The existing freeform pipeline treats an uploaded image as the subject reference; this release does not introduce a separate style-only reference role. Original source links are preserved on search cards, and stable web-reference IDs are passed as source_prompt_id; a durable source-attribution panel in Workspace is not added here.

Next production acceptance: verify actual deployment config, source preview availability, an authenticated reference generation and resulting image quality, then observe query exposure/selection/success before expanding more families. Do not infer rollout or successful generation merely from merge status.

The deferred third roadmap item is a concise, user-facing explanation of matching/execution progress (not thumbnail placeholders and not raw internal chain-of-thought). No progress-summary feature is implemented in this change.

## Integration verification

Merged `origin/codex/p0-input-recovery-20261204` (871cfedb) into the isolated implementation branch without conflicts. Re-ran 15 search/reference tests, 17 P0 recovery tests and 29 material/video/camera tests (61 total), plus TypeScript. Existing main checkout and the other worktree were not modified. Push targets the existing P0 remote branch; no automatic merge to main or production deployment.

## Follow-up: real-query mixed reference audit

Six public queries were inspected using real provider responses in headless Chrome, plus two intent controls. [Full evidence and open issues](https://github.com/super-inbox/visual-search-adhoc/blob/173644f/search-audits/daily_reports/2026-12-04/mixed-reference-review/README.md) live outside this production repository. This is a targeted audit, not a weekly analytics review.

Template cards now select a subject-matching example belonging to the same template where available, preserve full infographic composition, distinguish intentionally unavailable samples, show the requested subject separately, and remove model-brand suffixes from display names. Canonical example URLs/IDs are unchanged. Automatic education fallback is limited to explicit explanation intent and still requires independent readiness validation; production requests no longer receive an explainer merely because their appropriate candidate was rejected. Provider failures expose a bounded diagnostic reason.

Validation: 65 focused tests passed (38 planner/validation/preview, 12 selection UI, 15 reference/batch/curated), TypeScript and diff checks passed. Real replay confirms mountain-bike/human-body previews and the explanation-versus-design control. Late references preserve user selection and remain opt-in. No paid image generation or production deployment was performed.

Open issues: external images were usable for only 3/6 initial queries and vary across retries; page OG discovery is not full image search. Sneaker design still lacks an owned shoe sample for its generic industrial template. Packaging no longer incorrectly becomes education, but still lacks an approved direct generation candidate. Lifestyle's absent sample remains a content task. Examples ranking leaks unrelated subjects for anatomy and sneaker queries. Do not interpret this change as closing those quality gaps or guaranteeing five cards.
