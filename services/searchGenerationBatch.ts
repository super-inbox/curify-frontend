import { freeformGenerateService } from "./freeformGenerate";
import { imageService } from "./image";
import { navigateToAwaitingCredits } from "@/lib/awaitingCredits";
import { buildExampleId } from "@/lib/nano_pure";
import type { SearchGenerationDirection } from "@/lib/searchGenerationPlan";
import {
  nanoGenerateService,
  type NanoGenerateRequest,
  type NanoGenerateResponse,
} from "@/services/nanoGenerate";
import {
  NanoGenerationError,
  isAuthenticationError,
  pollNanoResult,
} from "@/services/pollNanoResult";

export type SearchGenerationStatus =
  | "pending"
  | "generating"
  | "completed"
  | "failed"
  | "stopped";

export type SearchGenerationBatchItem = SearchGenerationDirection & {
  status: SearchGenerationStatus;
  projectId?: string;
  resultUrl?: string;
  error?: string;
};

type BatchDependencies = {
  startReference?: (direction: SearchGenerationDirection) => Promise<NanoGenerateResponse>;
  start: (
    request: NanoGenerateRequest,
    locale: string,
  ) => Promise<NanoGenerateResponse>;
  poll: (projectId: string) => Promise<string>;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Generation failed.";
}

export function isFatalSearchGenerationError(error: unknown): boolean {
  return (
    isAuthenticationError(error) ||
    /insufficient.*credit|not enough credit|credit balance/i.test(
      errorMessage(error),
    )
  );
}

function uniqueExampleId(
  direction: SearchGenerationDirection,
  batchId: string,
  index: number,
): string {
  const base = buildExampleId(direction.template_id, direction.params).slice(
    0,
    160,
  );
  return `${base}-search-${batchId}-${index + 1}`;
}

export async function importSearchReference(direction: SearchGenerationDirection): Promise<string> {
  if (!direction.reference_image_url?.startsWith('/api/search-reference-image?token=')) throw new Error('Reference is unavailable. Refresh search and try again.');
  // Import verified bytes through the existing authenticated upload route. The
  // generation backend receives our stored asset, never an arbitrary web URL.
  const response = await fetch(direction.reference_image_url, {signal: AbortSignal.timeout(25_000)});
  if (!response.ok) throw new Error('Reference expired or unavailable. Refresh search and try again.');
  const blob = await response.blob();
  const uploaded = await imageService.uploadImage(new File([blob], 'search-reference.jpg', {type:'image/jpeg'}));
  return uploaded.blob_url;
}

export async function startReferenceGeneration(direction: SearchGenerationDirection, attribution?: import("@/lib/journey").Attribution): Promise<NanoGenerateResponse> {
  if (!direction.prompt) throw new Error('Reference prompt unavailable.');
  const reference = await importSearchReference(direction);
  return freeformGenerateService.generate({attribution,prompt:direction.prompt, reference_image_url:reference, source_prompt_id:direction.template_id});
}

export async function runSearchGenerationBatch(
  directions: SearchGenerationDirection[],
  options: {
    locale: string;
    onUpdate?: (index: number, item: SearchGenerationBatchItem) => void;
    batchId?: string;
  },
  dependencies: BatchDependencies = {
    start: (request, locale) =>
      nanoGenerateService.generate(request, { locale }),
    poll: pollNanoResult,
  },
): Promise<SearchGenerationBatchItem[]> {
  const batchId =
    options.batchId ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const items: SearchGenerationBatchItem[] = directions.map((direction) => ({
    ...direction,
    params: { ...direction.params },
    status: "pending",
  }));
  const update = (index: number, patch: Partial<SearchGenerationBatchItem>) => {
    items[index] = { ...items[index], ...patch };
    options.onUpdate?.(index, { ...items[index] });
  };

  for (let index = 0; index < items.length; index += 1) {
    const direction = items[index];
    update(index, { status: "generating", error: undefined });
    try {
      if (direction.input_pending) throw new Error("Upload a subject image before generating this template.");
      const response = direction.kind === "web_reference"
        ? await (dependencies.startReference ?? startReferenceGeneration)(direction)
        : await dependencies.start(
        {
          template_id: direction.template_id,
          params: direction.params,
          example_id: uniqueExampleId(direction, batchId, index),
        },
        options.locale,
      );
      if (!response.success) {
        throw new NanoGenerationError(
          response.message || "Generation failed. Please try again.",
        );
      }
      let resultUrl = response.signed_url;
      if (!resultUrl) {
        if (!response.project_id) {
          throw new NanoGenerationError(
            response.message || "Generation did not return a project.",
          );
        }
        update(index, { projectId: response.project_id });
        resultUrl = await dependencies.poll(response.project_id);
      }
      update(index, {
        status: "completed",
        projectId: response.project_id,
        resultUrl,
      });
    } catch (error) {
      if (navigateToAwaitingCredits(error)) return items;
      update(index, { status: "failed", error: errorMessage(error) });
      if (!isFatalSearchGenerationError(error)) continue;
      for (let remaining = index + 1; remaining < items.length; remaining += 1) {
        update(remaining, {
          status: "stopped",
          error: "Stopped because authentication or credits need attention.",
        });
      }
      break;
    }
  }

  return items;
}
