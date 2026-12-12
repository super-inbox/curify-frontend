"use client";

import { useState } from "react";
import FashionStylePicker from "@/app/[locale]/_components/FashionStylePicker";
import { useTranslations } from "next-intl";

import TemplateStrip from "@/app/[locale]/_components/TemplateStrip";
import type { NanoTemplateStripCard } from "@/lib/nano_pure";

import ReproduceTemplateSection, { type SampleImage } from "./ReproduceTemplateSection";
import type { NanoTemplateForDetail } from "@/lib/nano_prompt_utils";

export default function NanoTemplateDetailClient(props: {
  locale: string;
  template?: NanoTemplateForDetail;
  /** Optional: the `showOtherTemplates={false}` instance must NOT be handed
   *  cards — they would still be serialized into the flight payload for a
   *  section that never renders. */
  otherNanoCards?: NanoTemplateStripCard[];
  showReproduce?: boolean;
  showOtherTemplates?: boolean;
  showOtherTemplateTitle?: boolean;
  sampleImage?: SampleImage;
}) {
  const t = useTranslations("nanoTemplate");
  const isZh = props.locale.startsWith("zh");
  const [parameterOverrides, setParameterOverrides] = useState<Record<string, string>>();

  const {
    template,
    otherNanoCards = [],
    showReproduce = true,
    showOtherTemplates = true,
    showOtherTemplateTitle = true,
    sampleImage,
  } = props;

  // requireAuth / onViewClick removed 2026-06-29 with the
  // NanoInspirationRow → TemplateStrip swap. TemplateStrip owns its
  // own save-auth handshake.

  const shouldShowReproduce = showReproduce && !!template;

  return (
    <>
      {shouldShowReproduce && template.template_id === "template-personal-fashion-outfit-style-variations" && ["en", "zh"].includes(props.locale) && (
        <FashionStylePicker locale={props.locale} onChoose={setParameterOverrides} />
      )}
      {shouldShowReproduce && <ReproduceTemplateSection template={template} sampleImage={sampleImage} parameterOverrides={parameterOverrides} />}

      {showOtherTemplates && otherNanoCards.length > 0 && (
        <section className={shouldShowReproduce ? "mt-10" : ""}>
          {showOtherTemplateTitle && (
            <div className="mb-3">
              <h2 className="text-lg font-bold text-neutral-900">
                {isZh ? "试试这些相关模板" : props.locale === "en" ? "More templates for your next creation" : t("otherTemplates.title")}
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                {isZh ? "先看效果，找到喜欢的方向，再换成你的内容。" : props.locale === "en" ? "Find a look you like, then make it yours." : t("otherTemplates.subtitle")}
              </p>
            </div>
          )}

          <TemplateStrip
            cards={otherNanoCards}
            trackPrefix="other-templates-strip"
            maxRows={6}
            visual
          />
        </section>
      )}
    </>
  );
}