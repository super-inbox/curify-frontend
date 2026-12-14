import type { SearchGenerationDirection } from './searchGenerationPlan';

// Local preview only. Production keeps the existing entry points.
export const workspaceStudioEnabled = process.env.NODE_ENV === 'development';
export type StudioTask = {
  id: string; kind: 'template' | 'freeform' | 'web'; title: string;
  templateId?: string; params?: Record<string,string>; prompt?: string;
  sourcePromptId?: string; preview?: string; reference?: string;
  direction?: SearchGenerationDirection; requiresImage?: boolean;
  status: 'ready' | 'running' | 'completed' | 'failed';
  projectId?: string; result?: string; error?: string;
};
export type StudioDraft = { title: string; source: string; tasks: StudioTask[] };
export function taskFromDirection(d: SearchGenerationDirection): StudioTask {
  return {id:crypto.randomUUID(),kind:d.kind==='web_reference'?'web':'template',title:d.title,
    templateId:d.template_id,params:{...d.params},prompt:d.prompt,preview:d.og_image,
    direction:d,requiresImage:d.input_pending,status:'ready'};
}
export function openWorkspaceStudio(locale:string,draft:StudioDraft) {
  const id=crypto.randomUUID();
  try { sessionStorage.setItem(`curify-studio-handoff:${id}`,JSON.stringify(draft)); }
  catch { window.alert('Could not preserve your settings. Please free browser storage and retry.'); return; }
  window.location.assign(`/${locale}/workspace?draft=${id}`);
}
