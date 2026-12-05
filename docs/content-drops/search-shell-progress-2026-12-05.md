# Search shell and observable progress — December 5, 2026

Search now resolves navigation/tool/topic routing first, then renders the loading shell for human visitors. Initial Examples retrieval and optional enrichment run through the search-results endpoint. Template matching and reference discovery start independently on mount. Bots retain server-rendered results. This removes the retrieval dependency, not module initialization, hydration or provider latency.

Reference NDJSON streams carry actual searching/fetching/reviewing stages and successful source/image/review approval counts. Shared in-flight requests replay the latest progress to late subscribers. Approved references still appear immediately. Progress appears above cards, with template matching independently visible; ten locale dictionaries cover these statuses. No model reasoning or fabricated percentages are exposed.

Validation: 279 search tests and 19 UI tests pass, TypeScript passes. A browser test deliberately holds Examples and verifies both generation-plan and web-reference requests start, loading remains visible, and no false empty-result state appears; releasing Examples completes retrieval. Six real-provider browser cases separately check stream events, selection totals and destinations. Local development cold-start timings are not production performance measurements.

Scope: targeted engineering, no new content drop/assets, no weekly analytics completion claim. Push target: codex/p0-input-recovery-20261204. Merge/deployment not performed by this task.

[Browser evidence and limitations](https://github.com/super-inbox/visual-search-adhoc/blob/e5b8ae8/search-audits/daily_reports/2026-12-05/search-shell-progress/README.md). The first sneaker cold run timed out on templates; repeat recovered the template but approved zero external references. An upstream-config dev restart interrupted the first anatomy stream; repeat returned one template and one reference. External recall remains variable.
