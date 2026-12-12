/** Core inputs only; advanced values remain in the submitted parameter map. */
export const TEMPLATE_CORE_INPUTS: Record<string, readonly string[]> = {
  "template-custom-character-card": ["character_name", "personality_traits"],
  "template-cartoon-character-profile-card-kawaii-style": ["name", "theme"],
  "template-price-tag-product-label": ["product_name", "price"],
  "template-perfume-cosmetic-bottle-mockup": ["brand_name", "product_name"],
  "template-chocolate-giftbox-packaging": ["brand_name", "compartment_contents"],
  "template-jigsaw-puzzle-box": ["theme_ip", "cover_art_subject"],
};
export function splitTemplateInputs<T extends { name: string }>(templateId: string, parameters: T[]) {
  const keys = TEMPLATE_CORE_INPUTS[templateId];
  if (!keys) return null;
  const primary = keys.flatMap(key => parameters.filter(p => p.name === key));
  // Unknown schemas must not accidentally hide every input.
  if (!primary.length) return null;
  return { primary, advanced: parameters.filter(p => !keys.includes(p.name)) };
}

// Curated task families for this first simplification pass. Other templates
// retain their existing topic-based recommendations.
const RELATED_TEMPLATE_GROUPS = [
  ["template-custom-character-card", "template-cartoon-character-profile-card-kawaii-style",
   "template-custom-ip-character-profile-poster-card", "template-ip-character-design-specification-sheet",
   "template-ip-character-expression-sheet", "template-original-character-sticker-pack",
   "template-brand-ip-mascot-design-board"],
  ["template-food-product-packaging-design", "template-perfume-cosmetic-bottle-mockup",
   "template-chocolate-giftbox-packaging", "template-price-tag-product-label", "template-jigsaw-puzzle-box"],
];
export function getRelatedTemplatePriority(currentId: string, candidateId: string): number {
  const group = RELATED_TEMPLATE_GROUPS.find(ids => ids.includes(currentId));
  return group?.includes(candidateId) ? 1 : 0;
}
