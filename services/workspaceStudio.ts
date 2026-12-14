import type { StudioTask } from "@/lib/workspaceStudio";
import { nanoGenerateService } from "./nanoGenerate";
import { freeformGenerateService } from "./freeformGenerate";
import { startReferenceGeneration } from "./searchGenerationBatch";
import { generateWithOwnMaterial } from "./searchOwnMaterial";
import { pollNanoResult } from "./pollNanoResult";
import { productVideoService } from "./productVideo";
import { IMAGE_GENERATION_CREDITS } from "@/lib/pricing";

export async function executeStudioTask(
  task: StudioTask,
  locale: string,
  subject: string | undefined,
  onAccepted: (id: string) => void,
  attribution?: import("@/lib/journey").Attribution,
) {
  // A persisted accepted project is polled, never submitted a second time.
  if (task.kind === "video") {
    let projectId = task.projectId;
    if (!projectId) {
      if (!task.video?.product_name.trim() || !task.video.image_urls.length)
        throw Error("Add a product name and photo.");
      const response = await productVideoService.generateFromAgent({...task.video,attribution});
      if (!response.success || !response.project_id)
        throw Error(response.message || "Could not start product video.");
      projectId = response.project_id;
      onAccepted(projectId);
    }
    return pollNanoResult(projectId, { maxMs: 900000, intervalMs: 5000 });
  }
  if (task.projectId) return pollNanoResult(task.projectId);
  const reference = task.reference || subject;
  if (task.requiresImage && !reference) throw Error("Upload your subject image first.");
  const response =
    task.kind === "template"
      ? await nanoGenerateService.generate(
          {
            attribution, template_id: task.templateId!,
            params: task.params || {},
            example_id: `${task.templateId}-studio-${task.id}`,
            ...(reference ? { reference_image_url: reference } : {}),
          },
          { locale },
        )
      : task.kind === "web"
        ? reference
          ? await generateWithOwnMaterial({
              attribution, direction: task.direction!,
              subject: reference,
              params: {},
              brief: task.prompt || task.title,
              styleParts: ["composition", "lighting", "colour palette"],
              locale,
              requiresImage: true,
              quotedCredits: IMAGE_GENERATION_CREDITS,
            })
          : await startReferenceGeneration(task.direction!, attribution)
        : await freeformGenerateService.generate({
            attribution, prompt: task.prompt!,
            reference_image_url: reference,
            source_prompt_id: task.sourcePromptId,
          });
  if (!response.success) throw Error(response.message || "Generation failed.");
  if (response.project_id) onAccepted(response.project_id);
  if ("signed_url" in response && typeof response.signed_url === "string") return response.signed_url;
  if (!response.project_id) throw Error("No project ID returned.");
  return pollNanoResult(response.project_id);
}
