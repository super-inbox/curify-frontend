// @vitest-environment jsdom
import { it,expect,vi,beforeEach } from "vitest";
import { trackEvent } from "@/services/useTracking";
import { submitSearch, landSearch, searchContext, searchEvent, rememberResult, resultSearchId, directTemplateAttribution } from "@/lib/journey";
vi.mock("@/services/useTracking",()=>({trackEvent:vi.fn(),getSessionId:()=>"session"}));
beforeEach(()=>{sessionStorage.clear();vi.clearAllMocks()});
it("links submission across navigation and rotates IDs even for identical queries",()=>{
  const first=submitSearch("Cats","typed");
  expect(first).toBeTruthy();
  expect(landSearch("cats")).toBe(first);
  expect(searchContext("regular").search_id).toBe(searchContext().search_id);
  searchEvent("search_generate_clicked",{count:2});
  expect(trackEvent).toHaveBeenLastCalledWith(expect.objectContaining({actionType:"view",eventMetadata:expect.objectContaining({count:2,search_id:first,search_mode:"agentic"})}));
  expect(JSON.stringify(vi.mocked(trackEvent).mock.calls)).not.toContain("Cats");
  expect(submitSearch("cats","typed")).not.toBe(first);
});
it("doesn't inherit another query or unrelated destination",()=>{
  const first=submitSearch("Cats","typed");
  const second=landSearch("maps");
  expect(second).not.toBe(first);
  rememberResult("/elsewhere");
  expect(resultSearchId()).toBeUndefined();
  rememberResult(location.pathname);
  expect(resultSearchId()).toBe(second);
});

it("keeps a search identity and learning-card settings through the template-to-Workspace handoff",async()=>{
 const {openWorkspaceStudio}=await import("@/lib/workspaceStudio");
 const id=landSearch("English Chinese weather cards");
 rememberResult(location.pathname);
 openWorkspaceStudio("en",{mode:"execute",source:"template:learning",title:"Weather",tasks:[{id:"task",kind:"template",title:"Weather cards",templateId:"template-vocabulary",params:{topic_name:"weather",language_pair:"en-zh"},status:"ready"}]});
 const key=Object.keys(sessionStorage).find(k=>k.startsWith("curify-studio-handoff:"));
 expect(key).toBeTruthy();
 expect(JSON.parse(sessionStorage.getItem(key!)!)).toMatchObject({searchId:id,tasks:[{params:{topic_name:"weather",language_pair:"en-zh"}}]});
});

it("attributes direct text-template submissions to the originating search",()=>{
 const id=landSearch("English Chinese weather vocabulary cards");rememberResult(location.pathname);
 expect(directTemplateAttribution()).toMatchObject({entry_source:"search",search_id:id,search_mode:"regular",session_id:"session"});
 rememberResult("/unrelated");
 expect(directTemplateAttribution()).toMatchObject({entry_source:"template"});
 expect(directTemplateAttribution().search_id).toBeUndefined();
});

it("retains search attribution across the English canonical redirect without crossing languages",()=>{
 window.history.replaceState({},"","/nano-template/vocabulary");
 const id=landSearch("bilingual weather cards");rememberResult("/en/nano-template/vocabulary");
 expect(resultSearchId()).toBe(id);expect(directTemplateAttribution()).toMatchObject({entry_source:"search",search_id:id});
 rememberResult("/zh/nano-template/vocabulary");expect(resultSearchId()).toBeUndefined();
 rememberResult("/en/nano-template/another-template");expect(resultSearchId()).toBeUndefined();
 window.history.replaceState({},"","/");
});
