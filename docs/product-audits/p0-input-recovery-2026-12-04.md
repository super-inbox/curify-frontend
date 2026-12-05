# ASL and video P0 input and recovery audit

2026-12-04, Asia/Shanghai. Scope: inspect existing production entry and deployment evidence; repair confirmed frontend failure paths. No new payment, production generation, account lookup, deployment or configuration change.

## Already present

- Production `/tools/asl-video-translator`: Create opens the ASL upload modal with the up-to-two-minute recording button, file upload and YouTube Check. The initialized settings DOM includes English and None/Female/Male at 8/10 credits per rounded-up source minute. No file was uploaded in this audit; settings after a real upload were not production-tested.
- Backend deployment workflow for `f0470063b` completed successfully: https://github.com/super-inbox/curify-studio/actions/runs/47301731552 . This proves workflow completion, not successful production inference or payment settlement.
- Existing payment code checks the specific Stripe checkout and durable credit ledger before auto-resuming the server-authorized project. Resume locks the owned project, reserves credits and dispatches transactionally. Do not rebuild this feature.
- Existing awaiting-credits page polls status, shows shortfall, opens contextual top-up and offers resume when sufficient. Existing failure UI can offer ASL after a suspected-signing/no-speech path. Silent footage alone is not proof of ASL.

## Confirmed issues and first fixes

| Priority | Evidence | Fix | Verification |
|---|---|---|---|
| P0 | Shared Upload calls onUploadError, but CreateNewModal did not wire it. Preview sets isUploading and hides Upload, so a rejected request can leave the spinner indefinitely. | Clear failed input state and restore upload entry; discard closed-modal late callbacks. | Component tests simulate failed upload, successful second attempt and late completion after close. |
| P0 | Payment return stops checking after the 40-second window and had only Continue, with no retry control. | Add explicit Check payment status again for the same checkout; no automatic repeat payment or premature resume. | Timeout → retry → fulfilled → original project; no recheck button while pending request. Existing exact-checkout/dedup tests pass. |
| P0 | Duration starts at zero while submit was enabled. Local quote could show zero before metadata, and ASL would ask the backend for a zero-duration quote. | Disable submission until valid duration; explain pending metadata. | Unknown-duration input cannot submit; valid camera quote remains tested. |
| P1 | YouTube metadata/import responses could mutate a dismissed modal. | Ignore stale epoch responses and reset abandoned state; add upload tracking parity. | Late metadata after close test; download guard shares the lifecycle check. |
| P1 | Creation task catalog listed ASL last despite requested first position. | Move ASL first in shared home/Business catalog, preserving task IDs and URLs. | Card destination and tracking tests. |

These are reproducible code/component issues, not quantified production failure counts. Production browser observation was read-only and anonymous. A real completed top-up, delayed webhook, paid ASL voice output, download and recovery with the authorized test account remain production acceptance items; do not report them as passed on unit tests alone. No new backend changes are needed for this first batch.

## Material-first search bet

Hypothesis: visitors with media but without knowledge of tool names complete more useful tasks when `+` accepts the material and suggests compatible actions. Measure successful root runs per qualified input session, not plus clicks. Preserve text-only search.

Video pilot: upload once, show preview/duration, offer ASL translation, speech subtitles and translation/dubbing; retain free prompt to preselect or clarify the task, never infer signing from absence of audio. Carry the uploaded asset to the existing settings/quote/create flow. User confirms before generation. Login/navigation must preserve input, duplicate uploads/charges must not occur. URL ingestion is a separate capability, not assumed from file upload.

Image + text: useful second experiment, but not a blanket redirect into current DesignAgentClient. That client has partial execution and limited recovery; the public workflow button remains Coming Soon. Start with one supported task (e.g. product scene or industrial concept), show interpreted constraints and planned output, and route to existing generator/controlled Agent adapter. Unsupported prompts ask for clarification or offer compatible tools. Gate general Agent exposure on persistent owned run, restore, bounded retry and truthful quote.

Use the same material-first component in high-intent tool/search landings as home; home landing counts are not total home UV and currently do not prove sufficient experimental volume. Instrument visible plus exposure, input success/failure, recommended/selected task, valid quote, accepted root run, success, result retrieval and new-material reuse; exclude internal tests and keep raw media/URLs/prompts out of general analytics. Evaluate at +7/+14 days after production verification; low volume yields qualitative journeys rather than claims of statistical lift.

This audit authorizes no automatic opening of a public Agent beta. First deliver the P0 corrections; then implement the bounded material-entry pilot using these acceptance conditions.
