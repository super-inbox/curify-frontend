import React from "react";
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next-intl", () => ({ useLocale: () => "en" }));
vi.mock("@/i18n/navigation", () => ({
  usePathname: () => "/tools/mcp",
  Link: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) =>
    <a href={href} {...props}>{children}</a>,
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/services/aslMcp", () => ({ aslMcpRequest: vi.fn(), trackAslMcp: vi.fn() }));
import ToolsNavigation from "@/app/[locale]/(static)/tools/ToolsNavigation";
import McpIntroduction from "@/app/[locale]/(static)/tools/mcp/McpIntroduction";

describe("ASL MCP entry", () => {
  it("provides real tools links and marks MCP active", () => {
    const html = renderToStaticMarkup(<ToolsNavigation />);
    expect(html).toContain('href="/tools"');
    expect(html).toContain('href="/tools/mcp"');
    expect(html).toContain('aria-current="page"');
  });
  it("explains the English pilot without advertising an unverified live connection", () => {
    const html = renderToStaticMarkup(<McpIntroduction zh={false} />);
    expect(html).toContain("Translate ASL videos in Claude and Codex");
    expect(html).toContain("The connector is not open yet");
    expect(html).toContain("Review the English draft");
    expect(html).not.toContain("Copy URL");
  });
  it("includes Chinese capability, credits and draft copy", () => {
    const html = renderToStaticMarkup(<McpIntroduction zh />);
    expect(html).toContain("在 Claude 和 Codex 中翻译 ASL 视频");
    expect(html).toContain("积分");
    expect(html).toContain("审阅英文草稿");
  });
});
