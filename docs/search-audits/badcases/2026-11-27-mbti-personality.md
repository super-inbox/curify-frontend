# SEARCH-20261127-01 — mbti与个性

Status: recorded; reproduction, diagnosis and fix pending.
Reported: 2026-11-27 (Asia/Shanghai), directly by the user.
Exact query: `mbti与个性`.

## Evidence and intent

- The user reported this query as a bad case. No screenshot, result list, URL, UI locale or deployment version was supplied for this case; no live reproduction has been performed in this recording step.
- Explicit subject: MBTI and personality / individuality (个性). Query language is mixed English acronym and Chinese.
- Possible intent: understand the relationship between MBTI and personality, compare personality types, or browse explanatory visual content. These are hypotheses, not confirmed user requirements. A character-specific MBTI poster or personality test is not automatically the requested answer.
- Desired format, audience, output language and generation/download requirements are unspecified. Priority and root cause remain unassigned pending evidence; do not classify this as a content gap solely from the report.

## Next review

1. Replay the exact public query, inspect its first 5–10 actual cards (all if fewer), template rail and destinations, and save per-card relevance ratings, rewrites, timestamps and deployment baseline.
2. Compare synthetic controls `MBTI与个性`, `mbti 与 个性`, `MBTI与性格`, `MBTI personality`, and `MBTI and personality`. Preserve the original wording; these variants are diagnostic controls, not additional observed demand.
3. Check mixed-script segmentation, acronym handling and semantic expansion of 个性/性格. Determine whether “与” expresses a relationship/comparison that retrieval loses. Inspect original-query and rewrite contributions separately.
4. Review existing general MBTI explanations, type-comparison content and templates before proposing new content. Separate wrong ranking/rewrites, inadequate explanatory coverage, weak visual variety and ambiguous intent.
5. Once intent and expected results are evidenced, add positive and negative controls to persistent search eval and page regressions. Verify any repair after deployment.

Include this case in the next weekly search-gap review regardless of query frequency. Do not mark resolved until actual behavior and the intended answer are checked.
