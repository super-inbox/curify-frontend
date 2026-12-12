"use client";

import { type ReactNode } from "react";

import ReproduceWorkbench from "@/app/[locale]/_components/ReproduceWorkbench";
import type { TemplateParameter } from "@/lib/nano_pure";
import type { ExistingExampleRef } from "@/lib/editDistance";

// Example details reuse the existing generation workflow in a compact
// source + settings card; template/tool workbenches keep their default layout.
type Props = {
  locale: string;
  templateId: string;
  slug: string;
  title: string;
  description?: string;
  image: ReactNode;
  /** Template-level intro video (relative CDN path) → "Watch video" tile in col 3. */
  introVideoUrl?: string;
  sourceReferenceUrl: string;
  parameters: TemplateParameter[];
  initialParams: Record<string, string>;
  basePrompt: string;
  allowGeneration: boolean;
  requiresImageUpload?: boolean;
  optionalImageUpload?: boolean;
  batchEnabled?: boolean;
  exampleId: string;
  examplePageUrl: string;
  existingExamples?: ExistingExampleRef[];
  useCaseFilter?: readonly string[];
  copyText: string;
  shareUrl: string;
};

export default function ExampleReproduceSurface({
  locale,
  templateId,
  title,
  description,
  image,
  introVideoUrl,
  sourceReferenceUrl,
  parameters,
  initialParams,
  basePrompt,
  allowGeneration,
  requiresImageUpload = false,
  optionalImageUpload = false,
  batchEnabled = false,
  exampleId,
  existingExamples = [],
  useCaseFilter,
  copyText,
  shareUrl,
}: Props) {
  return (
    <ReproduceWorkbench
      detailCard
      locale={locale}
      templateId={templateId}
      description={description}
      parameters={parameters}
      initialParams={initialParams}
      basePrompt={basePrompt}
      allowGeneration={allowGeneration}
      requiresImageUpload={requiresImageUpload}
      optionalImageUpload={optionalImageUpload}
      existingExamples={existingExamples}
      useCaseFilter={useCaseFilter}
      trackingContentId={`${templateId}:${exampleId}`}
      introVideoUrl={introVideoUrl}
      col1={{
        mode: "source",
        image,
        sourceReferenceUrl,
        copyText,
        shareUrl,
        title,
        batchEnabled,
      }}
    />
  );
}
