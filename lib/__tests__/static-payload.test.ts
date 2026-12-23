import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { routing } from "@/i18n/routing";
import { staticMessages, pickClientMessages, NON_BLOG_CLIENT_NAMESPACES } from "@/lib/client-messages";
import { toPromptCard } from "@/lib/prompt-card";
import { nanoPromptsService } from "@/services/nanoPrompts";
import { apiClient } from "@/services/api";

describe("static page payload", () => {
  it.each(routing.locales)("preserves shared UI and restores route messages in %s", locale => {
    const source = Object.assign({}, ...["common", "home", "topics", "pricing", "blog"].map(file =>
      JSON.parse(readFileSync(`messages/${locale}/${file}.json`, "utf8"))));
    const before = pickClientMessages(source, NON_BLOG_CLIENT_NAMESPACES);
    const shared = staticMessages(source);
    for (const key of ["header", "footer", "signDrawer", "emailDrawer", "userDropdown", "topUpModal",
      "transactionHistory", "entryBar", "topics", "actionButtons", "nanoGallery", "nanoTemplate", "home", "contact"]) {
      expect(shared[key]).toBeDefined();
      expect(shared[key]).toEqual(before[key]);
    }
    expect(shared).not.toHaveProperty("blog");
    expect(staticMessages(source, "topics")).toEqual({blog: before.blog});
    expect({...shared, ...staticMessages(source, "tools")}).toEqual(before);
    expect(JSON.stringify(shared).length).toBeLessThan(JSON.stringify(before).length * 0.65);
  });

  it("sends only the rendered card fields without changing the full record", () => {
    const full = {id: 20, title: "Test", imageURL: "/image", prompt: "original", description: "text", tags: ["a","b","c"]};
    expect(toPromptCard(full)).toEqual({id: 20, title: "Test", imageURL: "/image", tags: ["a","b"]});
    expect(full.tags).toHaveLength(3);
    expect(full.prompt).toBe("original");
  });

  it("keeps other tag consumers on daily refresh and preserves invalidation tags", async () => {
    const request = vi.spyOn(apiClient, "request").mockResolvedValue({data: []});
    try {
      await nanoPromptsService.getNanoPromptsByTag("fashion", {limit: 30, revalidate: 604800});
      await nanoPromptsService.getNanoPromptsByTag("fashion", {limit: 30});
      expect(request.mock.calls.map(([,options]) => options?.next?.revalidate)).toEqual([604800,86400]);
      expect(request.mock.calls[0][1]?.next?.tags).toContain("nano_prompts:tag:fashion");
    } finally {
      request.mockRestore();
    }
  });
});
