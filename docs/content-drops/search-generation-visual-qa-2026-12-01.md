# Search generation visual QA drop — 2026-12-01

Three reviewed examples: mountain-bike perspective concept drawing (v3), Jupiter interior schematic (v2), and Inti cultural profile (v2). Seven images generated with the existing Gemini template pipeline; four rejected images excluded from the catalog and CDN.

Actual output QA prompted reusable template corrections: remove invented technical specs, keep scientific diagrams focused on inferred structure, and avoid invented mythological biographies. The batch generator now honors the entry locale.

Full report, exact params/prompts, asset IDs, QA previews and CDN verification: [visual-generation review](https://github.com/super-inbox/visual-search-adhoc/blob/codex/search-readiness-design-20261201/search-audits/2026-12-01/visual-generation/review.md).

Only approved full images and previews uploaded. Canonical inspiration index and persisted content eval updated. Review branch only; search deployment awaits PR #622 merge. No social publishing.

Validation: 325 tool/search-page regressions, 9 live planner cases, TypeScript and generator syntax checks passed; 6/6 CDN assets returned HTTP 200.
