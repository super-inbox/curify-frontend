# Unified media entry — 2026-12-15

The homepage search `+` now opens **Add media**, with **Video / Image** input choices. Video upload, recording and YouTube remain existing upload operations; they do not start a processing job.

## Implemented flow

- A video automatically enters the common task/settings dialog once upload and duration are ready, without an intermediate Continue click. Generic entries leave the task unselected; users can switch to ASL translation or speech translation/dubbing before submitting. SEO tool uploads retain their preset task and arrive at this same settings dialog.
- The task selector stays available in settings. Changing it retains the uploaded video and duration, resets task-specific language/voice choices, and recalculates the existing quote. Replace video explicitly returns to upload.
- ASL defaults to American Sign Language without an extra confirmation (updated following user review). Other/unknown signing cannot be submitted as ASL. Output language is separate from input signing; the page locale does not confirm the signing language. ASL always submits `subtitles_enabled: target`; its bilingual/subtitle-type picker is removed.
- Recordings include microphone audio by default, with an explicit opt-out. A recording known to lack audio cannot be submitted as a speech job; it can still be submitted as ASL using the default input language. This is recording metadata, not automatic speech or sign-language detection for arbitrary files.
- Image upload keeps its preview until **Add to search bar** is pressed. The existing image attachment and design shortcuts handle the subsequent design flow. No new generation endpoint or pricing is introduced.
- Switching material type inside the add-media dialog retains each uploaded draft. Hidden recordings are unmounted and hidden video previews pause. Explicit close/cancel discards the dialog drafts; account changes invalidate pending responses and clear drafts. Pending upload callbacks cannot attach another account's media.

## Validation

- `vitest run --config scripts/vitest.material-video.config.mts`: 49 passing tests, including new coverage for image/video draft retention, explicit image handoff, account isolation, explicit task selection and automatic settings handoff, default ASL selection, explicit unsupported-language gating/target subtitle payload, task switching without another upload, and silent recording guards.
- `tsc --noEmit --incremental false`: passed.
- `vitest run --config vitest.unit.config.ts lib/__tests__/pricing.test.ts`: 10 passing tests; rates and backend contracts are unchanged.
- `npm run i18n:check`: passed (no missing or extra keys).
- Local Next development homepage compiled and was inspected in the in-app browser. The generic Add media dialog, video source controls and image-specific sign-in state displayed correctly. Authenticated upload/submission paths were verified with mocked services in the component tests; no paid production job was submitted during verification.
- Repository ESLint command cannot initialize its existing configuration: `typescript-eslint.config()` rejects the string `extends: next/core-web-vitals`. This predates these changes; the configuration is left unchanged.

This branch is frontend only. It does not add automatic input classification, change backend routing, merge main, or deploy production.

## Follow-up: default ASL

The input dropdown defaults to ASL on entry, task switches and replacement uploads. Users can submit without an extra confirmation. This intentionally accepts some other-sign-language videos left at the default; no automatic sign-language classifier is claimed. Explicit other/unknown input remains unsupported.

## Follow-up: two-column configuration and automatic handoff

Desktop video settings use a wide dialog (58rem maximum width within viewport bounds), with vertically arranged task choices and video preview on the left, and task configuration, quote and submit on the right. Below the medium breakpoint, the same controls stack vertically. Other task dialogs retain their existing compact shell. Generic `+`, sidebar video icon and homepage video button all reuse this path. Upload completion alone does not create a project; the final submission remains explicit. The upload handoff checks ownership and valid duration; a storage error offers a retry rather than opening an invalid job.

## Follow-up: task copy and total-price button

Task names are now Translate ASL, Add subtitles and Translate & dub, with distinct explanations of signing, speech-to-text and optional voiceover. Default ASL explanation is removed; one short experimental-translation notice remains. Video submission buttons show the selected task and total credits, update when voiceover/task changes, and show an ellipsis while duration is unknown. The visible quote summary shows video duration and billed minutes (or no credits required); native collapsed Pricing details contains per-minute rates, rounding and any free allowance. Actual rates, billing math and backend quote validation remain unchanged.

Task cards also pair a hand, caption and language icon with explicit input-to-output descriptions; their names and descriptions remain readable without icons or color.

Layout refinement: equal-width desktop columns, consistent task/config typography and a compact full-width action. Generic entries show an empty configuration state with no quote or action until the user selects a task; SEO presets remain selected. The total-price button uses one text span to preserve spaces in its flex layout.
