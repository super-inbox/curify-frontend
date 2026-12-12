# Stripe loading isolation — 2026-12-12

Status: implemented and locally verified on `codex/stripe-load-isolation-20261212`; production deployment and post-release Google rendering/indexing remain pending.

## Problem and behavior

The supplied GSC console transcript ends with `Uncaught (in promise) Error: Failed to load Stripe.js` at 00:11, after an earlier warning. The laboratory example's captured DOM is a Next.js application-error shell without a rendered title, H1 or canonical. The successful prompt capture and ordinary production browser visit show this is not a universally reproducible failure. This evidence does not establish that Stripe caused every duplicate canonical or Google's choice of `/about`.

Public layouts import the shared recharge modal, whose payment service statically imported Stripe's default entry point. That entry point injects the remote payment script during module evaluation. Pricing also created an uncaught payment-loading promise at module scope.

The service now dynamically imports `@stripe/stripe-js/pure` only when a checkout action calls it. Successful/pending loads are shared; rejected or null loads are cleared so another action can retry. Recharge keeps its existing handler-level error message and catch. Pricing uses the same service inside its existing try/catch and shows the existing translated payment-start failure message in an inline alert. There is no blanket global error suppression, bot-specific output, URL/canonical change or payment API change.

## Validation

- 17 focused tests pass: six service loading/error/retry cases, one pricing component regression covering initial render, failed payment, intact heading, inline error and subsequent mocked successful checkout; ten existing pricing tests.
- `tsc --noEmit --incremental false` passes.
- In-app browser, local Next dev server on port 3057, signed out: French laboratory example, prompt `/462`, and `/pricing` render correctly with no Stripe script elements injected. Both content pages retain their expected production self canonical and H1; no Stripe console errors were captured on the content checks.
- Failure handling is verified with a rejected SDK mock in the component test, not an actual payment or live browser network-block experiment. No live checkout or charge was performed. This is not a production build or GSC re-test.

## Post-deployment check

Confirm this commit is deployed, then run GSC live tests for the failed laboratory example and prompt control. Check the final HTML still contains title, H1 and self canonical, with no payment SDK load errors. Review the next indexed crawl's user/Google canonical and indexing state; an old `/about` result is not proof the new release failed. Do not force-index intentional parameter duplicates or declare all 2,406 rows repaired from these local checks.
