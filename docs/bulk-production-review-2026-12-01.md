# Bulk Production layout and lead review — 2026-12-01

## Evidence

Window: 2026-11-02 through 2026-11-29 inclusive, Asia/Shanghai (UTC November 1 16:00 through November 29 16:00, exclusive end). Scoped read-only production aggregates; no email addresses, message bodies, or raw identifiers exported into this report.

| Attribution | Contact records | Successful submission events |
| --- | ---: | ---: |
| Packaging mockup tool | 2 | 2 |
| Die-cut sticker file tool | 1 | 1 |
| Historical figure biography vintage infographic example | 1 | 1 |
| Total Bulk Production | 4 | 4 |
| All contact sources | 9 | Not queried |

Bulk records used 3 distinct email addresses. None matched configured test-account emails, the known test account IDs, or example.com. This does **not** establish that they are qualified prospects or unique people.

After excluding configured test accounts and the established bot user-agent regex from interaction events, 3 attempts and 3 success events remain: packaging (2 events, 1 session) and the historical-figure example (1 event, 1 session). The sticker interaction is excluded by these filters; its stored contact is still included in the raw contact count. Contact records and filtered interaction events have different exclusion coverage, so do not conflate them.

The component previously tracked submission attempts, successful requests, and the booking-link click. It did not track visibility, form starts, or bulk-form request errors. Consequently, neither page-to-visible reach nor exposure-to-lead conversion can be calculated retrospectively. Four raw contacts out of nine sitewide contacts is a share of contact records, **not a conversion rate**. Qualification, meetings, and resulting revenue have not been established.

## Decision and implementation

Keep the inquiry entry, but give self-service and examples priority. Desktop uses a two-column layout: explanation on the left, the existing form on the right. Reduced padding, smaller heading, and removed three long repetitive selling-point paragraphs. Narrow screens stack naturally. Email, optional note, optional role, and booking link remain.

Move the callout after core content: after template guidance/examples; after related example browsing; after topic workflows/gallery; after tool guidance/FAQ; after tools-hub content; after blog self-service CTAs. Preserve source IDs and `data-nosnippet`.

Added events, using existing supported menu_link content type:
- `bulk-callout:<source>:view`: VIEW, via existing intersection-based view hook, once per mounted component.
- `bulk-callout:<source>:start`: CLICK, once on first form focus.
- `bulk-callout:<source>:error`: CLICK, when submission request fails.
- Existing attempt, success, and booking-click identifiers remain unchanged.

Review the next four complete weeks after deployment, separating tools from templates and deduplicating by session for funnel analysis. Track visible → started → attempted → submitted; qualify actual leads separately. VIEW is not a user-intent action. Do not infer uplift from a few submissions or compare old page views to new component views.

## Validation and release state

Four component tests passed: visibility hook registration/snippet exclusion, focus-start deduplication, submission attribution/success, and failure without false success. TSX syntax validation passed for all eight edited components/pages; diff whitespace checks passed. Run tests with `npx vitest run --config scripts/vitest.bulk.config.mts`.

Local previews for /zh/tools, /zh/topics/stickers, and the Huang template example returned HTTP 200 and rendered the compact component. The user reviewed the layout and accepted it. No production deployment performed as part of this check. Existing unrelated work remains in the checkout and must be excluded from any subsequent commit.
