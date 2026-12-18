# Four low-CTR intent corrections — 2026-12-18

Branch: `codex/seo-intent-four-clusters-20261218`, based on frontend main `3a96bc32`. User requested ENFP RU/FR/ES, Minato with Itachi, existing fashion style picker and moodboard language/ranking work. Existing URLs, canonical/index policies, template layouts and paid generation entry points are preserved. This is a review branch, not a production release; do not start benefit clocks from commit/push.

## Evidence and changes

| Scope | Confirmed gap | Delivery |
|---|---|---|
| ENFP actual Web owners | RU606 / FR383 / ES333 impressions on the same refreshed window; existing prose was hidden gallery marketing, while competing results lead with meaning and traits | Visible localized H1/definition/strengths and difficulties, ENFP vs INFP/ENFJ, fictional-card interpretation, existing Kiki/card-collection links and per-language MBTI references. Only these three locales on mbti-enfp gain reading content; no new type URLs, FAQ markup or English-only redirect |
| Minato / Itachi | Existing card pages answer creation rather than reading; Minato card uses INFJ, Itachi card INTJ, while published fan readings differ | Two existing EN example pages now lead with story-grounded analysis and sourced alternative readings, plus reciprocal comparison links. Original card labels remain explicit; no claim that official story evidence establishes MBTI type. Metadata now describes the actual analysis |
| Outfit styles | Existing free picker is functional, but title/snippet advertised a generic lookbook; logs are too sparse to prove use | Title/description and instructions distinguish free style/palette/outfit selection from photo generation at displayed credit pricing. Actual random pick → Use this style → Outfit Styles field checked twice. Reused component, parameters and tracking keys; no second picker |
| Moodboard | The DE owner is self-canonical but had mostly English authored copy and English field/prompt labels; broad keyword rank~32 is not a top-blue-link CTR opportunity | DE title/body/use steps/example prompts, Raumtyp/placeholder and generation prompt translated. EN copy explains actual photo→concept-board output. Both pages retain independent self canonicals; no forced DE→EN redirect. Clear output boundary: a concept image, not an editable shopping/3D canvas |

Minato is one reading trial with Itachi comparison, not a new blog series. RU/FR/ES are the highest Web owners; the Japanese Image cluster remains separate and was not batch-edited.

## Usage check

Read-only production-database aggregate for UTC 11/19 through 12/18 exclusive; known test accounts and their sessions excluded, obvious bots filtered. Three page events across three recorded sessions, one other interaction; no fashion-style:pick/use rows. Tracking stores paths, so browser origin and anonymous development/self-visits cannot be completely distinguished. These counts are event coverage, not verified independent people, complete visits, Google conversions or proof of zero actual use. Current local browser tests occurred after the query cutoff and are not in this window. No user identifiers exported. Existing pick/use keys are retained for follow-up.

## Validation

- Eight focused tests passed: localized reading is visible server HTML; linked examples exist; unrelated locale/example scope stays empty; card labels and reciprocal links; EN/DE canonical/index contract; required room image and unchanged space_type placeholder; free-versus-credit outfit wording.
- TypeScript `--noEmit --incremental false` exit0; `git diff --check` passed.
- Eight changed target routes return200 with correct H1/canonical, no error shell, and existing robots behavior. Local dev /en-prefixed cold Naruto requests timed out while compiling through the existing self-proxy; both canonical unprefixed routes were rechecked200 and real browser cross-link navigation passed. No new middleware patch inferred from a dev compile timeout.
- Browser checked RU ENFP, character comparison navigation, German form/prompt and repeated outfit handoff. Existing shared sign-in surface may appear; no login, upload, paid generation or checkout performed.
- Full site static build not run: this checkout intentionally shares dependencies and omits large media. SSR/runtime tests do not replace actual Production acceptance. German prompt wording/placeholder validated; generated visual quality remains unmeasured.

Evidence: `docs/evidence/seo-intent-four-clusters-20261218/`. Temporary source scripts/logs under `/private/tmp/*seo-four*` and `/private/tmp/*20261218*`; the managed checkout is retained for review. Large source media were not copied. Local preview port3068.

## Search/source review

Search-tool competitor samples, not verified Google country-specific ordinal rankings:

- [Russian ENFP information result](https://atmio.org/ru/tipy/16-tipov/enfp/), [French traits/communication profile](https://www.detp.ca/fr/ressources/mbti/profil-mbti-enfp), [Spanish ENFP description](https://www.idrlabs.com/es/descripcion-enfp.php): meaning and interpretation precede creation. New locale copy is original, supported by the linked per-language sample reports.
- [Official Minato recap](https://naruto-official.com/en/news/01_1517): chapter498 observation/rescue and503–504 protection. [Official Itachi retrospective](https://naruto-official.com/en/news/01_1814): conflicting protective choices, secrecy and chapter590 regret. These sources support story observations, not personality diagnoses.
- [ENFJ fan reading of Minato](https://relaza.com/en/sociopassport/29151) and [INFJ interpretation of Itachi](https://www.comingsoon.net/anime/news/1733656-naruto-shippuden-what-is-itachi-uchihas-mbti-personality-type) are explicitly labeled interpretive, separate from official narrative evidence.
- [CapCut outfit generator](https://www.capcut.com/tools/outfit-generator) and [Style3D style categories](https://www.style3d.ai/blog/ai-outfit-generator/) demonstrate the distinction between suggesting an aesthetic and rendering an outfit. Curify's existing picker already supplies the first; no competitor feature/pricing claim is copied.
- [Adobe German interior moodboards](https://www.adobe.com/de/products/firefly/features/moodboard/examples/interior-design.html), [Planner5D](https://planner5d.com/ai/moodboard-ai), [MattoBoard](https://mattoboard.com/ai-mood-board-generator/): editable canvases and real-product material boards are different deliverables from Curify's generated concept image. We narrowed the promise instead of claiming unbuilt functionality.

## Follow-up, gated on actual deployment

1. Record actual successful Production SHA/time; recheck target HTTP/H1/canonical/robots, visible localized reading, source/internal links and form seeding. Until then implementation only, no indexing/CTR improvement claim.
2. After Google recrawl, inspect actual selected title/snippet per query owner/country/device, and separately Web/Image. Preserve baseline `raw/seo-refresh-2026-12-18/` in GTM; do not give RU/FR/ES or JA impressions to the English personality page.
3. Observe complete14 days after matching adoption (28 if sparse): qualified nonbrand query clicks and cluster-wide totals, picker use and attributable generation when available. Reading clicks alone are not purchases; voice/ASL and unrelated template changes must not be attributed here.

Expected value is strongest where the answer was absent (ENFP reading and Minato/Itachi). Outfit is primarily honest snippet/entry alignment; moodboard fixes locale consistency and promise accuracy with a slower ranking constraint. No fixed CTR, traffic, revenue or Authority Score uplift promised.


## Reading disclosure refinement

ENFP authored reading currently covers RU/FR/ES, and Minato/Itachi analysis EN only; other locales retain their original content. Reading blocks now use a native details disclosure: title and up to three intro lines visible by default, localized expand/collapse labels, full sections/source links in server HTML. Browser French expand/collapse checked. No client-only fetch or new locale coverage implied.
