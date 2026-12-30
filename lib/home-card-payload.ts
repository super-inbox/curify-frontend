import { toTemplateStripCard, type NanoInspirationCardType } from "./nano_pure";

export type HomePrompt = { id: number; title: string; image_url: string };

// Keep template prompts and unused fallback images out of the RSC payload.
export function buildHomeCardPayload(cards: NanoInspirationCardType[], prompts: HomePrompt[]) {
  return {
    montageImages: cards.flatMap(c => c.preview_image_urls ?? c.image_urls ?? [])
      .filter(Boolean).slice(0, 18),
    fallbackCards: prompts.length ? [] : cards.map(toTemplateStripCard),
    topRemixPrompts: prompts.map(({ id, title, image_url }) => ({ id, title, image_url })),
  };
}
