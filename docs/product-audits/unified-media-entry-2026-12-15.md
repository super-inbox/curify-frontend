# Unified media entry — 2026-12-15

The homepage search `+` now opens **Add media**, with **Video material / Image material** input choices. Video upload, recording and YouTube remain existing upload operations; they do not start a processing job.

## Implemented flow

- A video enters the common task/settings dialog with no task selected from a generic entry. The user explicitly selects ASL translation, speech subtitles or speech translation/dubbing before submitting. SEO tool uploads retain their preset task and arrive at this same settings dialog.
- The task selector stays available in settings. Changing it retains the uploaded video and duration, resets task-specific language/voice choices, and recalculates the existing quote. Replace video explicitly returns to upload.
- ASL defaults to American Sign Language without an extra confirmation (updated following user review). Other/unknown signing cannot be submitted as ASL. Output language is separate from input signing; the page locale does not confirm the signing language. ASL always submits `subtitles_enabled: target`; its bilingual/subtitle-type picker is removed.
- Recordings include microphone audio by default, with an explicit opt-out. A recording known to lack audio cannot be submitted as a speech job; it can still be submitted as ASL using the default input language. This is recording metadata, not automatic speech or sign-language detection for arbitrary files.
- Image upload keeps its preview until **Add to search bar** is pressed. The existing image attachment and design shortcuts handle the subsequent design flow. No new generation endpoint or pricing is introduced.
- Switching material type inside the add-media dialog retains each uploaded draft. Hidden recordings are unmounted and hidden video previews pause. Explicit close/cancel discards the dialog drafts; account changes invalidate pending responses and clear drafts. Pending upload callbacks cannot attach another account's media.

## Validation

- `vitest run --config scripts/vitest.material-video.config.mts`: 49 passing tests, including new coverage for image/video draft retention, explicit image handoff, account isolation, generic task confirmation, default ASL selection, explicit unsupported-language gating/target subtitle payload, task switching without another upload, and silent recording guards.
- `tsc --noEmit --incremental false`: passed.
- `vitest run --config vitest.unit.config.ts lib/__tests__/pricing.test.ts`: 10 passing tests; rates and backend contracts are unchanged.
- `npm run i18n:check`: passed (no missing or extra keys).
- Local Next development homepage compiled and was inspected in the in-app browser. The generic Add media dialog, video source controls and image-specific sign-in state displayed correctly. Authenticated upload/submission paths were verified with mocked services in the component tests; no paid production job was submitted during verification.
- Repository ESLint command cannot initialize its existing configuration: `typescript-eslint.config()` rejects the string `extends: next/core-web-vitals`. This predates these changes; the configuration is left unchanged.

This branch is frontend only. It does not add automatic input classification, change backend routing, merge main, or deploy production.

## Follow-up: default ASL

The input dropdown defaults to ASL on entry, task switches and replacement uploads. Users can submit without an extra confirmation. This intentionally accepts some other-sign-language videos left at the default; no automatic sign-language classifier is claimed. Explicit other/unknown input remains unsupported.
