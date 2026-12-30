import { expect, it } from "vitest";
import { buildHomeCardPayload } from "../home-card-payload";
import type { NanoInspirationCardType } from "../nano_pure";

const cards: NanoInspirationCardType[] = Array.from({ length: 20 }, (_, i) => ({
  id: String(i), template_id: "test", category: "test", topics: [], language: "en",
  preview_image_urls: ["", "preview-" + i], image_urls: ["full-" + i],
  base_prompt: "unused template text", example_ids: ["example-" + i],
}));

it("preserves montage order and sends only visible prompt fields", () => {
  const prompt = { id: 1, title: "Test", image_url: "thumb", tags: ["unused"] };
  expect(buildHomeCardPayload(cards, [prompt])).toEqual({
    montageImages: cards.slice(0, 18).map(c => c.preview_image_urls[1]),
    fallbackCards: [],
    topRemixPrompts: [{ id: 1, title: "Test", image_url: "thumb" }],
  });
});

it("retains every fallback destination when the remix snapshot is empty", () => {
  const { fallbackCards } = buildHomeCardPayload(cards, []);
  expect(fallbackCards.map(c => c.first_example_id)).toEqual(cards.map(c => c.example_ids?.[0]));
  expect(fallbackCards[0]).not.toHaveProperty("base_prompt");
});
