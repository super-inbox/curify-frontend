# Video-first material entry — 2026-12-04

Status: implemented locally on `codex/p0-input-recovery-20261204`; not deployed.

## Scope

The shared search bar now includes a + button on pages using SearchBar, including home, search and tool landing pages. It opens the shared file-upload UI, a camera recorder, or YouTube URL input. Camera capture reuses CameraVideoInput with a 120-second cap and an optional microphone track; YouTube reuses the existing metadata and import endpoints. Signed-in users upload once and explicitly choose ASL signing translation, speech subtitles, or speech translation/dubbing. The same uploaded video is passed into the existing tool settings, credit quote and submit action. Opening the entry or selecting a task does not create a paid generation.

Users choose directly from three supported video tasks. Free-text input and keyword recommendations were removed following review. Worksheet is excluded. The entry reuses the settings modal panel styles and header; language, voice and pricing stay in the existing settings. Image + text is deferred.

## Recovery and boundaries

- Reuses `/videos/upload` and existing project APIs; no backend change.
- Pending upload results are ignored after cancellation or account changes. Failed uploads can retry.
- The selected local file remains in memory when opening sign-in; reopen + after signing in. A full page reload during sign-in does not preserve a local file.
- Handoff draft is account-scoped, tab-local and expires after one hour. Refreshing the settings restores it; explicit dismissal or accepted submission clears it.
- Same-tool navigation supports a fresh import. Uploading does not duplicate the server upload on the destination.
- Signed URLs, filenames and YouTube URLs are not sent to analytics.

## Measurement

Stable `material-video:*` events cover open, file-selected, upload-start/success/error, select, handoff, settings, accepted, success, error and download (the last three attributed through the existing project lifecycle tracker). Terminal events deduplicate per account/project/stage in the tab.

Primary readout: unique users with a successful material-origin project / unique users with successful material upload, segmented by task and entry route. Also inspect upload-to-settings and settings-to-accepted drop-off. File-selected is an earlier denominator for upload friction. Download means download intent, not browser save completion.

Client completion events require users to observe a result in the same tab/session. They are not a complete backend success ledger or a cross-device experiment attribution system. Use project records to reconcile production outcomes before claiming a conversion lift. No traffic allocation or lift claim is introduced here.

## Verification

29 focused tests pass, including camera confirmation with optional audio, YouTube import and stale probe cancellation. Tests cover upload-once handoff, explicit task selection, cancellation, retry, account/expiry validation, same-route delivery, refresh restoration, settings quote/no premature generation, and terminal tracking deduplication. Existing camera/input and card tests run alongside these. TypeScript checked with `tsc --noEmit`.

Production media generation and billing have not been rerun for this frontend entry change. Deployment remains pending; perform a signed-in browser smoke test on the deployed frontend before reading experimental outcomes.


## December 5 user acceptance fixes

- Signed-in local file selection starts upload automatically. Hide source tabs/dropzone once selected; manual action is only needed to retry a failure. Anonymous selections resume upload on reopening after sign-in.
- Reuse the actual task Modal, portaled outside the search form. Hidden URL fields and default submit buttons can no longer interfere with search Enter submission. Add an explicit search submit button.
- Mount CreateNewModal once per public/static site shell and application layout, removing tool/workspace duplicates. Material handoff opens existing settings in place; confirmation creates the project and navigates directly to Magic, without tool-page navigation.
- 32 focused tests pass: automatic upload, cancellation/retry, YouTube/camera reuse, home-origin settings-to-Magic, typed Enter and visible-placeholder Enter after opening/closing the upload entry. TypeScript passes. Project, upload and auth calls in these tests are mocked; production generation/payment has not been rerun.
