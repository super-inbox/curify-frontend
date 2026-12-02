# Buffett bilingual timeline content drop — 2026-12-02

Six reviewed images (three subjects × English/Chinese), using existing templates. This is a user-requested content drop, not a new weekly analytics review. Source facts were checked against Berkshire announcements/annual report, Gates Notes, Gates Foundation, Giving Pledge and AP; uncertain diet, inheritance percentages and wealth estimates from the supplied article were excluded.

| Subject | Template | ID suffixes |
|---|---|---|
| Buffett: six life milestones | template-serpentine-timeline-infographic | warren-buffett-life-{zh,en}-20261202 |
| Buffett & Munger | template-history-timeline-infographic | buffett-munger-partnership-{zh,en}-20261202 |
| Buffett & Gates | template-serpentine-timeline-infographic | buffett-gates-philanthropy-{zh,en}-20261202 |

Full IDs are `<template_id>-<suffix>`. Canonical records, bilingual titles, scoped aliases and all required template parameters are in `public/data/nano_inspiration.json`; the six-record release manifest is `scripts/configs/buffett_content_drop_2026-12-02.json`. English editions explicitly bind English text and correct dated milestones, not just an English display title on Chinese artwork.

Original template prompts were rendered through built-in image generation; English editions were localized from the reviewed Chinese images. These are interpretive illustrations, not archival photographs. Original PNGs, prompts, generation manifests and follow-up notes are retained in `curify-gallery/smm_daily/2026-10-08-visual-design/buffett-2026-12-02/` (publication JPEGs there; source PNG paths in manifests).

QA checked text, six-node serpentine order (four nodes for Munger), chronology, role versus friendship claims, and source notes. Fixed misleading late-business imagery in the 1965 scene, foundation offices that resembled graves, ages in the 1991 meeting scene, and the English 2006 sign incorrectly labeled Giving Pledge (the initiative begins in 2010). Added a separate branding band so the watermark does not cover the sources. Full JPEGs are 1024×1600; previews are 480×750.

CDN: 12/12 full/preview URLs return 200 image/jpeg and match local uploaded bytes. See [verification](buffett-2026-12-02-cdn.json). Assets use unique dated IDs, avoiding cache collisions.

Search: runtime content index reads the canonical inspiration JSON. Curated-gallery builder rerun: no change, because these are inspiration records, not curated gallery IDs. Template embedding fingerprint still matches. Added six persistent content eval queries and six real page regressions. The tests exposed relationship-tail contamination: a Buffett/Munger query also returned Buffett/Gates records. Added entity conjunction constraints to the existing subject gate so named participants survive relaxed retrieval and rewriting; bare architectural “gates” is not reinterpreted as Bill Gates. Two existing timeline tests now assert a minimum catalog size rather than an obsolete exact count after new additions.

Validation: 331 search/tool tests pass; TypeScript passes; template vector fingerprint and diff checks pass. Legacy count-based content eval: 117 PASS / 46 WARN / 0 FAIL across 163 queries. It does not implement all current subject constraints, so its Chinese relationship count WARNs do not represent actual server results; actual page regressions assert both language editions and exclude the other relationship.

SMM: appended V26 (life) and V27 (two relationships) to existing FB English and RedNote Chinese visual-design sequences. Existing edits and V13–V25 preserved. Local publication queue only, no platform scheduling or public posting. Recheck news context and example URLs before publishing.

Delivery: commit/push to `codex/seo-week1-content-20261201`; not merged to main or verified deployed. After deployment, check both localized example pages and the six saved queries, then observe actual clicks/generation.

Design Agent research/planning belongs in `super-inbox/agentic-adhoc/design-agent-v0/planning/search-design-agent-2026-12-02/`, not this production repository.

Primary sources:
- https://www.berkshirehathaway.com/news/dec0126.pdf
- https://www.berkshirehathaway.com/2023ar/2023ar.pdf
- https://www.berkshirehathaway.com/news/jul1426.pdf
- https://www.sec.gov/Archives/edgar/data/1067983/000119312526004727/d32284d8ka.htm
- https://www.gatesnotes.com/snapshots-of-an-amazing-friendship
- https://www.gatesfoundation.org/about/leadership/warren-buffett
- https://www.givingpledge.org/pledger/warren-buffett/
- https://apnews.com/article/eb3d24dc3a4446eb853d72a21edd84e0
