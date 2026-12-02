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
