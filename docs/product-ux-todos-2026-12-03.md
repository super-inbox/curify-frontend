# Product UX follow-ups — 2026-12-03

Status: **Backlog — recorded for later implementation**, per user request. No product or backend changes in this task.

## Search template generation: selected by default

- [ ] Default all offered, selectable generation templates to selected when results first load.
- [ ] Calculate and show the combined credits for the selected templates immediately.
- [ ] Let users deselect templates they do not want; update the credit total immediately.
- [ ] Generate and charge only for the selected templates. With none selected, show zero credits and disable generation.
- [ ] Verify initial selection, deselection/reselection, new search results, and agreement between displayed quote and charged credits. Do not reset user choices during incidental re-renders.

Scope: selectable generation options in search, not every template in the catalog.

## ASL translation: English default and optional voiceover

- [ ] Default the target translation language to **English**, while keeping it editable.
- [ ] Add voiceover options: **None / Female / Male**. Proposed default: **None**, so an extra paid option is not silently enabled.
- [ ] Wire the selection through the ASL backend pipeline so Female/Male produce a video with the translated speech voiceover; None retains the existing no-voiceover flow.
- [ ] Voiceover costs additional credits. Determine the surcharge before implementation; no amount was specified in this request.
- [ ] Update the quote before submission when the voiceover choice changes, clearly showing the surcharge and total. Backend pricing/charging must use the same choice and rule.
- [ ] Verify English defaults, all three voiceover choices, language compatibility, actual output audio, quote/charge consistency, insufficient credits, and failure/retry behavior without duplicate charging.

Backend voiceover availability and supported voices/languages must be checked during implementation; this note records the requested behavior, not a claim that the pipeline already supports it.

Reference: user-provided screenshot of the ASL translation dialog (2026-12-03), showing an unset target language and no voiceover selector.
