// lib/tools-registry.ts
import type { ToolGroupId, ToolMode, ToolStatus } from "@/lib/tools-hub";
import type { BackendJobType } from "@/types/projects";

export type ToolAction =
  | { type: "modal"; mode: ToolMode }
  | { type: "page" }
  // Inline image2image generate block rendered on the tool page (drop a
  // reference image → generate). templateId must be a requires_image_upload
  // nano template. Bypasses the video-oriented CreateNewModal entirely.
  | { type: "generate"; templateId: string }
  // Inline product-video generate surface (structured input → mp4) on the tool
  // page — backed by the PRODUCT_VIDEO backend job.
  | { type: "product_video" }
  // Anonymous viral "Chinese costume try-on" video surface — upload one photo
  // → cinematic dynasty-costume transformation mp4. No sign-in; the raw file is
  // posted straight to /costume-tryon/generate (bypasses the auth-gated
  // /images/upload flow). Rendered by CostumeTryonGenerate.
  | { type: "costume_tryon" }
  // Anonymous photo-editing surface — upload one portrait/wedding frame →
  // flyaways removed, skin evened, colour neutralised, framing untouched. Posts
  // straight to /photo-retouch/generate; the five-stage pipeline behind it is
  // the one calibrated against 8 studio before/after pairs. Rendered by
  // PhotoRetouchGenerate.
  | { type: "photo_retouch" }
  // Done-for-you sample request — no self-serve surface yet, so the honest CTA
  // is "send us photos, we send samples back". Renders InlineContactCapture with
  // the tool's own `sample.*` copy and `source=sample:tool/<slug>`. Deliberately
  // NOT in INLINE_TOOL_ACTIONS: the card must not say "Create" for a form.
  | { type: "sample_request" }
  // Brand Direction Explorer — one-line brief → three preset creative
  // directions → generate the chosen visual. Bespoke client, rendered inline
  // on the tool page like the costume_tryon / product_video surfaces.
  | { type: "brand_direction" }
  | { type: "image_to_psd" }
  // Personal Design System Generator — a designer describes their own
  // portfolio in free text → OpenAI structures it into a reusable design
  // system (visual style, color, typography, composition, motifs, image
  // language, principles). No portfolio-URL/image ingestion — see
  // lib/personalDesignSystemOpenAI.ts. Bespoke client, same pattern as
  // brand_direction above.
  | { type: "personal_design_system" }
  | { type: "sticker_export" }
  | { type: "acrylic_export" }
  | { type: "packaging_mockup" }
  // Impromptu speech practice — random topic → 30s prep → 90s webcam take →
  // playback/download. Entirely client-side (getUserMedia + MediaRecorder):
  // no upload, no auth, no credits, so an anonymous search visitor can finish
  // the loop. Rendered by ImpromptuSpeechPractice.
  | { type: "impromptu_practice" }
  | { type: "none" };

export type ToolDemo =
  | {
      type: "language_switch";
      defaultLang?: string;
      languages: Record<string, { flag: string; video: string; label: string }>;
    }
  | {
      type: "single_video";
      src: string;
      poster?: string;
    }
  | {
      // For tools whose output is a still image (product photo, character
      // card, infographic, style-transferred frame). Renders a single
      // CdnImage instead of a video player. The example caption from i18n
      // is shown beneath.
      type: "single_image";
      src: string;
      alt?: string;
    }
  | {
      type: "input_output";
      input: string;
      output: string;
    }
  | {
      // Several before/after images, each with its own explanation beneath —
      // for pages whose examples are different jobs (a hotel interior and a
      // twilight exterior) that one shared caption cannot describe honestly.
      // `captionKey` is a key inside the tool's namespace.
      type: "image_pairs";
      items: { src: string; alt: string; captionKey: string }[];
    };

export type ToolDef = {
  id: string;
  slug: string;
  groupId: ToolGroupId;
  status: ToolStatus;

  // backend job type (for job submission)
  job_type: BackendJobType;

  // required namespace for SEO page
  namespace: string;

  action?: ToolAction;

  // NOTE — there was a `cta?: "contact"` override here, meant to swap the
  // create/coming-soon button for a "Contact us" link on done-for-you tools.
  // Removed 2026-09-22: it was declared and never assigned by any tool, and it
  // could not have fired anyway — every tool it was written for (die-cut
  // sticker, acrylic, packaging mockup) has since grown a real self-serve
  // form, and those action branches are matched earlier in the same chain.
  // It survived as a decoy long enough to be read as shipped during an audit.
  // The done-for-you ask is now carried by BulkDesignCallout, which is gated
  // by BULK_CALLOUT_TOOLS in tool-generic-client.tsx and — unlike this — passes
  // ?source= so the lead is attributable.
  // Several namespaces still carry a stale `cta` string in messages/*/home.json
  // ("Contact us for a file or bulk order"); they render nowhere and are left
  // alone rather than churning 10 locale files to delete inert keys.

  i18n: {
    titleKey: string;
    descKey: string;
    showFreeBadge?: boolean;
  };

  seo?: {
    titleKey: string;
    descriptionKey: string;
  };

  // Locales this tool is actually authored in. Omitted means "all of them",
  // which is true for every tool whose namespace was copied into all ten
  // messages/*/home.json files. When set, the sitemap emits only these locales
  // and the others are served noindex with the canonical pointing at the
  // authored one — otherwise a single-locale experiment ships nine pages that
  // render literal key paths ("impromptuSpeech.title") and dilute crawl.
  locales?: string[];

  demo?: ToolDemo;
};

const toolKeys = (k: string) => ({
  titleKey: `tools.${k}.title`,
  descKey: `tools.${k}.desc`,
});

const seoKeys = (k: string) => ({
  titleKey: `tools.${k}.meta.title`,
  descriptionKey: `tools.${k}.meta.description`,
});

// ---- single source of truth ----
export const TOOL_REGISTRY: ToolDef[] = [
  {
    id: "image-to-psd", slug: "image-to-psd", groupId: "design", status: "demo",
    // Like the other design exports, submission is handled by its inline form.
    job_type: "video_transcript", namespace: "imageToPsd", locales: ["en", "zh"],
    action: { type: "image_to_psd" },
    i18n: toolKeys("image_to_psd"), seo: seoKeys("image_to_psd"),
  },
  {
    id: "ai-wedding-photo-generator", slug: "ai-wedding-photo-generator", groupId: "image", status: "demo",
    job_type: "video_transcript", namespace: "aiWeddingPhotoGenerator", locales: ["en"],
    action: { type: "generate", templateId: "template-wedding-portrait-styles" },
    i18n: toolKeys("ai_wedding_photo_generator"), seo: seoKeys("ai_wedding_photo_generator"),
    demo: { type: "input_output", input: "/generation-examples/acceptance-2026-10-25/wedding-input.webp", output: "/generation-examples/acceptance-2026-10-25/wedding-output.jpg" },
  },

  {
    id: "ai-pet-portrait-generator", slug: "ai-pet-portrait-generator", groupId: "image", status: "demo",
    job_type: "video_transcript", namespace: "aiPetPortraitGenerator", locales: ["en"],
    action: { type: "generate", templateId: "template-pet-portrait-styles" },
    i18n: toolKeys("ai_pet_portrait_generator"), seo: seoKeys("ai_pet_portrait_generator"),
    demo: { type: "input_output", input: "/generation-examples/acceptance-2026-10-25/pet-input.webp", output: "/generation-examples/acceptance-2026-10-25/pet-output.jpg" },
  },


  // =======================
  // VIDEO
  // =======================

  {
    id: "video-dubbing",
    slug: "video-dubbing",
    groupId: "video",
    status: "create",
    job_type: "full_translation",
    namespace: "videoDubbing",
    action: { type: "modal", mode: "translation" },
    i18n: toolKeys("video_dubbing"),
    seo: seoKeys("video_dubbing"),
    demo: {
      type: "language_switch",
      defaultLang: "en",
      languages: {
        en: { flag: "🇺🇸", video: "/video/training_en.mp4", label: "EN" },
        zh: { flag: "🇨🇳", video: "/video/training_zh.mp4", label: "ZH" },
        es: { flag: "🇪🇸", video: "/video/training_es.mp4", label: "ES" },
      },
    },
  },

  {
    id: "subtitle-captioner",
    slug: "bilingual-subtitles",
    groupId: "video",
    status: "create",
    job_type: "subtitle_only",
    namespace: "bilingual",
    action: { type: "modal", mode: "subtitles" },
    i18n: { ...toolKeys("subtitle_captioner"), showFreeBadge: true },
    seo: seoKeys("subtitle_captioner"),
    demo: {
      type: "single_video",
      src: "/video/demo_bilingual_subtitles.mp4",
      poster: "/thumbnails/jensen_ai_strategy.jpg",
    },
  },

  {
    id: "video-transcript-generator",
    slug: "video-transcript-generator",
    groupId: "video",
    status: "create",
    job_type: "video_transcript",
    namespace: "videoTranscriptGenerator",
    action: { type: "modal", mode: "translation" },
    i18n: toolKeys("video_transcript_generator"),
    seo: seoKeys("video_transcript_generator"),
  },




  {
    id: "video-summarizer",
    slug: "video-summarizer",
    groupId: "video",
    status: "create",
    job_type: "video_summarizer",
    namespace: "videoSummarizer",
    action: { type: "modal", mode: "translation" },
    i18n: toolKeys("video_summarizer"),
    seo: seoKeys("video_summarizer"),
  },

  {
    // Real image2image generate tool (upgraded from demo 2026-07-07 — lever #1:
    // give image gen a functional, rankable /tools surface like the video tools).
    // The broad HUB for the "AI product photo generator" head term (SEMrush KD 36).
    // status stays "demo" so the card links to the page (the "create" status is
    // hard-wired to the video CreateNewModal); the action below is "generate", so
    // the card CTA reads "Create" and the page renders the inline image2image
    // reproduce block (EcommercePhotoGenerate) via the freeform pipeline.
    // Uses product-poster (a requires_image_upload template) as the initial
    // preset — FOLLOW-UP: turn this into a multi-preset picker (studio / lifestyle
    // / marketplace / outfit) so the hub delivers the parameter *variations* the
    // head term implies, while /tools/ecommerce-photo stays the focused spoke.
    id: "ai-product-photo-generator",
    slug: "ai-product-photo-generator",
    groupId: "image",
    status: "demo",
    job_type: "video_transcript",
    namespace: "aiProductPhotoGenerator",
    action: { type: "generate", templateId: "template-product-poster" },
    i18n: toolKeys("ai_product_photo_generator"),
    seo: seoKeys("ai_product_photo_generator"),
    demo: {
      type: "single_image",
      // Swapped 2026-09-21 to a 9-grid from template-9-grid-ecommerce-product-
      // lifestyle-moodboard. Two reasons. It is on-message — nine lifestyle
      // scenes of ONE product, which is what this page actually promises, where
      // the red-carpet grid showed nine different looks. And it is the lowest
      // clearance risk in the fashion/product library: pure fabric, no hardware,
      // no legible mark, no person. Inspected at 2x on two cells before use;
      // eight of eight images checked this way elsewhere have failed.
      //
      // ⚠️ The outgoing file is named for the MET GALA, a real trademarked
      // event, and deep.how.p2 still lists it as a scene preset. Not touched
      // here, but it is the same class of problem and it is live.
      src: "/images/nano_insp/template-9-grid-ecommerce-product-lifestyle-moodboard-silk-scarf.jpg",
      alt: "AI product photo generator: nine lifestyle scenes of a single silk scarf, generated from one template prompt",
    },
  },

  {
    // Demo-only SEO landing. Narrower JTBD sibling to the broader
    // /tools/ai-product-photo-generator hub — this one targets the
    // upload-your-object → e-commerce-listing-image flow specifically.
    // Backed by two shipped image2image templates:
    //   - template-product-poster (cozy warm-lit hero shots)
    //   - template-fashion-ecommerce (9:16 vertical detail-shot layouts)
    // GSC/SEMrush cluster: "ai ecommerce photo", "product photo generator",
    // "etsy product photo", "amazon product listing image". Ships against
    // the 2026-07-02 Output-Intent reframe (workstream-tooling-and-
    // engineering.md § Output-Intent) — merch-intent tool, Column-3
    // deliverable = the ready-to-list image.
    id: "ecommerce-photo",
    slug: "ecommerce-photo",
    groupId: "image",
    // "demo" keeps the card navigating to /tools/ecommerce-photo (the
    // "create" status is hard-wired to the video CreateNewModal). The page
    // itself now renders a real inline image2image generate block via the
    // "generate" action below — not a coming-soon CTA.
    status: "demo",
    // Unused for the "generate" action (that path bypasses CreateNewModal and
    // submits via useDirectGenerate against the template below). Kept because
    // job_type is a required field; there is no image BackendJobType.
    job_type: "video_transcript",
    namespace: "ecommercePhoto",
    action: { type: "generate", templateId: "template-product-poster" },
    i18n: toolKeys("ecommerce_photo"),
    seo: seoKeys("ecommerce_photo"),
    // Deploys the ecommerce_workflow demo asset (curify-gallery →
    // cdn.curify-ai.com/video/workflow_demos/): one product photo → a full
    // marketing kit (product shots, lifestyle scenes, banners, video ad).
    demo: {
      type: "single_video",
      src: "/video/workflow_demos/product_to_marketing_kit_en.mp4",
    },
  },

  {
    // Inline image2image char-batch tool — the M9 wedge (2026-07-10 Reddit
    // demand run: whitest-space merch direction). Upload ONE character →
    // a 9-pose expression sheet (表情差分) on a clean 3x3 grid. Same
    // inline-generate stack as ecommerce-photo (ReproduceWorkbench →
    // useDirectGenerate → /nano-templates/generate); "demo" status keeps
    // the card navigating to the tool page while the "generate" action
    // renders the inline block. Featured on for-merch-operators +
    // for-designers. Productization spec + P1/P2 roadmap:
    // curify-studio/docs/spec-m9-char-batch-tool.md.
    id: "character-sticker-sheet",
    slug: "character-sticker-sheet",
    groupId: "image",
    status: "demo",
    // Unused by the generate path (bypasses CreateNewModal); required field.
    job_type: "video_transcript",
    namespace: "characterStickerSheet",
    action: { type: "generate", templateId: "template-ip-character-expression-sheet" },
    i18n: toolKeys("character_sticker_sheet"),
    seo: seoKeys("character_sticker_sheet"),
    demo: {
      type: "single_image",
      src: "/images/nano_insp/template-ip-character-sprite-emoji-sheet-graduation-alpaca.jpg",
      alt: "Upload one character drawing, get a 9-pose expression sticker sheet — graduation alpaca rendered across a 3x3 grid",
    },
  },
  {
    id: "die-cut-sticker-file",
    slug: "die-cut-sticker-file",
    // Consolidated home of the sticker factory export (2026-08-17): this slug
    // owns the keyword and the card art, so the duplicate newer tool 301s here.
    groupId: "design",
    status: "demo",
    // Self-serve since 2026-08-17 — POST /design-tools/packaging-mockup (15
    // credits). job_type is a required field but unused for this tool.
    job_type: "video_transcript",
    namespace: "dieCutStickerFile",
    action: { type: "sticker_export" },
    i18n: toolKeys("die_cut_sticker_file"),
    seo: seoKeys("die_cut_sticker_file"),
    demo: {
      type: "single_image",
      src: "/images/tools/die-cut-sticker-file.jpg",
      alt: "One design image turned into a die-cut sticker factory file — 300 DPI transparent artwork PNG, mm-accurate CutContour cutline SVG, print-ready CMYK PDF, preview and spec sheet in one ZIP",
    },
  },
  // ---- Design → manufacturing -------------------------------------------
  // Factory-ready output: files a manufacturer quotes from, not artwork to look
  // at. The backend pipelines exist (POST /design-tools/*) but the self-serve
  // frontend flow does not, so these carry the contact CTA rather than an
  // inline generate block — status must not claim more than is reachable.
    {
    id: "acrylic-factory-export",
    slug: "acrylic-factory-export",
    groupId: "design",
    status: "demo",
    // Self-serve since 2026-08-17 — POST /design-tools/acrylic-export (25 credits).
    job_type: "video_transcript",
    namespace: "acrylicFactoryExport",
    action: { type: "acrylic_export" },
    demo: {
      type: "single_image",
      src: "/images/tools/acrylic-factory-export.jpg",
      alt: "The four plates an acrylic factory needs — front print, mirrored back, the opaque white ink underbase shown on a dark board because it is invisible on white, and the die cutline with a keychain hole",
    },
    i18n: toolKeys("acrylic_factory_export"),
    seo: seoKeys("acrylic_factory_export"),
  },
  {
    id: "packaging-mockup",
    slug: "packaging-mockup",
    groupId: "design",
    status: "demo",
    // No self-serve backend job — offered as a done-for-you / bulk service via
    // the contact CTA. job_type is a required field but unused for this tool.
    job_type: "video_transcript",
    namespace: "packagingMockup",
    action: { type: "packaging_mockup" },
    i18n: toolKeys("packaging_mockup"),
    seo: seoKeys("packaging_mockup"),
    demo: {
      type: "single_image",
      src: "/images/tools/packaging-mockup.jpg",
      alt: "A flat packaging dieline turned into a realistic folded 3D box mockup at a 45-degree angle — the box proportions read from the file's real dimensions, not a generic cube",
    },
  },

  {
    // Merch mockup generator — upload a character/artwork, get a full flat-lay
    // merch mockup set (notebook/tote/keychain/sticker/mug/tumbler/pen/phone
    // case) with the design on every product. Same inline-generate stack as
    // ecommerce-photo / character-sticker-sheet (ReproduceWorkbench →
    // useDirectGenerate). Image2image prompt Gemini-validated 2026-07-11.
    // (No demo image yet — the tool renders the inline generate block + SEO.)
    id: "mockup",
    slug: "mockup",
    groupId: "image",
    status: "demo",
    // Unused by the generate path (bypasses CreateNewModal); required field.
    job_type: "video_transcript",
    namespace: "mockupGenerator",
    action: { type: "generate", templateId: "template-ip-creative-cultural-goods-mockup-set" },
    i18n: toolKeys("mockup"),
    seo: seoKeys("mockup"),
  },

  {
    // Origin (2026-05-30): the blog /blog/asl-video-translator ranked at pos ~13
    // for "asl video translator" / "sign language video translator", but as an
    // editorial page the tool-intent queries converted at 0.75% CTR. GSC pull:
    // 8 distinct tool-intent ASL queries at pos 9-26, zero clicks, because no
    // /tools/asl-* landing existed. This route closed that loop.
    // 2026-08-16: PROMOTED FROM DEMO LANDING TO LIVE TOOL. It now fronts the
    // real ASL pipeline (JobType.ASL_TRANSLATION); job_type was previously a
    // placeholder ("video_transcript") because no backend existed.
    //
    // Upgraded IN PLACE rather than adding a second "asl-translator" slug: this
    // one already ranks for the tool-intent queries and already has i18n copy in
    // all 10 locales. A near-identical second slug would split that signal.
    //
    // 8 credits/min again as of 2026-09-24 (JOB_CREDIT_COST.ASL_TRANSLATION = 8,
    // mirrored in create-job-ui ratePerMinute and tripwired in
    // lib/__tests__/pricing.test.ts). It charged 8/min from 2026-08-16, was zeroed
    // on 2026-08-29 because 5 users had paid 120 credits for output we had already
    // documented as untrustworthy, and is now billed again on instruction — see the
    // warning on JOB_CREDIT_COST. Kept live rather than demoted:
    // `demo` status has no waitlist in this codebase — it falls through to the
    // "Coming Soon" paragraph in tool-generic-client — and the live tool is the
    // only demand signal and evaluation corpus we have.
    //
    // ⚠️ The recogniser is a general VLM that failed a frame-reversal control, and
    // scored WER 0.92 against human ground truth on the one real user video we can
    // score (curify-studio/docs/asl-translation-mvp-spec.md). The pipeline stamps
    // asl_unverified / asl_low_confidence on every job and prefixes the first
    // caption "[AI-generated ASL translation — unverified]"; as of 2026-08-29 those
    // flags finally survive to the API and are rendered by AslUnverifiedNotice on
    // the result page. Keep all of it until a real sign-language model replaces it.
    id: "asl-video-translator",
    slug: "asl-video-translator",
    groupId: "video",
    status: "create",
    job_type: "asl_translation",
    namespace: "aslVideoTranslator",
    action: { type: "modal", mode: "translation" },
    i18n: toolKeys("asl_video_translator"),
    seo: seoKeys("asl_video_translator"),
    demo: {
      type: "single_video",
      src: "/video/asl-demo-translation.mp4",
    },
  },

  {
    // Demo-only SEO landing — no backend pipeline yet. The blog post
    // /blog/video-enhancement already drives search traffic in this
    // capability space; the tool page closes the loop with a visible
    // before/after demo (oil_crisis_original.mp4 vs oil_crisis_enhanced.mp4).
    id: "video-enhance",
    slug: "video-enhance",
    groupId: "video",
    status: "demo",
    job_type: "video_transcript",
    namespace: "videoEnhance",
    action: { type: "page" },
    i18n: toolKeys("video_enhance"),
    seo: seoKeys("video_enhance"),
    demo: {
      // Reusing the language-switch demo as a "before/after" toggle —
      // arbitrary labels + emoji "flags". Default to enhanced so the
      // wow-factor lands first.
      type: "language_switch",
      defaultLang: "enhanced",
      languages: {
        enhanced: { flag: "✨", video: "/video/oil_crisis_enhanced.mp4", label: "Enhanced" },
        original: { flag: "🎞️", video: "/video/oil_crisis_original.mp4", label: "Original" },
      },
    },
  },

  {
    // Product photos + details → short marketing video. Productized: the
    // PRODUCT_VIDEO backend job (curify_background: images → GPT storyboard →
    // Azure TTS → moviepy compose → mp4). The tool page renders the inline
    // ProductVideoGenerate surface (structured input) via the "product_video"
    // action; the demo video below is the on-page example. status stays "demo"
    // so the grid navigates + relabels "Create" (the generate-CTA mechanism).
    id: "product-video",
    slug: "product-video",
    groupId: "video",
    status: "demo",
    job_type: "video_transcript",
    namespace: "productVideo",
    action: { type: "product_video" },
    i18n: toolKeys("product_video"),
    seo: seoKeys("product_video"),
    demo: {
      type: "single_video",
      src: "/video/demo_product_video.mp4",
      poster: "/service-examples/product-video/headphones-poster.webp",
    },
  },

  {
    // Targets `ai fashion model generator` — 260/mo, KD 16, CPC $2.11 (SEMrush
    // 2026-09-21, raw/fashion-retouching-09-21). Flagged first in the 09-01 batch
    // as priority #6, gated on the 09-15 crawl checkpoint; that gate passed and
    // the surface was never built. One page also covers `ghost mannequin ai`
    // (110/mo, KD 1, $4.11) and `ai ghost mannequin` (30/mo, KD 0) — 400/mo at
    // KD 0-16. SERP checked live 2026-09-21: tool landing pages (Botika, The New
    // Black AI, PicLumen), no AI Overview, competitors are startups.
    //
    // ⚠️ NOT a retarget of /tools/ecommerce-photo. That namespace contains zero
    // occurrences of model, garment, apparel, fit or mannequin — the 09-01 note
    // refused the retarget on exactly that ground and it still holds.
    //
    // ⛔ DELIBERATELY DOES NOT PROMISE BATCH. Botika's pitch is bulk; ours cannot
    // be. tool-inventory.md: "the METHOD is proven and written down, the PIPELINE
    // is not built", and no fashion template is batch-enabled. The self-serve
    // offer is the single-image try-on that template-ai-outfit-try-on-poster
    // already runs; volume goes to /contact.
    //
    // The differentiator is the QA rubric, not the generator — 27 checks from
    // agentic-adhoc/resources/fashion-materials/axes.json. Copy follows its
    // provenance_rules: no client imagery, nothing pasted from a source record,
    // and no success-rate or delivered-outcome claim.
    id: "ai-fashion-model-generator",
    slug: "ai-fashion-model-generator",
    groupId: "image",
    status: "demo",
    // Required field; there is no image BackendJobType.
    job_type: "video_transcript",
    namespace: "aiFashionModelGenerator",
    action: { type: "generate", templateId: "template-ai-outfit-try-on-poster" },
    i18n: toolKeys("ai_fashion_model_generator"),
    seo: seoKeys("ai_fashion_model_generator"),
    demo: {
      type: "single_image",
      // The template's own output, showing the exact promise: flat lay -> worn.
      //
      // ⚠️ CHOSEN AND CROPPED ON A CLEARANCE PASS, not picked by looks. All five
      // template-ai-outfit-try-on-poster examples carry third-party marks and all
      // are already live on /nano-template/ai-outfit-try-on-poster:
      //   casual-streetwear-male   Adidas Samba (Outfit AND Result) + a Matisse tote
      //   cozy-summer-male         Calvin Klein ck one, Birkenstock Arizona, Cartier
      //   dark-academia-male       Vivienne Westwood orb on the beret, in both panels
      //   preppy-academia-female   a "DEATH NOTE" book in the Outfit panel
      //   classic-prep-female      three-stripe socks — Character panel ONLY  <-- this one
      // classic-prep is the only one whose flagged item sits in the "before"
      // panel, so cropping to Outfit+Result drops it entirely. The two panels
      // kept were inspected at 3x: no legible mark on the beret, blouse, vest,
      // skirt, belt, boots or satchel (its flap embossing is illegible AI noise).
      // Operator decision 2026-09-21: the library images are already public, so
      // reusing one here adds no exposure. The library sweep is still owed —
      // 8 of 8 images inspected closely have failed.
      //
      // ⚠️ public/images is gitignored (CDN-synced). Already uploaded to
      // gs://curify-static/images/fashion_qa/ and verified 200.
      src: "/images/fashion_qa/tryon-flatlay-to-on-model.jpg",
      alt: "Flat lay to on-model: a garment laid out flat beside the same outfit worn by a model",
    },
  },

  {
    // THE INBOUND SURFACE for the retouching offer. The 2026-09-15 buyer-side
    // demand pass found there was none: 11 personas and not one photographer, no
    // /tools page, retouching present only as a nano template. 100% of demand
    // generation was outbound, into a market whose buyer — when they have the
    // need — searches and finds ShootDotEdit, PhotoUp and Evoto.
    //
    // NAMED "EDITING", NOT "RETOUCHING", and that is the whole point. On Reddit,
    // 69 of this buyer's 104 posts say "edit" and exactly one says "retouch".
    // SEMrush (2026-09-15, raw/photo-retouching-seo-09-15) says the same thing
    // with volume and difficulty attached:
    //
    //   photo editing               12,100/mo  KD 100   ← unreachable head
    //   wedding photo editing          390/mo  KD  19   ← THIS PAGE
    //   wedding photo retouching        90/mo  KD  20   4x less volume, harder
    //   portrait photo editing         110/mo  KD  11   spoke, not yet built
    //   outsource wedding photo edit.   90/mo  KD   7   service intent -> persona page
    //
    // The house rule is act only on KD 0-26 (workstream-seo-smm-growth.md); this
    // term is the highest-volume one that clears it.
    id: "wedding-photo-editing",
    slug: "wedding-photo-editing",
    groupId: "image",
    // "demo" keeps the card navigating to the tool page (the "create" status is
    // hard-wired to the video CreateNewModal); the action below renders the real
    // inline surface and relabels the CTA.
    status: "demo",
    // Unused by the photo_retouch action — it has its own anonymous endpoint and
    // does not go through the nano job path. Required field.
    job_type: "video_transcript",
    namespace: "weddingPhotoEditing",
    action: { type: "photo_retouch" },
    i18n: toolKeys("wedding_photo_editing"),
    seo: seoKeys("wedding_photo_editing"),
    demo: {
      type: "image_pairs",
      items: [
        {
          // Our own portrait-retouching-blueprint template example (already
          // public on its template page; used as FB post P1). The caption says
          // it illustrates the plan, not a run of this tool.
          // ⚠️ Deliberately NOT a run of /photo-retouch: a synthetic bride put
          // through the production pipeline on 2026-10-08 fixed the amber cast
          // but left the flyaways and most blemishes, so it was not published.
          // Swap in a pipeline pair once one is good enough to stand on its own.
          // Resized copy at gs://curify-static/images/retouching/ (verified 200).
          src: "/images/retouching/portrait-retouching-plan.jpg",
          alt: "Portrait retouching plan: a face marked region by region for flyaways, shine, dark circles and skin texture, beside the retouched result",
          captionKey: "demoCaptions.plan",
        },
      ],
    },
  },

  {
    id: "product-photo-retouching-service", slug: "product-photo-retouching-service",
    groupId: "image", status: "demo",
    job_type: "video_transcript", // Unused: service inquiries, not generation.
    namespace: "productPhotoRetouchingService",
    action: { type: "sample_request" }, locales: ["en", "zh"],
    i18n: toolKeys("product_photo_retouching_service"), seo: seoKeys("product_photo_retouching_service"),
    demo: { type: "image_pairs", items: [
      { src: "/service-examples/sandals-before-after.jpg", alt: "Supplied sandal comparison: grey setting and brighter white presentation", captionKey: "demoCaptions.sandals" },
      { src: "/service-examples/jewelry-before-after.jpg", alt: "Supplied ring comparison: brighter metal and stones against a lighter background", captionKey: "demoCaptions.jewelry" },
      { src: "/service-examples/womens-shoe-restoration-en.jpg", alt: "Six generated footwear editing examples, labeled as illustrative demos", captionKey: "demoCaptions.collection" },
    ] },
  },

  {
    // Real-estate + hotel editing: interiors and virtual twilight. SEMrush 2026-10-07:
    //
    //   real estate photo editing      880/mo  KD 27  $4.04  ← title term, one over the house line, taken openly
    //   virtual twilight               140/mo  KD  0  $3.49  ← SERP = tool/service pages; carried in title + FAQ
    //   hdr real estate photo editing   50/mo  KD  0  $3.26  ← no bracket merge; FAQ says what we do instead
    //   hotel / OTA photo editing      ≤10/mo               ← no search demand; a use-case section, not the title
    //
    // Broadened 10-08 from twilight-only once a real interior edit existed: the
    // lead-010 hotel trial (FZH_8528, v4) edits the WHOLE FRAME — exposure, colour,
    // window recovered from the photographer's own darker frame, bedding tidied.
    // What failed in the 10-07 NO_FACE probe was crop-local object removal, a
    // different method, so object removal and staging stay "not offered".
    //
    // The v4 edit also put a picture on the room's TV screen. The copy therefore
    // does NOT promise "nothing is added": it says additions are only ones the
    // customer asks for, and the demo caption discloses the TV picture.
    // Output is ~1,500px on the long edge (generative edit of the embedded JPEG),
    // and the FAQ says so rather than "web size".
    //
    // The production /photo-retouch endpoint still raises NO_FACE on an empty
    // room, so there is no self-serve surface: the CTA is a sample request, run by
    // hand.
    id: "real-estate-photo-editing",
    slug: "real-estate-photo-editing",
    groupId: "image",
    status: "demo",
    // Unused by sample_request. Required field.
    job_type: "video_transcript",
    namespace: "realEstatePhotoEditing",
    action: { type: "sample_request" },
    // en + zh: zh added 10-08 because the hotel side of this page is a Chinese
    // market (lead-010 and the 小红书 motion). Other locales stay noindexed.
    locales: ["en", "zh"],
    i18n: toolKeys("real_estate_photo_editing"),
    seo: seoKeys("real_estate_photo_editing"),
    // public/images is gitignored; both files uploaded to
    // gs://curify-static/images/real_estate/ and verified 200.
    demo: {
      type: "image_pairs",
      items: [
        {
          // Illustrative: the daytime house is itself generated, and the
          // twilight is the 10-07 probe's output on it. The caption says both.
          src: "/images/real_estate/virtual-twilight-before-after.jpg",
          alt: "Virtual twilight: the same house as a flat daytime photo and as a dusk shot with lit windows",
          captionKey: "demoCaptions.twilight",
        },
        {
          // A real hotel room — lead-010 FZH_8528 as shot (embedded JPEG) and
          // edited (v4-bedding) — published with the property's authorization
          // (operator, 2026-10-08). Never name the property anywhere on the site.
          src: "/images/real_estate/hotel-room-before-after.jpg",
          alt: "Hotel room before and after editing: a dim, amber room brightened, the window view recovered and the beds smoothed",
          captionKey: "demoCaptions.hotel",
        },
      ],
    },
  },

  {
    // Viral top-of-funnel toy: upload one selfie → a cinematic Chinese
    // dynasty-costume transformation video ("try on 5,000 years of Chinese
    // fashion"). Deliberately ANONYMOUS (no sign-in) to maximize share-driven
    // reach — the raw photo is posted straight to /costume-tryon/generate and
    // we poll /projects/{id}/status for the mp4. status "demo" keeps the card
    // navigating to the tool page; the "costume_tryon" action relabels the CTA
    // "Create" and renders the inline CostumeTryonGenerate surface (3 demo
    // clips + upload → gender toggle → optional email → generate). No demo
    // asset on the registry — the page shows the demo videos itself.
    id: "chinese-costume-tryon",
    slug: "chinese-costume-tryon",
    groupId: "video",
    status: "demo",
    // Unused by the costume_tryon action (its own service bypasses the nano
    // job path); required field.
    job_type: "video_transcript",
    namespace: "costumeTryon",
    action: { type: "costume_tryon" },
    i18n: toolKeys("costume_tryon"),
    seo: seoKeys("costume_tryon"),
  },

  {
    id: "brand-direction-explorer",
    slug: "brand-direction-explorer",
    groupId: "image",
    status: "demo",
    // Unused by the brand_direction action (its own client posts directly);
    // required field.
    job_type: "video_transcript",
    namespace: "brandDirectionExplorer",
    action: { type: "brand_direction" },
    i18n: toolKeys("brand_direction_explorer"),
    seo: seoKeys("brand_direction_explorer"),
  },

  {
    // Personal Design System Generator — SEO tool: a designer describes
    // their own portfolio in free text and gets back a structured, reusable
    // "personal design system" (visual style, color, typography,
    // composition, motifs, image language, principles). Real OpenAI-backed
    // synthesis (same architecture as brand-direction-explorer's Stage 1) —
    // there is no portfolio-URL crawler or image-analysis backend behind
    // this, by design; see lib/personalDesignSystemOpenAI.ts. Result links
    // out to Brand Direction Explorer to turn the system into a visual.
    id: "personal-design-system",
    slug: "personal-design-system",
    groupId: "image",
    status: "demo",
    // Unused by the personal_design_system action (its own client posts
    // directly, and never generates an image/credit-consuming job);
    // required field.
    job_type: "video_transcript",
    namespace: "personalDesignSystem",
    action: { type: "personal_design_system" },
    i18n: toolKeys("personal_design_system"),
    seo: seoKeys("personal_design_system"),
  },


  // =======================
  // IMAGE
  // =======================


  {
    // Demo-only SEO landing — no backend pipeline yet. Pre-built demo
    // clip migrated from the old /tools "Upcoming products" strip.
    id: "manga-translation",
    slug: "manga-translation",
    groupId: "image",
    status: "demo",
    job_type: "srt_translator",
    namespace: "mangaTranslation",
    action: { type: "page" },
    i18n: toolKeys("manga_translation"),
    seo: seoKeys("manga_translation"),
    demo: {
      type: "single_video",
      src: "/video/demo_mangaTranslation.mp4",
    },
  },

  {
    // Demo-only SEO landing — no backend pipeline yet. Pre-built demo
    // clip migrated from the old /tools "Upcoming products" strip.
    id: "style-transfer",
    slug: "style-transfer",
    groupId: "image",
    status: "demo",
    job_type: "srt_translator",
    namespace: "styleTransfer",
    action: { type: "page" },
    i18n: toolKeys("style_transfer"),
    seo: seoKeys("style_transfer"),
    demo: {
      type: "single_video",
      src: "/video/demo_styleTransfer.mp4",
    },
  },

  // =======================
  // AUDIO
  // =======================


  {
    id: "speech-translator",
    slug: "speech-translator",
    groupId: "video",
    status: "create",
    job_type: "speech_translator",
    namespace: "speechTranslator",
    action: { type: "modal", mode: "translation" },
    i18n: toolKeys("speech_translator"),
    seo: seoKeys("speech_translator"),
  },

  {
    id: "worksheet-from-video",
    slug: "worksheet-from-video",
    groupId: "video",
    status: "demo",
    job_type: "video_transcript",
    namespace: "worksheetFromVideo",
    i18n: toolKeys("worksheet_from_video"),
    seo: seoKeys("worksheet_from_video"),
    demo: {
      type: "language_switch",
      defaultLang: "en",
      languages: {
        en: { flag: "\uD83C\uDDFA\uD83C\uDDF8", video: "/video/blog/video-to-learning-pack-en.mp4", label: "EN" },
        zh: { flag: "\uD83C\uDDE8\uD83C\uDDF3", video: "/video/blog/video-to-learning-pack-cn.mp4", label: "ZH" },
      },
    },
  },

  {
    // Impromptu speech practice — 2026-08-29. A demand probe, not a product
    // line. Semrush: "impromptu speech topics" is 1,300/mo at KD 12 with
    // INFORMATIONAL intent, and it is ~93% of the volume in this cluster; the
    // generator/tool queries are the 50-70/mo tail. So the page has to satisfy
    // "show me a list of topics" first and be a recorder second — the topic
    // bank is the hook, the timer + camera is the differentiator.
    //
    // It is also the first surface here that helps someone PRODUCE a video
    // rather than requiring they already have one, which is why its CTA points
    // at the subtitle/transcript tools.
    //
    // Review at 4 weeks against: 500+ impressions, >10% start-practice,
    // >30% recording completion, >5% continue to a subtitle/translate tool.
    // Do not invest further before those numbers exist.
    id: "impromptu-speech-practice",
    slug: "impromptu-speech-practice",
    groupId: "video",
    // "demo" (not "create") because status:"create" is hard-wired to the
    // video CreateNewModal; the inline surface is dispatched via action.
    status: "demo",
    // Unused — this tool submits no backend job at all. Required field.
    job_type: "video_transcript",
    namespace: "impromptuSpeech",
    action: { type: "impromptu_practice" },
    // English only while we find out whether anyone wants it.
    locales: ["en"],
    i18n: { ...toolKeys("impromptu_speech_practice"), showFreeBadge: true },
    seo: seoKeys("impromptu_speech_practice"),
  },
];

export function getToolBySlug(slug: string) {
  return TOOL_REGISTRY.find((t) => t.slug === slug);
}

export function getToolById(id: string) {
  return TOOL_REGISTRY.find((t) => t.id === id);
}

/** Actions that render a real, working surface on the tool's own page.
 *
 *  These tools are `status: "demo"` for a purely mechanical reason —
 *  `status: "create"` is hard-wired to the video CreateNewModal (see the notes
 *  on ToolDef) — but they are finished products, not demo reels. Cards for them
 *  say "Create" and link to #reproduce; the click lands on the working surface
 *  instead of opening a dialogue, which is the same promise from the user's
 *  side.
 *
 *  Kept here rather than in a component so the label and the destination cannot
 *  drift apart: a card that says "Create" and a link that goes to a demo page
 *  is the failure this replaces. Add new inline `ToolAction` variants here. */
export const INLINE_TOOL_ACTIONS = new Set<ToolAction["type"]>([
  "generate",
  "product_video",
  "costume_tryon",
  "brand_direction",
  // Design → manufacturing: all three POST to /design-tools/* and return real
  // factory files.
  "image_to_psd",
  "sticker_export",
  "acrylic_export",
  "packaging_mockup",
  "impromptu_practice",
]);

export function isInlineTool(tool: ToolDef): boolean {
  const type = tool.action?.type;
  return !!type && INLINE_TOOL_ACTIONS.has(type);
}

export function groupTools(): Record<ToolGroupId, ToolDef[]> {
  return TOOL_REGISTRY.reduce(
    (acc, tool) => {
      acc[tool.groupId].push(tool);
      return acc;
    },
    { video: [], image: [], design: [] } as Record<ToolGroupId, ToolDef[]>
  );
}

/** Same-group sibling tools (excluding the current one and any coming-soon
 *  entries). Powers the "Related tools" block on each tool detail page. */
// Curated cross-group "related tools" links, by INTENT rather than by the
// internal group taxonomy.
//
// WHY (2026-09-01): the group fallback below links only within `groupId`, and
// the `design` group holds exactly three tools — die-cut-sticker-file,
// acrylic-factory-export, packaging-mockup. So those three linked only to each
// other: a closed triangle with no inbound edge from the rest of the site.
// Two of them had never been crawled (workstream-seo-smm-growth.md 08-25:
// packaging-mockup 3 inbound → crawled; die-cut-sticker-file 1 inbound →
// never), and per that doc inbound internal links — not Indexing-API pings —
// are what gets a /tools/* page crawled.
//
// The fix is edges from the crawled image/video tools INTO the design island,
// which is also how the page that currently owns `ghost mannequin ai` does it
// (a "More Product Photo Tools" strip that cuts across categories). Keep these
// intent-true: a link the visitor would plausibly follow is also the link
// Google counts. Slugs must exist in TOOL_REGISTRY — getSiblingTools drops
// unknown or coming_soon entries rather than rendering a dead card.
export const TOOL_RELATED_TOOLS: Record<string, string[]> = {
  "ai-wedding-photo-generator": ["wedding-photo-editing", "ai-pet-portrait-generator"],
  "ai-pet-portrait-generator": ["style-transfer", "character-sticker-sheet", "ai-wedding-photo-generator"],
  // Photographer intent both ways: the wedding page is the only other editing
  // tool, and it is indexed (09-15), so it is also this page's first linker.
  "product-photo-retouching-service": ["ai-product-photo-generator", "ai-fashion-model-generator", "real-estate-photo-editing"],
  "real-estate-photo-editing": ["product-photo-retouching-service", "wedding-photo-editing", "ai-product-photo-generator", "style-transfer"],
  "wedding-photo-editing": ["ai-wedding-photo-generator", "real-estate-photo-editing", "ai-fashion-model-generator", "style-transfer"],
  "ai-fashion-model-generator": ["ecommerce-photo", "ai-product-photo-generator", "packaging-mockup"],
  // Product-photo intent → the production-file tools a seller needs next.
  "ecommerce-photo": ["die-cut-sticker-file", "packaging-mockup", "mockup"],
  "ai-product-photo-generator": [
    "ecommerce-photo",
    "packaging-mockup",
    "die-cut-sticker-file",
  ],
  mockup: ["packaging-mockup", "die-cut-sticker-file", "ecommerce-photo"],
  // Character / sticker intent → the die-cut file is the production step.
  "character-sticker-sheet": [
    "die-cut-sticker-file",
    "acrylic-factory-export",
    "style-transfer",
  ],
  "style-transfer": ["character-sticker-sheet", "ecommerce-photo", "mockup"],
  // Design island → link back out, so the triangle is no longer closed.
  "image-to-psd": ["die-cut-sticker-file", "acrylic-factory-export", "character-sticker-sheet"],
  "die-cut-sticker-file": [
    "image-to-psd",
    "acrylic-factory-export",
    "character-sticker-sheet",
    "packaging-mockup",
  ],
  "acrylic-factory-export": [
    "die-cut-sticker-file",
    "character-sticker-sheet",
    "packaging-mockup",
  ],
  "packaging-mockup": [
    "mockup",
    "die-cut-sticker-file",
    "acrylic-factory-export",
  ],
};

export function getSiblingTools(slug: string, max = 3): ToolDef[] {
  const current = getToolBySlug(slug);
  if (!current) return [];

  // Curated intent links first; fall back to the same-group slice for every
  // tool that has no curated entry, so behaviour is unchanged elsewhere.
  const curated = TOOL_RELATED_TOOLS[slug];
  if (curated?.length) {
    const picked = curated
      .map((s) => getToolBySlug(s))
      .filter(
        (t): t is ToolDef =>
          !!t && t.slug !== slug && t.status !== "coming_soon"
      );
    if (picked.length) return picked.slice(0, max);
  }

  return TOOL_REGISTRY
    .filter(
      (t) =>
        t.slug !== slug &&
        t.groupId === current.groupId &&
        t.status !== "coming_soon"
    )
    .slice(0, max);
}

// Tool slug → blog categories to surface as "Related reading" on each
// tool detail page. Source of truth: docs/interconnection.md (Tool slug
// → Blog categories table). Keep in sync when adding a new tool.
export const TOOL_BLOG_CATEGORIES: Record<string, string[]> = {
  "ai-wedding-photo-generator": ["creator-tools"],
  "ai-fashion-model-generator": ["merch-pod", "creator-tools"],
  // Added 2026-09-15 with the retouching-cost post. This tool had NO entry, so
  // its page surfaced no related reading at all — and a new post needs inbound
  // edges from real pages more than it needs better copy (all four 08/09 campaign
  // posts shipped at referringUrls = 0, and that is the recorded cause of their
  // zero impressions).
  "wedding-photo-editing": ["creator-tools"],
  "product-photo-retouching-service": ["creator-tools", "design-branding"],
  "real-estate-photo-editing": ["creator-tools"],
  // Added 2026-09-16. This is the site's LARGEST click source — 314 of 786 site
  // clicks in the 28d to 09-15, position 8.5, 14.4% CTR — and it had no entry,
  // so it rendered no related reading and never linked to its own blog post.
  // The 09-09 pass added six merch tools for exactly this reason and the one
  // page that is definitely indexed and definitely ranks was missed.
  "asl-video-translator": ["video-translation-dubbing"],
  "video-dubbing":               ["video-translation-dubbing", "video-dubbing"],
  "bilingual-subtitles":         ["video-translation-dubbing", "creator-tools"],
  "speech-translator":           ["video-translation-dubbing"],
  "video-transcript-generator":  ["creator-tools", "video-translation-dubbing"],
  "video-summarizer":            ["creator-tools"],
  "video-enhance":               ["creator-tools", "video-translation-dubbing"],
  "manga-translation":           ["video-translation-dubbing"],
  "style-transfer":              ["creator-tools", "nano-template"],
  // 2026-09-09 — the merch/POD tools had no entry at all, so no tool page
  // surfaced a `merch-pod` post and all four KD-campaign spokes measured
  // `referringUrls = 0` in GSC ("Referring page: None detected"). These six are
  // exactly the tools the spokes already link DOWN to, so this closes the loop
  // into an edge rather than adding arbitrary links:
  //   ghost-mannequin-ai-guide → acrylic-factory-export, ai-product-photo-generator,
  //                              die-cut-sticker-file, ecommerce-photo
  //   dieline-generator-guide  → acrylic-factory-export, die-cut-sticker-file,
  //                              packaging-mockup
  //   url-to-product-video     → ai-product-photo-generator, ecommerce-photo,
  //                              product-video
  "ecommerce-photo":             ["merch-pod", "creator-tools"],
  "ai-product-photo-generator":  ["merch-pod", "creator-tools"],
  "packaging-mockup":            ["merch-pod"],
  "die-cut-sticker-file":        ["merch-pod"],
  "acrylic-factory-export":      ["merch-pod"],
  "product-video":               ["merch-pod", "creator-tools"],
};

// Tool slug → blog slugs to hoist in "Related reading", ahead of the freshness
// sort. Category membership alone does not guarantee an inbound link: the
// component renders `max = 3` and `merch-pod` holds 12 posts, so a spoke that
// is not among the three freshest never renders and still earns nothing.
// `url-to-product-video` (lastmod 2026-07-16) is rank 7 in that category, which
// is precisely the trap the 08-31 interlink pass hit from the other direction —
// appending to a list that was already full added zero links and still looked
// correct in the data. Verify against the rendered page, not this map.
export const TOOL_PINNED_BLOGS: Record<string, string[]> = {
  "ai-wedding-photo-generator": ["choose-photo-for-ai-wedding-portraits"],
  // The one indexed asset already sitting on apparel-imaging intent.
  "ai-fashion-model-generator": ["ghost-mannequin-ai-guide"],
  // PINNED, not left to freshness: RelatedBlogsByCategory renders max 3 sorted by
  // date, and `creator-tools` holds 20 posts — this one would drop out of the slot
  // within weeks and the inbound edge would silently disappear.
  "wedding-photo-editing": ["wedding-photo-retouching-cost"],
  // The closest post on editing-service pricing; a photographer weighing
  // outsourced twilight edits is weighing the same per-image cost.
  "real-estate-photo-editing": ["hotel-photo-editing-case-study", "wedding-photo-retouching-cost"],
  // PINNED for the same reason: `video-translation-dubbing` is a deep category
  // and `asl-video-translator` carries lastmod 2026-06-05, so the freshness sort
  // would never surface it in the 3 slots the component renders.
  "asl-video-translator": ["asl-video-translator", "asl-visual-study-guide"],
  "video-dubbing": ["social-media-publishing-workflow"],
  "product-video":              ["product-photos-to-feature-video", "batch-product-image-quality-control", "ghost-mannequin-ai-guide"],
  "ecommerce-photo":            ["product-photos-to-feature-video", "batch-product-image-quality-control", "ghost-mannequin-ai-guide"],
  "ai-product-photo-generator": ["product-photos-to-feature-video", "batch-product-image-quality-control", "ghost-mannequin-ai-guide"],
};
