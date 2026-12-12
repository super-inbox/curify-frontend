import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import { userAtom, topUpContextAtom, modalAtom } from "@/app/atoms/atoms";
const mocks = vi.hoisted(() => ({ request: vi.fn(), upload: vi.fn(), track: vi.fn(), push: vi.fn() }));
vi.mock("next-intl", () => ({ useLocale: () => "en" }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams("request=consent-1") }));
vi.mock("@/i18n/navigation", () => ({ Link: ({href,children,...rest}: any) => <a href={href} {...rest}>{children}</a>, useRouter: () => ({push:mocks.push}) }));
vi.mock("@/services/packagingMcp", () => ({mcpRequest:mocks.request,trackPackagingMcp:mocks.track}));
vi.mock("@/services/aslMcp", () => ({aslMcpRequest:mocks.request}));
vi.mock("@/services/image", () => ({imageService:{uploadImage:mocks.upload}}));
import PackagingTask from "@/app/[locale]/(static)/tools/mcp/packaging/task/[draftId]/PackagingTask";
import PackagingIntroduction from "@/app/[locale]/(static)/tools/mcp/packaging/PackagingIntroduction";
import McpAuthorize from "@/app/[locale]/(static)/tools/mcp/authorize/McpAuthorize";

const input = {image_path:"images/uploads/7/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.png",w_mm:117,h_mm:114,d_mm:39,angle:"45"};
const quote = () => ({state:"awaiting_confirmation",quote_id:"quote-1",credits:10,available_credits:20,requirements:input,expires_at:new Date(Date.now()+60000).toISOString()});
function setup() {
 const store=createStore(); store.set(userAtom,{user_id:7} as any);
 const r=render(<Provider store={store}><PackagingTask draftId="draft-1" /></Provider>);
 return {...r,store};
}
beforeEach(() => {vi.clearAllMocks();localStorage.clear();localStorage.setItem("access_token","test-web-jwt");
 mocks.request.mockResolvedValue({state:"awaiting_input",requirements:{}});
 mocks.upload.mockResolvedValue({blob_url:input.image_path,image_id:"a"});
});
afterEach(cleanup);

describe("Packaging MCP paid workflow", () => {
 it("does not submit or charge on upload; requires valid dimensions and explicit approval", async () => {
  setup();await screen.findByLabelText(/Dieline image/);
  expect((screen.getByText("Check artwork and get quote") as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText(/Dieline image/),{target:{files:[new File(["png"],"dieline.png",{type:"image/png"})]}});
  await screen.findByText("Dieline uploaded");
  for (const [label,value] of [["Width (mm)","117"],["Height (mm)","114"],["Depth (mm)","39"]])fireEvent.change(screen.getByLabelText(label),{target:{value}});
  mocks.request.mockImplementation((path:string) => Promise.resolve(path.endsWith("/input") ? quote() : path.endsWith("/confirm") ? {project_id:"project-1"} : {state:"QUEUED",project_id:"project-1"}));
  expect(mocks.request.mock.calls.some(([p])=>String(p).endsWith("/confirm"))).toBe(false);
  fireEvent.click(screen.getByText("Check artwork and get quote"));await screen.findByText("Review this quote");
  expect((screen.getByText("Confirm and generate mockup") as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("checkbox"));fireEvent.click(screen.getByText("Confirm and generate mockup"));
  await screen.findByText("Task status");
  const confirms=mocks.request.mock.calls.filter(([p])=>String(p).endsWith("/confirm"));
  expect(confirms).toHaveLength(1);expect(JSON.parse(confirms[0][1].body)).toEqual({quote_id:"quote-1"});
 });
 it("invalidates displayed approval when geometry changes", async () => {
  mocks.request.mockResolvedValue(quote());setup();await screen.findByText("Review this quote");
  fireEvent.click(screen.getByRole("checkbox"));fireEvent.change(screen.getByLabelText("Depth (mm)"),{target:{value:"40"}});
  expect(screen.queryByText("Review this quote")).toBeNull();
  expect(mocks.request.mock.calls.some(([p])=>String(p).endsWith("/confirm"))).toBe(false);
 });
 it("blocks expired quotes and uses the existing top-up context for insufficient eligible credits", async () => {
  mocks.request.mockResolvedValue({...quote(),expires_at:new Date(Date.now()-1000).toISOString()});
  const first=setup();await screen.findByText("Quote expired. Request a fresh quote.");
  expect((screen.getByText("Confirm and generate mockup") as HTMLButtonElement).disabled).toBe(true);first.unmount();
  mocks.request.mockResolvedValue({...quote(),available_credits:0,purchased_only:true});
  const {store}=setup();await screen.findByText("Top up credits");fireEvent.click(screen.getByText("Top up credits"));
  expect(store.get(topUpContextAtom)).toMatchObject({required:10,available:0,surface:"packaging-mcp"});
  expect(store.get(modalAtom)).toBe("topup");
 });
 it("rejects unsupported uploads and invalidates an old approval before calling the image service", async () => {
  mocks.request.mockResolvedValue(quote());setup();await screen.findByText("Review this quote");
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.change(screen.getByLabelText(/Dieline image/),{target:{files:[new File(["pdf"],"dieline.pdf",{type:"application/pdf"})]}});
  await screen.findByText("Choose a PNG, JPEG or WebP under 10 MB.");expect(mocks.upload).not.toHaveBeenCalled();
  expect(screen.queryByText("Review this quote")).toBeNull();
 });
 it("discards a completed upload after the signed-in account changes", async () => {
  let resolve!:(value:any)=>void;mocks.upload.mockReturnValue(new Promise(r=>resolve=r));
  const {store}=setup();await screen.findByLabelText(/Dieline image/);
  fireEvent.change(screen.getByLabelText(/Dieline image/),{target:{files:[new File(["png"],"d.png",{type:"image/png"})]}});
  act(()=>store.set(userAtom,{user_id:8} as any));await act(async()=>resolve({blob_url:input.image_path}));
  expect(screen.queryByText("Dieline uploaded")).toBeNull();
 });
 it("does not advertise a live packaging connection before the server enables it", async () => {
  mocks.request.mockResolvedValue({available:false,credits_per_mockup:10});
  render(<Provider><PackagingIntroduction zh={false}/></Provider>);
  await screen.findByText(/Packaging MCP is not open yet/);expect(screen.queryByText("Copy server URL")).toBeNull();
  expect(screen.getByText(/not a measured 3D model/)).toBeTruthy();
 });
 it("shows exactly the requested OAuth permissions, including read-only packaging consent", async () => {
  mocks.request.mockResolvedValue({client_name:"Test client",redirect_uri:"http://localhost/callback",scope:"packaging:read"});
  const store=createStore();store.set(userAtom,{user_id:7} as any);
  render(<Provider store={store}><McpAuthorize/></Provider>);
  await screen.findByText("Read your packaging tasks and mockup images");
  expect(screen.queryByText("Create packaging mockup drafts")).toBeNull();
  expect(screen.queryByText("Read your ASL tasks and subtitles")).toBeNull();
 });
});
