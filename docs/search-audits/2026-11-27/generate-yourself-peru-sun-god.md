# Generate Yourself audit: 秘鲁 太阳神

Date: November 27, 2026 (Asia/Shanghai). Scope: user-requested case investigation and future review workflow; not a full weekly analytics run. Code baseline: main `6ac983ce`; inspected planner/retriever/matcher files are unchanged from the prior workspace baseline. No production code fix or paid generation is claimed.

## Live observation

`/search?q=秘鲁 太阳神` rendered one example: `template-world-landmark-vintage-info-poster-machu-picchu`. Rewrites were `Peru sun god`, `Inca sun deity`, `Peruvian mythology`. Machu Picchu is adjacent regional context, not an exact answer about a deity.

Actual public planner calls in both en and zh UI returned `source: fallback`, one `template-education` direction, `params.topic = 秘鲁 太阳神`, confidence 0.6 and 5 credits. Observed latencies were 5.44s and 2.83s; these two requests do not establish p95 or cold-cache latency. Browser captured the same fallback. Its thumbnail is an existing conservation-of-energy example, not an Inti rendering. The title is an English SEO title even for the zh API call. Screenshot and responses are adjacent evidence files.

Important: fallback means no direction survived this pipeline, not proof that the catalog has no usable template. Public response does not expose candidate lists, intent decomposition, rejected params or infrastructure failures; the failing stage remains unproven.

## Actual current flow

1. Existing image retrieval and the separate template rail render independently. Generate Yourself mounts both for zero-result queries and after examples when results exist.
2. Client POSTs original query and locale to `/api/search-generation-plan`; input is limited to 200 characters.
3. Retriever filters `allow_generation=true`, excludes `requires_image_upload` and consumption templates. It constructs generic capability documents (KB if present, otherwise English canonical metadata), excluding sample values and aliases.
4. LLM decomposes subject/goal/style; original plus up to three semantic routes use `text-embedding-3-small`. Each route contributes six nearest templates, merged to at most 18 candidates. The whole eligible catalog is embedded on a cold in-process index. Routes are intended to retain subject, but that requirement is a prompt instruction rather than a full semantic validator.
5. `gpt-4o-mini` reranks only these candidates, emits up to three directions with parameters and confidence ≥0.6; up to three application-level attempts. Planner rejects ineligible or incompletely parameterized directions and deduplicates IDs.
6. If none survives, planner always constructs the generic education fallback (except a narrow ID/passport-photo special case). Its 0.6 score is assigned, not model confidence. Missing API key, retrieval exception, empty/rejected rerank and true absence can converge on the same response; retrieval exceptions are caught and returned as `[]`.
7. UI shows template `og_image`, title, reason and parameters with a Customize link. Main Generate action checks auth/balance, confirms total credits and sequentially generates all planned directions. It does not currently offer checkboxes to generate only selected directions in this module. Actual pricing uses the shared pricing constant. Auth/credit and batch-click events exist; per-stage planner/direction and completion attribution is not visible in this module's tracking calls.

## Intent and catalog assessment

Explicit: Peru + sun deity, Chinese query. Likely entity: Inti of Inka tradition, supported by Smithsonian NMAI's account of Inka sun worship: https://americanindian.si.edu/inkaroad/inkauniverse/inkaroadexpansion/road-religion.html . Learning, portrait, IP or merchandise are possible tasks, not specified by the query. Do not assume an output language purely from UI locale; preserve explicit language instructions.

Current main contains 358 templates, 328 eligible under the current direct-generation predicate, and 227 enriched KB entries; 118 eligible templates lack a KB entry. They remain retrievable via canonical descriptions, so this is an enrichment/consistency gap, not proof of 118 excluded templates. Metadata inspection found only a Machu Picchu existing example for the narrow Peru/Inka/Inti terms checked; no exact Inti example found by that scan, not an exhaustive visual absence proof.

| Existing template | Fit and proposed use | Actual parameters / caveat |
|---|---|---|
| `template-education` | Valid general explanation baseline; improve topic to identify Inti and Inka context rather than pretending only physics is supported | `topic`: "印蒂 Inti：印加文化中的太阳神与太阳崇拜；区分神话叙事与历史背景". Conceptual prefill only, not a tested generated result. |
| `template-character-analysis` | Promising central deity portrait + symbols/relationships dossier if user wants a character overview | `character_name`: "Inti（印蒂），印加传统中的太阳神"; `art_style`: "安第斯文化语境的博物馆式插画，标明为艺术诠释". Prompt's official-setting/personality/special-move fields need adaptation/source constraints; not immediately a factual museum artifact. |
| `template-custom-ip-character-profile-poster-card` | Good reusable direction for an explicitly requested original IP inspired by Inti: central figure, turnaround, expressions, palette, applications | `ip_name_desc`: original Inti-inspired character + chosen style. Must label contemporary artistic interpretation; do not imply authentic ancient depiction. Optional direction, not inferred mandatory intent. |
| `template-original-character-sticker-pack` | For explicit expression-sheet/sticker intent | `concept`: original character inspired by Inti / Inka solar imagery. Nine consistent poses; not a researched deity explanation. |
| `template-museum-gift-themed-merchandise-collection-display` | For explicit cultural-creative product intent | `art_theme_info`: contemporary merchandise inspired by Inti / Inka solar motifs. Useful tote/cup/stationery display; not manufacturing-ready artwork. |
| `template-theme-overview-poster` | Possible contextual symbols overview, not automatically better than one clear education poster | `theme`; fixed four-column item grid can oversplit a single deity. Use only with a coherent scope. |

Avoid indiscriminate reuse: `template-cultural-relic-retro-infographic` hard-codes Chinese civilization/dragon-cloud motifs; `template-character` mandates underwear/personal-item breakdown; historical-person biography templates imply real life events. A shared culture/character/history label does not make these good matches for an Inka deity.

## Prioritized improvements

1. **P1 diagnostic separation:** persist sanitized request-level intent/routes/candidates/rejections/fallback reason and timing. Distinguish no capability from API failure/timeout/configuration/invalid params. Show an honest degraded-service message when appropriate, not a fabricated successful match. Diagnose the observed fallback before tuning thresholds.
2. **P1 capability representation:** enrich generic subject domains, supported jobs, hard-coded cultural/style constraints, reference needs and actual parameter semantics from base prompts. Refresh/version the KB and precomputed embedding index with catalog changes. Keep eval queries and raw sample aliases out of runtime gold mappings. Candidate recall and final selection need separate evaluation.
3. **P1 intent/parameter contract:** resolve likely entity with confidence, preserve cultural qualifiers, expose alternate user jobs when ambiguous. Validate parameter meaning and language, not only nonempty strings. Do not force three directions, lower thresholds to pad, or auto-select cultural merchandising for a bare deity query.
4. **P2 recommendation presentation:** use short localized direction labels such as "了解印蒂" / "神话角色档案" / "原创IP设计" when supported; clearly label unrelated thumbnails as template samples. Replace machine parameter names/SEO titles with readable labels. Let user select/edit a direction before batch spending; retain truthful totals and upload handoff.
5. **P2 latency and measurement:** versioned shared embedding/index caching, bounded whole-request latency and observable stage errors. Measure planner exposure → selected direction → generation success → download/reuse separately from search-card clicks. A healthy fallback fraction or effect on engagement cannot be inferred from this small probe.
6. **Content only after diagnosis:** existing templates cover several plausible creation jobs, so creating a new generic template is not the first step. If this demand is prioritized, pilot one sourced Inti explanatory/portrait example and one clearly contemporary IP direction, with visual/cultural QA. Those are proposed briefs, not new observed demand or completed assets.

## Deliverables and limits

Saved exact-query API/browser evidence and a manual regression specification. Updated the weekly skill to include planner/capability/fallback/parameter/preview/funnel review. No production matcher change, template mutation, generated image, deployment or complete weekly-analysis claim. Next engineering step is observable stage tracing plus candidate audit, followed by scoped capability/UX fixes and production-path regressions.

## Controlled live probes — additional decisive evidence

These are synthetic controls derived from the user query, not observed traffic counts. Recorded responses are in `peru-generation-controls.json`.

| Query | Actual planner result | Interpretation |
|---|---|---|
| `Inti Inca sun god` | education fallback | Entity spelling alone did not recover a specialized direction in this probe. |
| `秘鲁太阳神印蒂 人物档案` | `template-chinese-classic-character-mbti`, confidence 0.85 | Confirmed wrong cultural/task constraint: query did not ask for Chinese art, Chinese literary characters or MBTI. Reason explicitly says "in Chinese style". Input language was treated as a style request. The template mandates pinyin/MBTI/Chinese lattice/ink watercolor and quote/profile fields. |
| `秘鲁太阳神 原创IP设计` | `template-brand-ip-full-design-board` (0.85), `template-ip-character-design-specification-sheet` (0.75), `template-ip-character-sprite-emoji-sheet` (0.70) | Actual successful capability recall for an explicit creative job. First is a strong full-IP candidate; specification and expression/turnaround are narrower optional outputs. First already includes expressions/turnarounds, so three recommendations may overlap rather than add three useful jobs. Total quote is 15 credits. |
| `basketball` | education fallback | A broad unrelated control also fell back; insufficient to diagnose a global outage because other queries returned similarity results in the same run. |

New P1 acceptance condition: Chinese-language input alone must not imply Chinese cultural aesthetics, MBTI classification or a China-specific template. Reject incompatible culture/task constraints even at high self-reported confidence; validate against structured capability constraints derived from the actual prompt. Candidate pool inspection is still needed to locate the precise failure stage; do not attribute it solely to embeddings or reranker without those traces.

For the bare query, retain a useful explanation option and offer optional tasks rather than automatically spending on all three IP outputs. For explicit original-IP intent, `template-brand-ip-full-design-board` is now a live-verified candidate (template recommendation only; output not generated or culturally QA'd).
