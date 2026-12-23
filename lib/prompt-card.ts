import type { NanoPromptBase } from "@/types/nanoPrompts";

export type PromptCardData = Pick<NanoPromptBase, "id" | "title" | "imageURL" | "tags">;

// Project before crossing the server/client boundary. The open detail page
// still receives its full prompt for copy and generation.
export function toPromptCard({ id, title, imageURL, tags }: NanoPromptBase): PromptCardData {
  return { id, title, imageURL, tags: tags?.slice(0, 2) ?? [] };
}
