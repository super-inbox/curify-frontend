# Public content payload and cache fix — 2026-12-14

Status: locally verified; merge destination `codex/frontend-integration-20261214` (requested starting point f6bcbb5e). Not deployed. Production acceptance and fee comparison remain open in [the follow-up todo](todos/public-content-cost-followup-2026-12-14.md). No Vercel settings, indexing policy or image quality changes.

## Delivered

- `pickClientMessages` keeps only `topics.<id>.displayName` on the client. Server catalogs are not mutated, so metadata, topic prose and rendering retain the full original translations. Existing blog keep sets and unrelated namespaces remain intact. Current client readers are SearchBar, TopicNavRow and SearchResultsClient.
- Prompt detail and tag route modules return an empty static-parameter list, enabling on-demand route generation without bulk prebuilding. Existing `revalidate = 14400` is unchanged. Backend fetch TTLs/tags remain unchanged (detail 30 days, lists 24 hours); this does not make backend updates arrive sooner.
- HTTP errors now preserve their status with an ApiError whose message stays backward compatible. Detail treats only actual upstream 404 as a missing record; transient HTTP/network errors escape generation. Tag refresh failures no longer become a successful empty listing. No publication time is fabricated from the render clock.

## Measured payload

The complete non-blog **client-message JSON**, using the same source catalogs and helper before/after:

| Locale | Topic JSON before → after | Complete client JSON before → after | Complete client JSON gzip before → after |
|---|---:|---:|---:|
| EN | 193,697 → 8,389 B | 463,488 → 278,180 B | 130,959 → 87,084 B |
| FR | 227,815 → 8,854 B | 554,936 → 335,975 B | 154,646 → 104,313 B |
| ZH | 174,134 → 8,309 B | 498,330 → 332,505 B | 171,118 → 124,997 B |
| HI | 439,841 → 11,509 B | 959,284 → 530,952 B | 172,848 → 112,042 B |

All ten locales are in [the evidence JSON](evidence/public-content-cache-20261214.json). These are serialization measurements, not reductions in entire HTML/RSC bytes or actual billed cost. Server topic essays and visible labels are unchanged.

## Verification

- 21 focused tests: all ten locales keep every available client topic name and leave server catalogs intact; explicit blog payload remains; status preservation for 404/429/503; real 404 vs timeout/503 behavior; tag failure vs alias/unknown tag; metadata/canonical and removal of fabricated dates.
- TypeScript: `tsc --noEmit --incremental false` passes.
- Targeted production-mode Next 15.3.6 harness imports the actual route modules and shared StaticLocaleLayout. It avoids building thousands of unrelated pages. Harness build skips duplicate type/lint checks; the repository type check is run separately. Both routes are SSG/on-demand, not dynamic. No full repository production build or Vercel deployment is claimed.
- Runtime: six good EN/FR detail/tag paths, including additional cold valid IDs/tags, return 200 then HIT with `s-maxage=14400`; title, H1, canonical and index/noindex are retained. True missing detail returns 404; transient failure returns 500 with no-store, never a cacheable false 404/empty listing. HTML and RSC both reuse the cached result. A synthetic cookie leaves public HTML identical; this is not a full authenticated payment/user-account test.
- Local forced tag purge/outage/recovery was also exercised. A **hard tag invalidation can remove the old cached page**: during that test requests correctly returned non-cacheable 500 and recovered to 200/HIT after the upstream recovered. Do not promise last-good content after deliberate hard purge. Ordinary time-based ISR failure retention is framework behavior; no 4-hour wall-clock expiry was waited in this test. Unit tests verify render errors propagate instead of silently writing fallbacks.

## Cost context and boundaries

Authenticated Vercel on Dec 14: production previous 24h examples wrote about 3.55 GB, templates 703 MB, topics 229 MB; prompt detail/tag had about 38.9K of 120K function invocations. These snapshots identify affected families, not their precise full-cycle dollar shares. A client dictionary reduction is not the same percentage bill reduction. Prompt caching may increase ISR reads/writes while reducing origin/function work; compare net cost and normalized traffic. Production vs preview, deployment warming and crawler spikes must be separated.

The earlier Stripe fix 66395960 is an independent change already present in the requested integration branch; do not regress its deferred payment loading. This patch does not alter account state, generation or payment APIs, carousel query context, robots/canonical rules, build configuration or Vercel machine type.
