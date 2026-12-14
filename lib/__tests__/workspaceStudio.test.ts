import { beforeEach, expect, it, vi } from "vitest";
import { executeStudioTask } from "@/services/workspaceStudio";
import { nanoGenerateService } from "@/services/nanoGenerate";
import { freeformGenerateService } from "@/services/freeformGenerate";
import { pollNanoResult } from "@/services/pollNanoResult";
import type { SearchGenerationDirection } from "@/lib/searchGenerationPlan";
import type { StudioTask } from "@/lib/workspaceStudio";
vi.mock("@/services/productVideo", () => ({ productVideoService: { generateFromAgent: vi.fn() } }));
vi.mock("@/services/nanoGenerate", () => ({ nanoGenerateService: { generate: vi.fn() } }));
vi.mock("@/services/freeformGenerate", () => ({ freeformGenerateService: { generate: vi.fn() } }));
vi.mock("@/services/pollNanoResult", () => ({ pollNanoResult: vi.fn() }));
vi.mock("@/services/searchGenerationBatch", () => ({ startReferenceGeneration: vi.fn() }));
vi.mock("@/services/searchOwnMaterial", () => ({ generateWithOwnMaterial: vi.fn() }));
const task: StudioTask = {
  id: "test",
  kind: "template",
  title: "Map",
  templateId: "template-travel",
  params: { destination: "Kyoto" },
  status: "ready",
};
beforeEach(() => vi.resetAllMocks());
it("resumes an accepted task without submitting or charging again", async () => {
  vi.mocked(pollNanoResult).mockResolvedValue("result");
  await expect(executeStudioTask({ ...task, projectId: "accepted" }, "en", undefined, vi.fn())).resolves.toBe(
    "result",
  );
  expect(nanoGenerateService.generate).not.toHaveBeenCalled();
  expect(pollNanoResult).toHaveBeenCalledWith("accepted");
});
it("preserves template settings and shared image and records acceptance before polling", async () => {
  const accepted = vi.fn();
  vi.mocked(nanoGenerateService.generate).mockResolvedValue({ success: true, project_id: "new" });
  vi.mocked(pollNanoResult).mockImplementation(async () => {
    expect(accepted).toHaveBeenCalledWith("new");
    return "result";
  });
  await executeStudioTask(task, "en", "https://example.com/subject.jpg", accepted);
  expect(nanoGenerateService.generate).toHaveBeenCalledWith(
    expect.objectContaining({
      params: { destination: "Kyoto" },
      reference_image_url: "https://example.com/subject.jpg",
    }),
    { locale: "en" },
  );
});
it("blocks a required image before any submission", async () => {
  await expect(executeStudioTask({ ...task, requiresImage: true }, "en", undefined, vi.fn())).rejects.toThrow(
    "Upload",
  );
  expect(nanoGenerateService.generate).not.toHaveBeenCalled();
});
it("preserves gallery prompt attribution and reference", async () => {
  vi.mocked(freeformGenerateService.generate).mockResolvedValue({ success: true, project_id: "gallery" });
  vi.mocked(pollNanoResult).mockResolvedValue("result");
  await executeStudioTask(
    {
      id: "g",
      title: "Gallery",
      kind: "freeform",
      prompt: "Make a map",
      sourcePromptId: "4316",
      reference: "https://example.com/ref.jpg",
      status: "ready",
    },
    "en",
    undefined,
    vi.fn(),
  );
  expect(freeformGenerateService.generate).toHaveBeenCalledWith({
    prompt: "Make a map",
    source_prompt_id: "4316",
    reference_image_url: "https://example.com/ref.jpg",
  });
});

it("preserves every selected search direction in order", async () => {
  const { taskFromDirection } = await import("@/lib/workspaceStudio");
  const directions: SearchGenerationDirection[] = [
    {
      template_id: "template-travel",
      title: "Travel",
      params: { destination: "Kyoto" },
      confidence: 1,
      reason: "map",
    },
    {
      template_id: "template-vocabulary",
      title: "Words",
      params: { topic_name: "Volcano" },
      confidence: 1,
      reason: "words",
    },
  ];
  const tasks = directions.map(taskFromDirection);
  expect(tasks.map((t) => t.templateId)).toEqual(["template-travel", "template-vocabulary"]);
  expect(tasks.map((t) => t.params)).toEqual([{ destination: "Kyoto" }, { topic_name: "Volcano" }]);
  expect(new Set(tasks.map((t) => t.id)).size).toBe(2);
});

import { designTask, initialChoice, priceFor } from "@/lib/designEntry";
import { productVideoService } from "@/services/productVideo";
it("asks only for ambiguous product requests and never creates an incomplete video", () => {
  expect(initialChoice("product", "", true)).toBeUndefined();
  expect(initialChoice("product", "商品视频", true)).toBe(1);
  expect(initialChoice("product", "product photo", true)).toBe(0);
  expect(designTask({ domain: "product", choice: 1, brief: "" }, "image", false)).toBeNull();
  expect(designTask({ domain: "product", choice: 1, name: "Tea", brief: "" }, undefined, false)).toBeNull();
});
it("dispatches the video once, preserves the accepted id and charges only new jobs", async () => {
  const video = designTask(
    { domain: "product", choice: 1, brief: "", name: "Tea", features: "Fresh", orientation: "landscape" },
    "images/uploads/1/tea.jpg",
    false,
  )!;
  expect(priceFor([video, task])).toBe(35);
  vi.mocked(productVideoService.generateFromAgent).mockResolvedValue({ success: true, project_id: "mp4" });
  vi.mocked(pollNanoResult).mockResolvedValue("movie");
  await executeStudioTask(video, "en", undefined, (id) => {
    video.projectId = id;
  });
  expect(productVideoService.generateFromAgent).toHaveBeenCalledWith({
    image_urls: ["images/uploads/1/tea.jpg"],
    product_name: "Tea",
    features: ["Fresh"],
    orientation: "landscape",
  });
  expect(priceFor([video])).toBe(0);
  await executeStudioTask(video, "en", undefined, vi.fn());
  expect(productVideoService.generateFromAgent).toHaveBeenCalledTimes(1);
  expect(nanoGenerateService.generate).not.toHaveBeenCalled();
});

import { confirmedTasks } from "@/lib/workspaceStudio";
it("auto-starts only unsubmitted work in the confirmed turn",()=>{
  const edit:StudioTask={...task,id:"shirt",kind:"freeform",reference:"sticker.png"};
  expect(confirmedTasks([{tasks:[task,{...task,status:"failed"}]}, {tasks:[edit,{...task,projectId:"paid"}]}])).toEqual([edit]);
  expect(confirmedTasks([{tasks:[task]},{}])).toEqual([]);
});

it("sends independent task attribution and never resubmits accepted projects", async()=>{
  const attribution={entry_source:"search" as const,search_id:"search1",agent_session_id:"studio1",turn_id:"turn1",task_id:task.id};
  vi.mocked(nanoGenerateService.generate).mockResolvedValue({success:true,project_id:"p1",signed_url:"image"});
  const accepted=vi.fn();
  await executeStudioTask(task,"en",undefined,accepted,attribution);
  expect(nanoGenerateService.generate).toHaveBeenCalledWith(expect.objectContaining({attribution}),{locale:"en"});
  expect(accepted).toHaveBeenCalledWith("p1");
  await executeStudioTask({...task,projectId:"p1"},"en",undefined,accepted,attribution);
  expect(nanoGenerateService.generate).toHaveBeenCalledTimes(1);
});
