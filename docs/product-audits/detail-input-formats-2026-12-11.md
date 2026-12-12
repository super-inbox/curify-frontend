# Detail input and output-format audit — 2026-12-11

## Input gap

The bundled catalog has 147 templates with `image_input: optional`. This is a metadata count, not 147 end-to-end generation validations.

- Template landing pages already dispatch optional inputs to an upload-capable workbench.
- Example detail pages and the template-example carousel passed only `requires_image_upload`; the source-mode workbench consequently hid optional uploads. Now both pass optional-image capability, and the shared source workbench offers upload without disabling text-only generation.
- IP sprite/emoji sheet, design specification sheet and custom IP profile poster are optional-image templates. They support text, uploaded reference, or both through the existing `reference_image_url` request field.
- IP character expression sheet is a different, required-image template: its prompt explicitly preserves the EXACT uploaded character. It has not been silently relaxed. Supporting a text-only version requires changing the template/prompt contract and verifying output quality.
- The account-155 floating preview already offered optional uploads.

## Output formats

Restored the selector. Keep standard/custom generation plus two existing format choices visible. Where available, Watercolor and Coloring page lead; template-specific workflows retain their first two relevant choices (for example merch/sticker), rather than injecting irrelevant formats; other options remain under More formats, including the active selection when collapsed. This is a provisional compact default, not a proven popularity ranking.

Evidence: curify-gtm/docs/growth-monetization/growth-weekly-evidence-2026-11-27.json, analytics.replication_analysis: workflow-watercolor:template-travel has 2 generate events; workflow-lineart:template-vocabulary has 1. This historical sample has no complete exposure denominator or completion attribution, and cannot justify deleting zero-observed options. It also does not establish current usage.

Add `output-format-select:<format>:<content>` click events to template and Gallery selectors. Existing workflow/gallery generation tracking remains unchanged. Future review should join selection to project creation and completion, split by desktop/mobile, and retain exposure denominators before treating absent use as lack of demand.

## Validation

TypeScript and browser checks; no paid generation. Optional-IP example: upload visible, Generate enabled without image, extra formats selectable. Gallery selector restored. Further generation-quality validation with an actual uploaded character remains outstanding.
