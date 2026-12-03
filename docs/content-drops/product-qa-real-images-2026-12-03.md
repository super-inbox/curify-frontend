# Product QA real-image draft - 2026-12-03

Local review branch `codex/seo-qa-real-images-20261203`, based on frontend main `a2df63f0`. User explicitly clarified on December 3 that product-image examples from the TEMU batch may be displayed. This draft selects four non-personal images: a rejected/revised garden-edging scene and supplied/revised mop dimension artwork. It does not expose correspondence, account identifiers or customer names. No new generation was performed.

The original project is lead-012. Selected raw images were visually inspected. Hashes and web-preview metadata are in the adjacent JSON; source files were not edited. Preview-only resizing/compression strips source metadata. The saved protected-mask validation hash matches the selected final mop PNG. The zero-difference claim refers to the retained PNG validation and resized source inside the mask, not compressed web previews or whole-image accuracy.

Important visible limitation: green matte fringes remain at parts of the mop base. The caption states this explicitly. The garden-edging pair shows redundant upright pegs removed; the revised image is not claimed as a complete product certification or final customer acceptance.

Implementation: EN/ZH existing batch-QA case gains two real comparison figures with issue/change/recheck captions. Hero and catalog use the revised scene instead of the diagram. The matrix remains as a secondary batch-structure explanation. The existing English checklist resource gains the first comparison and a link to the full case. Existing CTAs, inquiry source IDs, related articles and locale indexing policy remain in place.

No assets have been uploaded to a third-party CDN or deployed in this task. The four compact WebP files are versioned review assets for the branch. Production acceptance and GSC timing begin only after an actual deployment.

Validation: TypeScript passed; generated blog slug/message maps current; git diff --check passed. Six local browser cases passed (EN/ZH case and EN resource at 1366px/390px): expected figures/images loaded, self-canonical, preserved hero/footer CTAs, no page exceptions or horizontal overflow. Browser interruption required one test-run retry; lazy images were scrolled into view. No production build/deployment or live inquiry submitted. Business thumbnail now uses the same authorized scene; it was not separately browser-tested.
