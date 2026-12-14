import {journey, resultSearchId, searchContext} from "./journey";
import type { SearchGenerationDirection } from "./searchGenerationPlan";

import type { DesignEntry } from "./designEntry";
import type { ProductVideoRequest } from "@/services/productVideo";
export type StudioTask = {
  parentProjectId?: string;
  id: string;
  kind: "template" | "freeform" | "web" | "video";
  video?: ProductVideoRequest;
  title: string;
  templateId?: string;
  params?: Record<string, string>;
  prompt?: string;
  sourcePromptId?: string;
  preview?: string;
  reference?: string;
  direction?: SearchGenerationDirection;
  requiresImage?: boolean;
  status: "ready" | "running" | "completed" | "failed";
  projectId?: string;
  result?: string;
  error?: string;
};
export type StudioDraft = {
  searchId?: string;
  mode: "prepare" | "execute";
  entry?: DesignEntry;
  subject?: string;
  title: string;
  source: string;
  tasks: StudioTask[];
};
export function taskFromDirection(d: SearchGenerationDirection): StudioTask {
  return {
    id: crypto.randomUUID(),
    kind: d.kind === "web_reference" ? "web" : "template",
    title: d.title,
    templateId: d.template_id,
    params: { ...d.params },
    prompt: d.prompt,
    preview: d.og_image,
    direction: d,
    requiresImage: d.input_pending,
    status: "ready",
  };
}
export function openWorkspaceStudio(locale: string, draft: StudioDraft) {
  const id = crypto.randomUUID();
  const searchId = draft.source === "search" ? searchContext().search_id : draft.entry ? undefined : resultSearchId();
  draft = {...draft, searchId};
  try {
    sessionStorage.setItem(`curify-studio-handoff:${id}`, JSON.stringify(draft));
  } catch {
    window.alert("Could not preserve your settings. Please free browser storage and retry.");
    return;
  }
  if(searchId) journey("search_handoff",{entry_source:"search", search_id:searchId,
    search_mode:draft.source==="search"?"agentic":"regular",agent_session_id:id},{count:draft.tasks.length});
  window.location.assign(`${locale === "en" ? "" : "/" + locale}/workspace?view=studio&draft=${id}`);
}

/** A confirmation belongs to a single turn, including when resuming after sign-in. */
export function confirmedTasks(messages: {tasks?: StudioTask[]}[]) {
  return messages.at(-1)?.tasks?.filter(task => task.status === "ready" && !task.projectId) ?? [];
}
