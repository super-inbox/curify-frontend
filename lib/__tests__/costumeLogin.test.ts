// @vitest-environment jsdom
import React from "react";
import { afterEach,beforeEach,expect,it,vi } from "vitest";
import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {apiClient,ApiError} from "@/services/api";
import {costumeTryonService} from "@/services/costumeTryon";
import CostumeTryonGenerate from "@/app/[locale]/_components/CostumeTryonGenerate";
const state=vi.hoisted(()=>({account:0,drawer:vi.fn()}));
vi.mock("@/app/atoms/atoms",()=>({clientMountedAtom:"mounted",userAtom:"user",drawerAtom:"drawer"}));
vi.mock("jotai",()=>({useAtomValue:(name:string)=>name==="mounted" || (state.account?{user_id:state.account}:null),useSetAtom:()=>state.drawer}));
vi.mock("@/services/api",()=>({apiClient:{request:vi.fn()},ApiError:class extends Error{constructor(public status:number,body:string){super(body);}}}));
vi.mock("@/services/browseExperiment",()=>({trackBrowseProject:vi.fn()}));
vi.mock("@/services/useTracking",()=>({useTracking:()=>({track:vi.fn()})}));
vi.mock("@/services/funnelEvents",()=>({trackFirstGeneration:vi.fn()}));
vi.mock("@/app/[locale]/_components/CdnVideo",()=>({default:()=>null}));
vi.mock("next-intl",()=>({useTranslations:()=>(key:string)=>key}));
vi.mock("@/i18n/navigation",()=>({Link:"a"}));
beforeEach(()=>{vi.stubGlobal("React",React);state.account=0;});
afterEach(()=>{cleanup();vi.clearAllMocks();vi.unstubAllGlobals();});
it("requires login before exposing file selection, with no request or email form",()=>{
 const {container,rerender}=render(React.createElement(CostumeTryonGenerate));
 expect(container.querySelector("input")).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:"signIn"}));expect(state.drawer).toHaveBeenCalledWith("signin");
 expect(apiClient.request).not.toHaveBeenCalled();
 state.account=17;rerender(React.createElement(CostumeTryonGenerate));
 expect(container.querySelector("input[type=file]")).toBeTruthy();expect(container.querySelector("input[type=email]")).toBeNull();
});
it("sends only the photo and styling and polls the account project",async()=>{
 const request=vi.mocked(apiClient.request);
 request.mockResolvedValueOnce({project_id:"costume_123"}).mockResolvedValueOnce({data:{status:"COMPLETED",result_url:"ready"}});
 const {project_id}=await costumeTryonService.generate({file:new File(["photo"],"x.jpg"),gender:"male"});
 expect(Array.from((request.mock.calls[0][1]?.body as FormData).keys()).sort()).toEqual(["file","gender"]);
 expect(await costumeTryonService.pollResult(project_id!)).toBe("ready");
 expect(request.mock.calls[1][0]).toBe("/projects/costume_123/status");
});
it("stops polling on account mismatch",async()=>{vi.mocked(apiClient.request).mockRejectedValueOnce(new ApiError(404,"missing"));await expect(costumeTryonService.pollResult("costume_123")).rejects.toThrow("Sign in");expect(apiClient.request).toHaveBeenCalledTimes(1);});
