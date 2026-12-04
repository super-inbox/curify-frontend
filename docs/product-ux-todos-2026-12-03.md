# Product UX follow-ups — 2026-12-03

Status: **Implemented locally on 2026-12-04; not deployed.** Frontend branch: codex/asl-voiceover-search-20261204. Backend branch: codex/asl-voiceover-20261204.

## Search template generation: selected by default

- [x] Default all offered, selectable generation templates to selected when results first load.
- [x] Calculate and show the combined credits for the selected templates immediately.
- [x] Let users deselect templates they do not want; update the credit total immediately.
- [x] Generate and charge only for the selected templates. With none selected, show zero credits and disable generation.
- [x] Verify initial selection, deselection/reselection, new search results, and agreement between displayed quote and charged credits. Do not reset user choices during incidental re-renders.

Scope: selectable generation options in search, not every template in the catalog.

## ASL translation: English default and optional voiceover

- [x] Default the target translation language to **English**, while keeping it editable.
- [x] Add voiceover options: **None / Female / Male**. Proposed default: **None**, so an extra paid option is not silently enabled.
- [x] Wire the selection through the ASL backend pipeline so Female/Male produce a video with the translated speech voiceover; None retains the existing no-voiceover flow.
- [x] Voiceover costs additional credits. Implemented surcharge: 2 credits per started video minute, total 10 with narration / 8 without.
- [x] Update the quote before submission when the voiceover choice changes, clearly showing the surcharge and total. Backend pricing/charging must use the same choice and rule.
- [x] Test English defaults, all three voiceover choices, actual short-English TTS output, pricing formula, server quote mismatch, and synthesis failure propagation.
- [ ] Production acceptance: target-language voice quality, insufficient-credit recovery, queue retry/settlement and download without duplicate charging.

OpenAI and Microsoft stock female/male voices have each passed a live short-English-sentence test. Provider/model/voice are backend configuration parameters. Multi-language audio quality and the deployed end-to-end queue/charging flow remain to be validated.

Validation: search 70 tests, camera/ASL UI 15 tests, TypeScript; backend 31 targeted tests with real synthetic audio/video mux plus mocked orchestration dependencies. API and worker must deploy before frontend; submit-time server quote verification blocks stale-price submissions. No production deployment or user credit charge in this task.

Reference: user-provided screenshot of the ASL translation dialog (2026-12-03), showing an unset target language and no voiceover selector.
