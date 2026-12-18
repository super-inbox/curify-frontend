import { getVideoDubbingUrl, getSubtitleGeneratorUrl } from "../utils/blog-helpers";
import { formatVoiceCloningContent } from "../utils/content-formatters";

interface VoiceCloningContentProps {
  slug: string;
  t: any;
  locale: string;
}

export default function VoiceCloningContent({ slug, t, locale }: VoiceCloningContentProps) {
  return (
    <div className="space-y-6">
      <p className="text-lg font-semibold text-purple-600 mb-4">
        {t("intro")}
      </p>
      
      <section>
        <h2 className="text-2xl font-bold mb-4">{t("whatIsTitle")}</h2>
        <div 
          className="prose prose-lg max-w-none mb-4"
          dangerouslySetInnerHTML={{ 
            __html: formatVoiceCloningContent(t("whatIsContent"))
          }} 
        />
      </section>

      <section>
        <h2 className="text-2xl font-bold mb-4">{t("howWorksTitle")}</h2>
        <div 
          className="prose prose-lg max-w-none mb-4"
          dangerouslySetInnerHTML={{ 
            __html: formatVoiceCloningContent(t("howWorksContent"))
          }} 
        />
      </section>

      {locale === "en" && slug === "what-is-voice-cloning" && (
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">How can a model speak new words in a familiar voice?</h2>
          <p>The reference recording supplies a voice example. The script supplies the words you want to hear. During generation, the model uses both to predict a sequence of speech sounds. This distinction matters in dubbing. A model can pronounce every word correctly and still stress the wrong one. Try reading “I ordered the blue box” twice, first correcting the colour and then correcting who placed the order. The words and speaker stay the same. The emphasis changes the meaning.</p>
          <p>Recent research studies these abilities separately. The Qwen3-TTS team reports cloning from a three-second reference in its experimental setup. An August 2026 report on Confucius4-TTS describes cross-language synthesis without a transcript of the reference recording. A November study of expressive speech examines whether training can improve emotion and nonverbal delivery. Each study evaluates its own system and conditions. For a dubbing review, use a consenting speaker, listen for identity and emphasis separately, and check the generated transcript against the approved script. A similarity score alone cannot tell you whether the speaker meant to correct “blue” or “I.”</p>
          <p>Research papers: <a href="https://arxiv.org/abs/2601.15621">Qwen3-TTS</a>, <a href="https://arxiv.org/abs/2608.11650">Confucius4-TTS</a> and <a href="https://arxiv.org/abs/2611.19787">expressive zero-shot TTS</a>.</p>
        </section>
      )}

      <section>
        <h2 className="text-2xl font-bold mb-4">{t("toolsTitle")}</h2>
        <div 
          className="prose prose-lg max-w-none mb-4"
          dangerouslySetInnerHTML={{ 
            __html: formatVoiceCloningContent(t("toolsContent"))
          }} 
        />
      </section>

      <section>
        <h2 className="text-2xl font-bold mb-4">{t("useCasesTitle")}</h2>
        <div 
          className="prose prose-lg max-w-none mb-4"
          dangerouslySetInnerHTML={{ 
            __html: formatVoiceCloningContent(t("useCasesContent"))
          }} 
        />
      </section>

      <section>
        <h2 className="text-2xl font-bold mb-4">{t("ethicalTitle")}</h2>
        <div 
          className="prose prose-lg max-w-none mb-4"
          dangerouslySetInnerHTML={{ 
            __html: formatVoiceCloningContent(t("ethicalContent"))
          }} 
        />
      </section>

      {(t("galleryTitle", { defaultValue: null }) || t("galleryContent", { defaultValue: null })) && (
        <section>
          <h2 className="text-2xl font-bold mb-4">{t("galleryTitle") || ""}</h2>
          <div 
            className="prose prose-lg max-w-none mb-4"
            dangerouslySetInnerHTML={{ 
              __html: formatVoiceCloningContent(t("galleryContent") || "")
            }} 
          />
        </section>
      )}

      {t("PipelineTitle", { defaultValue: null }) && (
        <section>
          <h2 className="text-2xl font-bold mb-4">{t("PipelineTitle")}</h2>
          <div 
            className="prose prose-lg max-w-none mb-4"
            dangerouslySetInnerHTML={{ 
              __html: formatVoiceCloningContent(t("PipelineContent") || "")
            }} 
          />
        </section>
      )}

      {(t("subtitleText", { defaultValue: null }) || t("SubtitleContent", { defaultValue: null })) && (
        <section>
          <h2 className="text-2xl font-bold mb-4">{t("subtitleText") || ""}</h2>
          <div 
            className="prose prose-lg max-w-none mb-4"
            dangerouslySetInnerHTML={{ 
              __html: formatVoiceCloningContent(t("SubtitleContent") || "")
            }} 
          />
        </section>
      )}

      {(t("complianceTitle", { defaultValue: null }) || t("complianceContent", { defaultValue: null })) && (
        <section>
          <h2 className="text-2xl font-bold mb-4">{t("complianceTitle") || ""}</h2>
          <div 
            className="prose prose-lg max-w-none mb-4"
            dangerouslySetInnerHTML={{ 
              __html: formatVoiceCloningContent(t("complianceContent") || "")
            }} 
          />
        </section>
      )}

      {(t("TemplateTitle", { defaultValue: null }) || t("TemplateContent", { defaultValue: null })) && (
        <section>
          <h2 className="text-2xl font-bold mb-4">{t("TemplateTitle") || ""}</h2>
          <div 
            className="prose prose-lg max-w-none mb-4"
            dangerouslySetInnerHTML={{ 
              __html: formatVoiceCloningContent(t("TemplateContent") || "")
            }} 
          />
        </section>
      )}

      {(t("ReferencesTitle", { defaultValue: null }) || t("ReferencesContent", { defaultValue: null })) && (
        <section>
          <h2 className="text-2xl font-bold mb-4">{t("ReferencesTitle") || ""}</h2>
          <div 
            className="prose prose-lg max-w-none mb-4"
            dangerouslySetInnerHTML={{ 
              __html: formatVoiceCloningContent(t("ReferencesContent") || "")
            }} 
          />
        </section>
      )}
      <section>
        <h2 className="text-2xl font-bold mb-4">{t("conclusionTitle")}</h2>
        <div 
          className="prose prose-lg max-w-none"
          dangerouslySetInnerHTML={{ 
            __html: formatVoiceCloningContent(t("conclusionContent"))
          }} 
        />
      </section>
    </div>
  );
}
