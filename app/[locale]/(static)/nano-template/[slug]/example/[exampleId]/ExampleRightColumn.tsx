"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Wand2 } from "lucide-react";
import { useAtom } from "jotai";
import { useTranslations } from "next-intl";
import CdnImage from "@/app/[locale]/_components/CdnImage";
import CopyPromptButton from "@/app/[locale]/_components/CopyPromptButton";
import ReferenceImageUpload from "@/app/[locale]/_components/ReferenceImageUpload";
import ShareButton from "@/app/[locale]/_components/ShareButton";
import UnifiedActionBar from "@/app/[locale]/_components/UnifiedActionBar";
import TopicNavRow from "@/app/[locale]/_components/TopicNavRow";
import LanguagePairSelector from "@/app/[locale]/_components/LanguagePairSelector";
import { fillPrompt } from "@/lib/nano_pure";
import { normalizePrefills } from "@/lib/nano_prompt_utils";
import type { TemplateParameter } from "@/lib/nano_pure";
import type { TopicNavItem } from "@/lib/topicRegistry_pure";
import type { ExistingExampleRef } from "@/lib/editDistance";
import { useDirectGenerate } from "@/services/useDirectGenerate";
import { userAtom, clientMountedAtom } from "@/app/atoms/atoms";
import { useTracking } from "@/services/useTracking";
import { IMAGE_GENERATION_CREDITS } from "@/lib/pricing";

const CREDITS_COST = IMAGE_GENERATION_CREDITS;

type Props = {
  title: string;
  description?: string;
  templateId: string;
  slug: string;
  locale: string;
  parameters: TemplateParameter[];
  allowGeneration: boolean;
  /** image-to-image templates need a reference-image upload, which only the
   *  template detail page (ReproduceTemplateSection) has. On this surface we
   *  can't generate inline, so route Generate to the detail page instead. */
  requiresImageUpload?: boolean;
  optionalImageUpload?: boolean;
  initialParams: Record<string, string>;
  exampleId: string;
  basePrompt: string;
  batchEnabled: boolean;
  examplePageUrl: string;
  existingExamples?: ExistingExampleRef[];
  /** Persona chips to surface below the action bar. Derived from the
   *  parent template's tier-1 topic via getUseCasesForTopics on the
   *  server. Empty/undefined hides the row. */
  useCaseFilter?: readonly string[];
  /** When set, render the topic capsule row + H1 title inside the
   *  column. The example page leaves these unset because its hero now
   *  hoists the title and chips above the grid; the carousel sidebar
   *  passes them since the sidebar has no separate header. */
  chipTopics?: string[];
  chipExampleTopics?: string[];
  chipCategory?: string;
  showHeader?: boolean;
  /** Slim topic list for the in-column TopicNavRow (only rendered when
   *  showHeader is set). Computed server-side via getTopicNavList() and
   *  passed down so this client component never imports the topic registry. */
  allTopics?: TopicNavItem[];
};

export default function ExampleRightColumn({
  title,
  description,
  templateId,
  slug,
  locale,
  parameters,
  allowGeneration,
  requiresImageUpload = false,
  optionalImageUpload = false,
  initialParams,
  exampleId,
  basePrompt,
  batchEnabled,
  examplePageUrl,
  existingExamples = [],
  useCaseFilter,
  chipTopics,
  chipExampleTopics,
  chipCategory,
  showHeader,
  allTopics = [],
}: Props) {
  const [referenceImageUrl, setReferenceImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [form, setForm] = useState<Record<string, string>>(initialParams);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generatedExampleId, setGeneratedExampleId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showFullPrompt, setShowFullPrompt] = useState(false);

  const [user] = useAtom(userAtom);
  const [clientMounted] = useAtom(clientMountedAtom);
  const t = useTranslations("actionButtons");
  const { trackAction } = useTracking();

  const tracking = {
    contentId: `${templateId}:${exampleId}`,
    contentType: "nano_inspiration_reproduce_section" as const,
    viewMode: "cards" as const,
  };

  const { generate, dismissAndGenerate, isGenerating, duplicateWarning, clearWarning } =
    useDirectGenerate({
      referenceImageUrl: referenceImageUrl ?? undefined,
      templateId,
      params: form,
      existingExamples,
      tracking,
      onSuccess: (signedUrl, exId) => {
        setGeneratedImageUrl(signedUrl);
        setGeneratedExampleId(exId);
      },
    });

  const filledPrompt = useMemo(() => fillPrompt(basePrompt, form), [basePrompt, form]);

  const exampleUrl = (id: string) =>
    `/${locale}/nano-template/${slug}/example/${encodeURIComponent(id)}`;

  // For image-to-image templates we can't generate here (no upload UI), so
  // Generate links to the detail page's reproduce section with the current
  // params prefilled (it reads them from the query string), where the user
  // can upload a reference image and generate.
  const templateGenerateUrl = useMemo(() => {
    const qs = new URLSearchParams(
      Object.entries(form).filter(([, v]) => v && String(v).trim() !== "")
    ).toString();
    return `/${locale}/nano-template/${slug}${qs ? `?${qs}` : ""}#reproduce`;
  }, [locale, slug, form]);

  const onFormChange = (name: string, value: string) => {
    clearWarning();
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCopyGenerate = async () => {
    try {
      await navigator.clipboard.writeText(filledPrompt || basePrompt);
      trackAction(tracking, "generate");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const mergedTopics = showHeader
    ? [...new Set([...(chipTopics ?? []), ...(chipExampleTopics ?? [])])]
    : [];

  return (
    <div className="flex flex-col gap-3">
      {showHeader && (mergedTopics.length > 0 || chipCategory) ? (
        <div className="flex flex-wrap items-center gap-2">
          {mergedTopics.length > 0 && (
            <TopicNavRow
              locale={locale}
              allTopics={allTopics}
              topics={mergedTopics}
              className="mb-0"
              showDisabled={false}
              size="small"
            />
          )}
          {chipCategory && (
            <a
              href={`/${locale}/nano-template/${slug}`}
              className="inline-flex items-center rounded-full border border-purple-100 bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700 transition hover:border-purple-300 hover:bg-purple-100"
            >
              {chipCategory}
            </a>
          )}
        </div>
      ) : null}

      {showHeader ? (
        <h1 className="text-xl font-bold leading-snug text-neutral-900 sm:text-2xl">
          {title}
        </h1>
      ) : null}

      {/* Localized description kept in DOM (sr-only) for SEO + screen
          readers but invisible visually — matches the topic page pattern.
          When the hero hoists the H1 + topic capsules above the grid
          (showHeader=false on the example page), we still keep the
          per-locale description here so Google has unique text for each
          of the 10 allow_i18n locale pages. */}
      {description ? <p className="sr-only whitespace-pre-line">{description}</p> : null}

      {/* Generate your own — param inputs */}
      {parameters.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-purple-100 bg-purple-50/50 px-3 py-2.5">
          <p className="text-xs font-semibold text-purple-700">Generate your own</p>
          {parameters.map((p) => {
            const value = form[p.name] ?? "";
            const { displayPlaceholder, candidates } = normalizePrefills(p.placeholder);
            const inputClass =
              "w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-purple-200";

            return (
              <div key={p.name}>
                <div className="mb-1 flex items-start justify-between gap-2">
                  <div className="text-xs font-semibold text-neutral-700">
                    {p.label || p.name}
                  </div>
                  {candidates.length > 0 && (
                    <div className="flex flex-wrap justify-end gap-1">
                      {candidates.slice(0, 4).map((cand) => (
                        <button
                          key={`${p.name}-${cand}`}
                          type="button"
                          onClick={() => onFormChange(p.name, cand)}
                          className="cursor-pointer rounded-full border border-neutral-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-neutral-700 hover:bg-neutral-50"
                        >
                          {cand}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {p.type === "select" ? (
                  <select
                    value={value}
                    onChange={(e) => onFormChange(p.name, e.target.value)}
                    className={inputClass}
                  >
                    {(p.options ?? []).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : p.type === "language_pair" ? (
                  <LanguagePairSelector
                    value={value}
                    onChange={(v) => onFormChange(p.name, v)}
                    className={inputClass}
                  />
                ) : (
                  <input
                    value={value}
                    onChange={(e) => onFormChange(p.name, e.target.value)}
                    placeholder={displayPlaceholder}
                    className={inputClass}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Reactive prompt preview — same format as ReproduceTemplateSection
          on the template page: a single neutral-50 card with the filled
          prompt clamped to one line and a Read more / Show less toggle.
          No inline param-chips, no parameter table below. */}
      <section aria-labelledby="prompt-heading" className="flex flex-col">
        <h2
          id="prompt-heading"
          className="mb-2 text-[11px] font-bold uppercase tracking-wider text-neutral-500"
        >
          Prompt
        </h2>
        {(() => {
          const promptText = (filledPrompt.trim() || basePrompt || "");
          const promptLines = promptText ? promptText.split("\n") : [];
          const shouldFold = promptLines.length > 1 || promptText.length > 150;
          return (
            <div className="rounded-xl bg-neutral-50 p-4">
              <pre
                className={`whitespace-pre-wrap text-sm leading-relaxed text-neutral-800 overflow-hidden${
                  !showFullPrompt ? " line-clamp-1" : ""
                }`}
              >
                {promptText}
              </pre>
              {shouldFold && (
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowFullPrompt((v) => !v)}
                    className="cursor-pointer text-sm font-semibold text-purple-600 hover:text-purple-700"
                    aria-expanded={showFullPrompt}
                  >
                    {showFullPrompt ? "Show less" : "Read more"}
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </section>

      {/* Duplicate warning */}
      {duplicateWarning && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="mt-0.5 shrink-0">⚠️</span>
          <span>
            A very similar image already exists ({Math.round(duplicateWarning.score * 100)}% match).{" "}
            <a
              href={`/${locale}/nano-template/${slug}/example/${encodeURIComponent(duplicateWarning.exampleId)}`}
              className="font-semibold underline hover:text-amber-900"
              target="_blank"
              rel="noreferrer"
            >
              View it
            </a>
            {" — or "}
            <button
              type="button"
              className="font-semibold underline hover:text-amber-900 cursor-pointer"
              onClick={dismissAndGenerate}
            >
              dismiss and generate anyway
            </button>
            .
          </span>
        </div>
      )}

      {optionalImageUpload && <ReferenceImageUpload value={referenceImageUrl} onChange={setReferenceImageUrl} onUploadingChange={setUploadingImage} required={false} label="Your image" hint="Describe your character or subject, upload a reference image, or use both." />}

      {/* Action row: generate + copy + share + batch */}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        {requiresImageUpload ? (
          // image-to-image: no inline upload here — send the user to the
          // detail page to upload a reference image and generate.
          <Link
            href={templateGenerateUrl}
            onClick={() => trackAction(tracking, "generate")}
            className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-sm font-bold text-white hover:bg-purple-700 cursor-pointer"
          >
            <Wand2 className="h-4 w-4" />
            {t("generate")}
            <span aria-hidden="true">→</span>
          </Link>
        ) : allowGeneration ? (
          <>
            <button
              onClick={generate}
              disabled={isGenerating || uploadingImage}
              type="button"
              className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-sm font-bold text-white hover:bg-purple-700 disabled:opacity-60 cursor-pointer"
            >
              <Wand2 className="h-4 w-4" />
              {isGenerating ? t("generating") : t("generate")}
              {clientMounted && !user && <span className="ml-1 text-xs opacity-80">🔒</span>}
            </button>
            {clientMounted && user && (
              <span className="text-xs text-neutral-500">{CREDITS_COST} credits</span>
            )}
          </>
        ) : (
          <button
            onClick={handleCopyGenerate}
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-sm font-bold text-white hover:bg-purple-700 cursor-pointer"
          >
            <Wand2 className="h-4 w-4" />
            {copied ? t("copied") : t("generate")}
          </button>
        )}

        <CopyPromptButton
          text={filledPrompt || basePrompt}
          onCopied={() => trackAction(tracking, "copy")}
        />

        <ShareButton
          url={examplePageUrl}
          title={title}
          text={`Check out this Nano Banana example: ${title}`}
          onShared={() => trackAction(tracking, "share")}
        />

        {batchEnabled && (
          <UnifiedActionBar
            tracking={tracking}
            batchDownload={{ enabled: true, templateId }}
          />
        )}
      </div>

      {/* Use-case chips — after the primary action bar so the persona
          nav is a secondary fork, not above the CTA. Filter derives
          from the template's tier-1 topic. Moved to the bottom of the
          example page (see example/[exampleId]/page.tsx). */}

      {/* Generated image result */}
      {generatedImageUrl && (
        <div className="flex flex-col gap-2">
          <CdnImage
            src={generatedImageUrl}
            alt="Generated result"
            className="max-h-[280px] w-auto rounded-2xl border border-neutral-200 object-contain"
          />
          <UnifiedActionBar
            tracking={tracking}
            remix={generatedExampleId ? { enabled: true, href: exampleUrl(generatedExampleId) } : undefined}
            download={{ enabled: true, url: generatedImageUrl }}
            share={{ enabled: true, url: examplePageUrl, title, text: `Check out this Nano Banana example: ${title}` }}
          />
        </div>
      )}
    </div>
  );
}
