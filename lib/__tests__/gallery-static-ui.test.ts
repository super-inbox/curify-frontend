// @vitest-environment jsdom
import React, { createElement as el } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import RouteMessages from "@/app/[locale]/(static)/RouteMessages";
import PromptCard from "@/app/[locale]/(static)/nano-banana-pro-prompts/PromptCard";
import { toPromptCard } from "@/lib/prompt-card";

const login = vi.hoisted(() => vi.fn());
vi.mock("@/services/useAuthContinuation", () => ({ useAuthContinuation: () => login }));
vi.mock("@/services/useTracking", () => ({
  useTracking: () => ({trackAction: vi.fn()}), useClickTracking: () => vi.fn(),
}));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
vi.mock("@/app/[locale]/_components/CdnImage", () => ({ default: () => null }));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it("keeps shared and child translations on nested routes", () => {
  vi.stubGlobal("React", React);
  function Labels() {
    const t = useTranslations();
    return el("span", null, t("header.title"), t("blog.readMore"));
  }
  render(el(NextIntlClientProvider, {locale: "zh", messages: {header: {title:"首页"}}, children:
    el(RouteMessages, {extra: {blog: {readMore:"阅读"}}, children: el(Labels)})}));
  expect(screen.getByText("首页阅读")).toBeTruthy();
});

it("keeps preview, navigation, sign-in to save and sharing on compact cards", () => {
  vi.stubGlobal("React", React);
  const prompt = toPromptCard({id:123,title:"Art",imageURL:"/images/art.jpg",tags:["one","two","three"],prompt:"full",description:"desc"});
  const {container} = render(el(NextIntlClientProvider, {locale:"zh", messages:{}, children:el(PromptCard,{prompt})}));
  expect(screen.getByText("Art").closest("a")!.getAttribute("href")).toBe("/nano-banana-pro-prompts/123");
  expect(JSON.parse(container.querySelector("[data-browse-preview]")!.getAttribute("data-browse-preview")!).detailHref)
    .toBe("/zh/nano-banana-pro-prompts/123");
  fireEvent.click(screen.getByRole("button", {name:"收藏"}));
  expect(login).toHaveBeenCalledWith("gallery-save",expect.any(Function));
  fireEvent.click(screen.getByRole("button", {name:"Share"}));
  expect(screen.getByRole("button", {name:"Copy link"})).toBeTruthy();
});
