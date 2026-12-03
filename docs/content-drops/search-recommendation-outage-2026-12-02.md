# Search template recommendation outage — 2026-12-02

Status: code remediation ready for review; service recovery and deployed verification pending.

## Evidence

Production `/api/search-generation-plan` returned `status=unavailable`, `stage=retrieval`, `reason=retrieval_failed` for 哑铃, mountain bike 3d drawing, 木星结构图 and cat on December 2 (Asia/Shanghai). These are service failures, not evidence of four content gaps. Production deployment configuration/logs were not accessed.

An actual retrieval request with the existing local frontend API configuration returned HTTP 429, code `credit_balance_exhausted`, type `insufficient_quota`. The catalog embedding fingerprint matches. Local quota exhaustion is confirmed; matching the production project/key still requires operator verification. No keys, provider response headers or private payloads are retained here.

## Remediation

- Preserve provider exceptions through strict retrieval/rerank to classify quota, auth, rate-limit and timeout failures as bounded planner diagnostics.
- Stop swallowing permanent quota/auth failures during intent analysis. Disable SDK automatic retries on retrieval/rerank calls and stop reranker recovery passes for permanent failures.
- Keep semantic quality validation mandatory; do not turn infrastructure errors into unrelated template recommendations.
- Show recommendation-service unavailability instead of a zero-credit generation action; allow an explicit retry. Ignore stale request errors after query changes.
- Unavailable plans remain uncached, allowing recovery after credentials/credits are restored.

## Verification / remaining work

45 focused tests pass, covering provider classification, real retrieval control flow with a mocked provider, all three planner failure stages, recovery, client cache, validation and generation batching. Production multi-query failures above were observed with real HTTP calls; successful post-fix live recommendations are not yet verified.

Operator action: restore credits on the production API project or configure a funded key. Then deploy this branch and repeat the four queries, inspect actual recommended templates/parameters, and verify no reference-required or off-subject template slips through validation. Do not close the dumbbell audit case until deployed success is observed.

Canonical audit: https://github.com/super-inbox/visual-search-adhoc/blob/main/search-audits/badcases/2026-12-02-dumbbell.md

## Follow-up: recovery and selection UX

The user confirmed replenishing credits restored recommendations. Independent post-refill production ranking verification remains separate from that report.

Generate Yourself now sits before Examples and renders only after at least one candidate is loaded. The planner/reranker allow up to four validated candidates (no padding). Cards share the example grid breakpoints and 3:4 preview ratio. Selection starts empty; the selected count drives credit estimates, balance checks, confirmation and the actual generation batch. Unselected cards remain visible, batch updates use template IDs, and selection is disabled while generating. Loading, empty and unavailable plans render no section, superseding the earlier outage retry UI visibility.

## Browser QA — December 2, 2026

Tested the PR branch locally in headless Chrome at 1440×1100 and 390×844 using real recommendation responses. Vercel preview requires sign-in; this is not deployed verification. Held each real response: no section appeared until release, then all three appeared above Examples.

| Query | Candidates | Selection credits | Disabled when empty |
| --- | ---: | --- | --- |
| 哑铃 | 2 | 0 → 5 → 10 → 5 → 0 | Yes |
| 山地车 3D 绘图 | 1 | 0 → 5 → 0 | Yes |
| 木星结构图 | 1 | 0 → 5 → 0 | Yes |

Fixed oversized footers by matching example caption styling, clamping titles, compacting controls and preventing mobile credit-label wrapping. Both card types measure 207.66px wide with identical 205.66×274.20px previews. Total heights remain content-dependent (~368px generation versus ~388px observed Examples), not forced identical heights.

No paid generation. Browser signed out; authenticated batch submission covered by unit tests only. Fifty focused tests passed after footer restructuring. Initial cold development compilation exceeded the client deadline; these results are warmed reruns.

Outstanding content findings:
- 哑铃 returns vocabulary-learning templates: intent-quality regression, separate from this UI change.
- Mountain-bike recommendation selects Industrial Design Concept Sketch, but its catalog preview `/images/nano_insp_preview/template-industrial-design-concept-sketch-humanoid-robot-prev.jpg` returns HTTP 404 on the CDN.
- Jupiter selects Space Planet Fact Infographic Generator; the Saturn preview is labeled as a generic template sample, not the generated result.

Screenshots and measurements retained locally: `/private/tmp/search-selection-browser-evidence/`. They include development UI and are not production evidence.

## Content QA remediation — December 2, 2026

Fixed missing `requires_explicit_language_learning` metadata on 25 reviewed vocabulary/word/phonics/grammar templates. The pre-existing validator gate was not active for these records; even a false language-learning intent decision could therefore approve them. The reranker now explicitly respects this contract. This is template-capability metadata, not a query-specific dumbbell mapping. Explicit vocabulary requests remain eligible.

Changed Industrial Design Concept Sketch's broken humanoid-robot preview to its existing VTOL-drone example preview; CDN GET verified HTTP 200. It remains labeled a template sample. Rebuilt all 327 precomputed template vectors and verified the catalog fingerprint; planner cache keys include the changed catalog.

Real local API verification: 哑铃 → validated general subject infographic (fallback, not a dedicated fitness design); dumbbell → Fitness Equipment Muscle Guide; 哑铃 中英双语词汇卡 → the two intended vocabulary templates; 山地车 3D 绘图 → Industrial Design Concept Sketch with the corrected preview; 木星结构图 → Planet Fact Infographic with Jupiter bound into parameters. The Chinese bare-object recall is still weaker than English, but vocabulary-task leakage is blocked. No generated images were purchased.

Added six persisted positive/negative eval cases and template-contract regression tests. 53 tests pass; vector fingerprint and diff checks pass. Local browser verified the dumbbell section no longer displays vocabulary cards. Production verification remains pending deployment.

## Root-cause correction (supersedes earlier closure wording)

Full audit: https://github.com/super-inbox/visual-search-adhoc/blob/main/search-audits/2026-12-02/root-cause-review/review.md

The Chinese dumbbell/kettlebell failure begins in retrieval, not just validation: appropriate fitness templates never reach the candidate pool. Intent routes lack entity/category grounding, duplicate kinds are overwritten, and some style routes lose the subject. A temporary semantic-grounding experiment helps equipment queries but still fails teapot/Peruvian Sun God controls; no experimental prompt was applied to production. Vocabulary gating is defense-in-depth, not the completed recall fix.

The intended original robot preview exists in GCS and CDN at `template-industrial-design-concept-sketch-futuristic-combat-humanoid-robot-prev.jpg`. Its shorter catalog path is wrong; origin and CDN both return 404 for that path. Restored the intended robot reference, superseding the arbitrary drone replacement. Visually inspected the original image. An origin object created July 18 is evidence of its current existence, not proof it existed when the incorrect reference was introduced on April 9 (568830e1).

Main-baseline audit: 347 generation-enabled previews, 321 HTTP 200 and 26 confirmed 404, using actual CDN/origin routing, encoded URLs and GET. Twenty-five broken-reference templates have other preview objects under the same origin prefix, which does not establish the correct replacement. Other references remain unresolved. Full general recall repair, asset-reference validation pipeline and production verification are outstanding; this PR must not be described as closing those systemic issues.

## Systemic implementation — ready for deployment review

The outstanding retrieval and preview-reference work above is now implemented. Structured entity grounding provides canonical identity, category and ordinary function; independent same-kind routes are preserved and subjectless routes are anchored. Confidence/ambiguity gates expansion; reranking and original-query validation remain mandatory. Fourteen bilingual and explicit-task cases passed twice in separate live evaluation processes without generic fallback.

The canonical preview manifest covers 350 active templates: 342 verified remote previews and eight explicit unavailable states. It checks example ownership as well as URL availability. The original 26 broken references and three additional cross-template references are classified in the audit; missing subject-specific originals are not silently replaced. Example IDs, slugs and asset URLs, and nano_template_seo.json, are unchanged. Prebuild and CI now enforce the contract; runtime image failures use a neutral placeholder.

Local browser checks confirmed 哑铃 offers fitness equipment and industrial design, 山地车 3D 绘图 offers industrial design with a loaded preview, and 木星结构图 offers the planet infographic. Selecting one card totals five credits. No paid generation was run. Production deployment and production verification remain pending.

Implementation evidence: https://github.com/super-inbox/visual-search-adhoc/blob/main/search-audits/2026-12-02/root-cause-review/implementation.md
