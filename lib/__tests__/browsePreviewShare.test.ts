import { describe, expect, it } from "vitest";
import { createPreviewShare, readPreviewShareVisit } from "../browsePreviewShare";
import { SITE_URL } from "../constants";

const id = "83600d39-924e-4d06-9ecb-3393c566f666";

describe("public preview share URLs", () => {
  it("shares only the exact public example and removes the original query and hash", () => {
    const share = createPreviewShare("/en/nano-template/travel/example/beijing?draft=private#reproduce", id);
    expect(share?.url).toBe(`${SITE_URL}/nano-template/travel/example/beijing?utm_source=browse-preview&utm_medium=share&utm_content=${id}`);
    const url = new URL(share!.url);
    expect(readPreviewShareVisit(url.pathname, url.search)).toBe(id);
  });

  it("keeps non-English paths and rejects non-image destinations", () => {
    expect(createPreviewShare("/zh/nano-banana-pro-prompts/123", id)?.url).toContain("/zh/nano-banana-pro-prompts/123?");
    for (const href of ["/nano-template/travel", "/workspace", "//other.example/nano-banana-pro-prompts/123", "https://other.example/image"]) {
      expect(createPreviewShare(href, id)).toBeNull();
    }
  });

  it("ignores other campaigns and malformed link IDs", () => {
    expect(readPreviewShareVisit("/nano-banana-pro-prompts/123", `?utm_source=pinterest&utm_medium=share&utm_content=${id}`)).toBeNull();
    expect(readPreviewShareVisit("/nano-banana-pro-prompts/123", "?utm_source=browse-preview&utm_medium=share&utm_content=invalid")).toBeNull();
  });
});
