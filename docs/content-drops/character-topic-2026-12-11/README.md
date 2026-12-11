# Character topic collection — December 11, 2026

## Scope

EN `/topics/character` and ZH `/zh/topics/character` retain their URLs and shared card styles. Updated title, description, visible introduction and Open Graph title explain the actual visual output. Three curated groups organize 20 existing templates: character profile cards (4), MBTI character cards (11), character design (5). Each group presents one artwork card per template (4/11/5), directly linked to its template on mobile and desktop. The duplicate example-plus-template-list presentation has been removed. The remaining character visual templates and gallery prompts remain available below the collections. The remaining template list uses a compact, pale-gray bordered container and smaller heading to read as secondary navigation. MBTI and character-IP topics have contextual links.

All 20 curated template detail pages have a contextual return link to the relevant character group in EN/ZH. Other templates and other locales retain their previous collection behavior. Existing canonical policy, index directives, sitemap, generation controls, pricing and source artwork are unchanged. This is visual artwork; chatbot import compatibility is not implied.

## Validation

- TypeScript no-emit check; nine targeted unit cases for collection integrity and existing example indexing.
- HTTP acceptance: EN/ZH topic metadata, one H1, indexability, self-canonical, three group sections; three representative reciprocal template links per language; unrelated nail and French topic guards. See `validation.json`.
- In-app browser: desktop EN/ZH grouping, actual profile-template navigation and return to `/topics/character#profile-cards`; Chinese 390px mobile viewport without horizontal overflow. Temporary viewport restored. Preview: http://localhost:3052/topics/character and http://localhost:3052/zh/topics/character.
- Local development console still reports the pre-existing shared SearchBar random-placeholder hydration warning and backend fetch failures. This task does not change those shared components. No paid generation or authenticated save test was performed.

## Release and observation

This branch is for review, not a verified production release. No GSC submission or deployment was performed. After deployment, verify the production body and metadata, then Google recrawl/title adoption. Observe complete 14–28 day windows for qualified query clicks/CTR and template use. A hub does not guarantee Google will replace template URLs for broad queries, and current branded screenshots do not establish generic-query rank.

## Related low-CTR clusters

Evidence reuses the December 7 full-site GSC pull, Web final November 7–December 4 (America/Los_Angeles), documented in curify-gtm `docs/seo/high-impression-low-ctr-2026-12-08.md`; no fresh GSC pull in this task.

- Fashion: `fashion sketch template` 470 impressions / 0 clicks / position 1.06 and `fashion design template` 308 / 0 / 1.57. Sampled results used an Images group. Blank drawing/download resources differ from our generated gown concept sheet. Existing gown copy/preview work is already merged; first verify demand and output feasibility before adding resources or a new hub.
- MBTI types: `enfp` 960 / 0 / 5.46 and `estj` 407 / 0 / 8.95. Specific meaning/traits answers belong on type pages. ENFP was already improved; verify exact query/page ownership and competitors before extending to other types.
- Person/character MBTI: `itachi mbti` 371 / 0 / 4.07; `jensen huang mbti` 2910 / 0 / 4.02. Reading and interpretation demand requires substantive individual analysis, with uncertainty clearly stated. Jensen remains a future opportunity, not a new P0.
- `artist biography` 325 / 0 / 9.10: candidate only; verify biography-reading versus biography-making intent and current result owner before investing.

These are query rows, not additive page totals. Position is not necessarily ordinary blue-link rank. The four clusters do not establish the same collection-architecture issue as character.

## Follow-up simplification

Removed the three duplicate template strips. Each of the 20 curated templates now has exactly one artwork tile with a template label and direct template destination on both desktop and mobile. Existing example-grid behavior elsewhere remains the default; direct template navigation is opt-in for these collections. The remaining visual templates use a quieter supplementary panel. Follow-up HTTP checks verify 4/11/5 rendered images and template links, no duplicate selection headings, and the secondary panel in both languages. Browser refresh encountered a CDP timeout in this follow-up, so its updated visual appearance was not re-confirmed in the browser.
