# Ideal-state analysis: mountain bike / mountain bike 3d drawing

Date: November 30, 2026 (Asia/Shanghai). Catalog baseline: freshly fetched `origin/main` at `6ac983ce`. Scope: expected behavior based on existing catalog, prompt inspection and visual inspection; no live ranking measurement, generation, code change or deployment in this analysis.

## Intent contract

- `mountain bike`: explicit whole-object subject. Task, view, language of output, bicycle subtype, material, budget and use are unspecified. Preserve the complete noun phrase; do not interpret mountain scenery or cycling apparel as the object.
- `mountain bike 3d drawing`: same subject plus visual representation requirement. A perspective drawing, shaded technical sketch or rendered illustration may fit; orthographic three-view, exploded view, drawing tutorial and downloadable CAD/3D model are NOT implied. Do not silently require all of them.
- Typo `moutain bike` and Chinese equivalents should preserve this distinction.

## Existing content and ideal presentation

Primary existing whole-bike example: `template-bilingual-object-structure-labeling-mountain-bike`, `object_name=Mountain Bike`. Actual full image inspected: a visibly three-dimensional, oblique-view mountain bike on white with English/Chinese/pinyin component labels. It is a rendered-style educational illustration, not merely a flat schematic. Metadata alone under-describes its visual representation. Label/leader-line accuracy still needs separate educational QA; relevance does not certify every component annotation.

For the broad query, this is the best directly relevant existing example and should rank first. One strong item is preferable to unrelated filler. Disclose that it is bilingual; do not assume an English query requests Chinese labels.

For the drawing query, retain this as a clearly labeled partial/adjacent reference: "Mountain bike — perspective structure illustration (bilingual labels)". It satisfies subject and some 3D visual appearance, but not necessarily a user's desired line-drawing/technical-sketch format. Current evidence does not establish a dedicated ready-made MTB technical-sketch example. Show an honest explanation and a suitable generation direction prominently, rather than either pretending an exact sketch exists or hiding the useful reference entirely.

Do not manufacture an exact top-5 list from weak matches. Separate subject examples from "templates you can apply to this subject" and from optional neighboring subjects.

| Existing record | mountain bike | mountain bike 3d drawing |
|---|---|---|
| `template-bilingual-object-structure-labeling-mountain-bike` | Primary #1: whole-object exact subject | Useful perspective/structure reference, explicitly partial format match |
| `template-bilingual-object-structure-labeling-bicycle` | Optional general-bike reference, not MTB-exact | Low-priority general structure reference only |
| `template-bilingual-object-structure-labeling-road-bike` | Separate related bicycle type; do not label as MTB | Do not put in primary results; different bike geometry/type |
| `template-lifestyle-info-card-bicycle-maintenance-basics` | Optional maintenance task branch; generic bicycle scope | Omit from drawing results |
| `template-vocabulary-english-french-bike-anatomy` | Optional language-learning branch only, language must be disclosed | Omit: vocabulary cards are not the requested drawing |
| `template-minimalist-product-design-presentation-board-velo-commuter-ebike` | Optional neighboring product-design example; commuter e-bike is not MTB | Can demonstrate template layout, never an exact MTB drawing result; catalog record inspected, full asset not visually reviewed in this analysis |
| `template-fashion-ecommerce-cycling-jersey-aerodynamic` | Exclude from primary whole-bike results despite "mountain biking" in params | Exclude |
| `template-industrial-design-product-presentation-board-urban-commuter-bike-helmet` | Accessories branch only | Exclude from primary drawing results |
| HSK shared-bike language lesson / mountain landscapes / violin technical drawing | Exclude | Exclude |

## Generate Yourself: prioritize by the user's job

### Broad query

1. **Understand the structure** — `template-bilingual-object-structure-labeling`, `{ "object_name": "Mountain Bike" }`. Existing direct example supports the capability. Offer viewing/reusing the example before paying to create the same thing. Current template hard-codes bilingual labels; disclose or add proper language control before promising English-only output.
2. **Draw a mountain-bike concept** — `template-industrial-design-concept-sketch`, with the user choosing this creative direction. Prompt actually supports a primary perspective, side/top/front views and component callouts. Do not assume "futuristic" is the user's desired design style simply because the template imposes it.
3. **Create a product-design presentation** — optional deeper choice using `template-minimalist-product-design-presentation-board` or `template-industrial-design-product-presentation-board`. Do not promote a dense portfolio sheet over a simple whole-bike answer by default.

Useful intent choices can be "structure", "3D sketch", "product presentation". They are options, not inferred user facts. Do not auto-generate all three or pad the plan with generic education when a validated specific capability is available.

### Explicit 3D-drawing query

1. **Perspective technical concept sketch** — `template-industrial-design-concept-sketch` is the closest existing reusable template. It supports a perspective hero drawing, multiple views, component details, technical linework and shading. A VTOL example was visually reviewed only as capability/style evidence; the drone itself is not a relevant search result for the MTB query.
2. **Product render + design board** — `template-minimalist-product-design-presentation-board` as an optional portfolio output. Its nine-panel layout and Nordic aesthetic are broader/more constrained than requested; only offer with an accurate description.
3. **Exploded/mechanical board** — `template-industrial-design-product-presentation-board` only if the user chooses mechanism/exploded presentation. Its six modules, operation sketches, performance specifications and orthographic sections are not implied by "3D drawing".

The educational structure template is a secondary reference/learning option for this query, not the default winning generation direction merely because it already has a MTB example.

## Prompt suitability and artifact scope

These are existing capabilities to adapt, not proven new outputs. The industrial concept prompt mandates a futuristic black-grid blueprint style and technical specification blocks. The two presentation prompts mandate mm dimensions and specifications. Supplying a broad free-text product parameter does not prove those defaults can be overridden reliably. Before deploying a generation plan, expose/adjust style and detail controls, and suppress invented dimensions/performance data unless supplied. Do not promise editable CAD, a mesh, manufacturing accuracy or physically valid engineering from a raster generation template.

Safe initial subject setting is "Mountain bike". Three-quarter view is an editable presentation suggestion; full suspension, carbon fiber, 29-inch wheels, brand/model and frame size are inferred design decisions and must be labeled/selectable rather than presented as user requirements. A technical illustration may use plausible visual details but must not invent authoritative product specs.

## Search and evaluation implications

The prior November 26 regression requiring zero inspiration examples for `moutain bike 3d drawing` protected against irrelevant violin/dress/blender results but was too coarse as a final product specification. Replace that objective with tiered behavior: no false exact examples; retain the existing MTB perspective illustration as an explicitly partial reference; surface a compatible sketch template. Test preservation of both subject and visual-format intent rather than exact keyword occurrence alone.

- Recognize compound entities and object role: a jersey used for mountain biking is apparel, not a mountain bike. Concrete params can still be accessory-centric.
- Add reviewed visual-format metadata (perspective view, rendered-style image, educational labels) to the MTB example; do not blindly add "CAD" or "technical drawing" aliases.
- Score subject and format separately. Missing drawing metadata must not erase a visibly useful reference, but a shared format must never admit an unrelated subject.
- Keep template sample thumbnails distinct from generated MTB outputs; clearly label sample subject and intended transformation.
- Evaluate primary-example precision, partial-reference honesty, eligible template recall, parameter fidelity, input requirements and generated visual correctness separately.

## Real content gaps / smallest next step

Confirmed narrow gap from catalog/parameter/gallery scan: no dedicated MTB technical concept drawing was established; one MTB structure image provides limited variety. Existing reusable templates mean a new template is not the first requirement.

If generation is authorized/prioritized, first make ONE clean MTB three-quarter technical-sketch example using the industrial concept template after adjusting unsupported spec/style defaults. Validate recognizably MTB tires/frame/fork, two wheels, coherent drivetrain, contact/occlusion and perspective; avoid invented dimensions. Only add a second exploded/component or multi-view variant if that distinct need is evidenced. Do not generate a generic mountain/cycling-apparel batch to inflate search count.

Desired acceptance:
- broad query: MTB structure image first; accessories and scenery excluded from primary results;
- drawing query: honest partial reference plus strongly relevant sketch generation route, no unrelated technical drawings and no forced empty page;
- preserve typo/language variants and do not silently convert 3D drawing into orthographic, tutorial or 3D-file intent;
- output examples must undergo visual/annotation QA before aliases/index/eval are updated.
