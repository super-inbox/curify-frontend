# Discovery landing pilot — 2026-12-10

Status: local implementation and acceptance; remote review branch `codex/seo-upper-funnel-20261210`. A push is not production deployment or Google recrawl.

## Scope and rationale

Treat matched informational queries as a discovery channel. Visitors can browse and read before deciding to generate. Keep existing URLs, metadata titles/canonicals, prices, preview assets, generator and shared button styles.

- Nail gallery: all six retained examples present in initial HTML at every breakpoint; compact browsing intro above images; palette/theme selection advice after images, before generator. Existing share buttons remain. Three adjacent beauty/hair templates replace unrelated recommendations. This does not claim these adjacent templates are nail designs.
- ENFP EN/ZH pilot: original canonical and title retained. Add the meaning of the four preferences, reflection examples, ENFP/ENTP and E/I distinctions, interpretation limits and a primary source. Cards resolve exact catalog artwork to real example IDs; six clickable cards use existing click tracking. Missing artwork falls back to its real parent template. ENFP mobile has a compact three-column gallery and a direct reading anchor. Other personality pages retain their previous gallery/content.
- Shared personality fixes: caption and generic share use canonical public URLs, preserving locale/type; printed poster points to that same guide. Existing universe-generation links remove the accidental `template-` slug prefix. Home link no longer promises a quiz. Remove unsourced population rarity percentages from the poster. Poster download validates HTTP and image MIME before requesting a file; native share cancellation stops, rather than triggering a download. Caption is visible/selectable with clipboard failure feedback.

Scope boundaries: no new community, voting, AI-chat-card exports, original artwork regeneration, public social posts, or changes to login/pricing. Existing TemplateStrip save behavior is retained; its local state/analytics event is not proof of a durable saved collection. No claim that a download request equals a saved file, share equals published post, or copy equals referral visit.

## Sources and prior evidence

Business analysis is in GTM `docs/seo/upper-funnel-query-gap-2026-12-10.md`, with prior SERP observations (Cutout nail gallery, 16Personalities reading/navigation, character-card intent differences). This implementation does not repeat a full GSC pull.

MBTI preference definitions checked against https://www.myersbriggs.org/my-mbti-personality-type/the-mbti-preferences/ on 2026-12-10. Fictional typings are explicitly creative interpretations, not an official assessment or fan voting result.

## Expected benefit and decision rule

Highest-confidence benefit: personality shares stop sending visitors to the old `curify.ai` destination, which previously ended at a different site's root and lost type context. Six ENFP cards now have useful onward paths.

Testable benefit: more visitors open relevant examples, compare characters/themes, copy a useful link, return and optionally generate. More page views alone are not success. Improving Google CTR/rank is less certain than improving the landing experience; this two-page pilot is not an authority-building campaign or a large immediate traffic engine.

Historical query baselines, not new measurements: ENFP 960 impressions/0 clicks (Nov 7–Dec 4); nail art design 321/0 (Nov 8–Dec 5). These are different 28-day windows and query aggregates, not confirmed exact query×page ownership. Do not combine them into an observed conversion funnel. As sensitivity only, each +1 percentage point CTR at unchanged impressions would mean about 10 and 3 extra clicks respectively per comparable window; this is arithmetic, not a lift forecast.

After verified deployment and Google recrawl, observe 14–28 complete days. Compare matched query×page clicks/CTR by search type, device, country and position; assess distinct example-opening sessions and subsequent generation separately. Use existing `nano_inspiration_example_grid` clicks for nail and `mbti_quiz` content IDs `ENFP:example:<name>` for ENFP; exclude tests. Caption copy (`<type>:poster-caption`), confirmed native-share resolution, and download requests are distinct actions. Backend ingestion and returning referrals have not been end-to-end verified here. Reading depth/return rate require available analytics; they are not newly instrumented by this patch. If relevant browsing improves, expand gradually. If only impressions or repeated clicks increase, revise rather than expand.

## Acceptance

See `validation.json` for HTTP/canonical assertions. The nail catalog declares English only, so its Chinese fallback retains the existing English canonical; ENFP keeps its locale-specific canonical. This pilot does not change that indexing policy. Targeted link tests cover all six catalog mappings, locale and missing-artwork fallback. TypeScript and whitespace checks pass. Browser checks cover English nail desktop/390px, English ENFP 390px, Chinese ENFP desktop, exact Jesse Pinkman example navigation and existing nail share menu. Both phone pilots fit the viewport without horizontal overflow.

Poster endpoint returned HTTP 200, `image/png`, 1080×1080. Server-generated asset validation succeeded; browser poster preview was still loading when sampled, so no full client-load performance claim. Native OS sharing/download completion and public publishing were not exercised. Browser clipboard did not visibly confirm the new caption copy; selectable caption and explicit fallback remain, rather than reporting a false success. Existing nail Copy link displayed its checkmark, but returned clipboard content was not available to verify.
