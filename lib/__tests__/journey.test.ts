// @vitest-environment jsdom
import { it,expect,vi,beforeEach } from "vitest";
import { trackEvent } from "@/services/useTracking";
import { submitSearch, landSearch, searchContext, searchEvent, rememberResult, resultSearchId } from "@/lib/journey";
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
