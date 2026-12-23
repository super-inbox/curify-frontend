# Content demand P0 release record · 2026-12-22

Analysis: [canonical audit](https://github.com/super-inbox/visual-search-adhoc/blob/codex/content-demand-loop-20261222/search-audits/2026-12-22/review.md). Full query evidence remains in the audit repository.

- Learning-card/HSK results retain their real subject, requested learning artifact, declared language pair and HSK level after every merge path. Known lesson misspellings recover; unknown entities stay intact. Non-card/HSK queries keep their existing behavior.
- Three existing vocabulary samples now reproduce en-es/en-ko rather than the incorrect en-zh. Images and other records are unchanged.
- Supported optional-image workbenches let users explicitly select an owned example as a visual reference, clear it or replace it with an upload. The selected image and edited parameters enter the existing Workspace handoff together. No automatic choice/generation; no image-input promise on text-only tutorials.

Validation: 280 tests across 10 focused files; TypeScript noEmit; diff whitespace check. Server retrieval uses real catalog with mocked rewrite provider. Browser/rendered visual benchmark, live login/generation/download and natural-user outcomes remain unverified this run; no paid generation was performed.

Independent codex branch only. No main merge, production deployment, new artwork or Pinterest publication. Preview/CI is a separate stage and must not be reported as production.
