import { getSessionId, trackEvent } from "@/services/useTracking";

export type Attribution = {
  entry_source: "search" | "template" | "gallery" | "shortcut" | "workflow" | "workspace";
  session_id?: string;
  search_id?: string;
  search_mode?: "regular" | "agentic";
  agent_session_id?: string;
  workflow_domain?: string;
  turn_id?: string;
  task_id?: string;
  parent_project_id?: string;
};

type Details = { reason?: string; rank?: number; result_id?:string; kind?: string; count?: number; elapsed_ms?: number; has_material?: boolean; project_id?: string };
export function journey(event_name: string, context: Attribution, details: Details = {}) {
  try {
    trackEvent({ contentId: "journey:" + event_name, contentType: "menu_link", actionType: "view",
      eventMetadata: { ...context, ...details, event_name, event_id: crypto.randomUUID() } });
  } catch { /* analytics must never interrupt a handoff */ }
}

export function sessionId() {
  try { return getSessionId() || undefined; } catch { return undefined; }
}

type Visit = {query:string; id:string; started:number; submitted:boolean};
let visit: Visit | undefined;
const pendingKey = "curify-search-submit-v1";
const linkKey = "curify-search-link-v1";
const normalize = (q:string) => q.trim().toLowerCase();

export function submitSearch(query:string, kind:string) {
  try {
    visit = {query:normalize(query), id:crypto.randomUUID(), started:Date.now(), submitted:true};
    journey("search_submitted", {entry_source:"search", search_id:visit.id}, {kind});
    sessionStorage.setItem(pendingKey, JSON.stringify(visit));
  } catch { /* Private browsing */ }
  return visit?.id;
}

// Consume a submission once. A direct landing never fabricates a search action.
export function landSearch(query:string) {
  const q = normalize(query);
  let pending = visit?.submitted ? visit : undefined;
  try {
    pending ??= JSON.parse(sessionStorage.getItem(pendingKey) || "null");
    sessionStorage.removeItem(pendingKey);
  } catch { /* Same-document navigation still works. */ }
  const matched = pending && pending.query === q && Date.now()-pending.started < 60000;
  visit = matched && pending ? {...pending, submitted:false} :
    {query:q, id:crypto.randomUUID(), started:Date.now(), submitted:false};
  journey("search_landed", {entry_source:"search", search_id:visit.id}, {kind:matched?"submitted":"direct"});
  return visit.id;
}

export function searchContext(mode: "regular"|"agentic"="agentic"):Attribution {
  return {entry_source:"search",search_id:visit?.id,search_mode:mode};
}

export function searchEvent(name:string, details:Details={}, mode:"regular"|"agentic"="agentic") {
  if(details.result_id && !/^[a-zA-Z0-9_-]{1,100}$/.test(details.result_id))
    details={...details,result_id:undefined};
  journey(name,searchContext(mode),{...details,elapsed_ms:visit?Math.min(86400000,Math.max(0,Date.now()-visit.started)):undefined});
}

// English links can redirect from /en/... to the unprefixed canonical URL.
const resultPath = (path:string) => path.replace(/^\/en(?=\/|$)/, "") || "/";

export function rememberResult(path:string) {
  try {
    sessionStorage.setItem(linkKey,JSON.stringify({path:resultPath(path),id:visit?.id,at:Date.now()}));
  } catch { /* best effort */ }
}

export function resultSearchId() {
  try {
    const link = JSON.parse(sessionStorage.getItem(linkKey) || "null");
    if(typeof link?.path==="string" && resultPath(link.path)===resultPath(location.pathname) && Date.now()-link.at<1800000) return link.id as string;
  } catch { /* Do not infer a link from session alone. */ }
}

/** Text-only template forms submit directly, without the Workspace handoff. */
export function directTemplateAttribution(): Attribution {
  const search_id = resultSearchId();
  return {entry_source:search_id ? "search" : "template",session_id:sessionId(),task_id:crypto.randomUUID(),
    ...(search_id ? {search_id,search_mode:"regular" as const} : {})};
}
