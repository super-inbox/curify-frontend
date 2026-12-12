import { openWorkspaceStudio, type StudioTask } from "./workspaceStudio";
import { IMAGE_GENERATION_CREDITS, PRODUCT_VIDEO_CREDITS } from "./pricing";

export const workflows = {
  product: ["Product photo", "Product video"],
  education: ["Flashcards", "Worksheet", "Vocabulary poster"],
  packaging: ["Packaging concept", "Product label", "Dieline to 3D"],
  merch: ["Sticker sheet", "Merch mockup", "Collection"],
  brand: ["Color palette", "Logo", "Brand kit"],
} as const;
export type Domain = keyof typeof workflows;
export const labels = {
  product: ["商品图", "商品视频"],
  education: ["学习卡", "练习题", "词汇海报"],
  packaging: ["包装设计", "商品标签", "刀版转 3D"],
  merch: ["表情贴纸", "周边样机", "系列展示"],
  brand: ["配色", "标志", "品牌套件"],
};
export const greetings = {
  product: ["Start with a product photo or a video?", "先做商品图还是商品视频？"],
  education: ["What learning material do you need?", "想制作哪种学习材料？"],
  packaging: ["What stage is your packaging at?", "从包装设计、标签还是已有刀版开始？"],
  merch: ["What would you like to make from your character?", "想把角色做成什么？"],
  brand: ["Where should we start with your brand?", "品牌设计从哪一步开始？"],
};
export type DesignEntry = {
  domain: Domain;
  brief: string;
  choice?: number;
  name?: string;
  orientation?: "portrait" | "landscape";
  features?: string;
};
export function initialChoice(domain: Domain, brief: string, shortcut: boolean) {
  if (domain === "merch" && shortcut) return 0;
  if (domain === "product") {
    const video = /\b(video|mp4|reel)\b|视频/i.test(brief);
    const photo = /\b(photo|poster|image)s?\b|主图|商品图|海报/i.test(brief);
    if (video !== photo) return video ? 1 : 0;
  }
  if (domain === "education" && /flash\s?cards?|学习卡|闪卡/i.test(brief)) return 0;
  if (domain === "packaging" && /dieline|刀版|刀模/i.test(brief)) return 2;
}
export function openDesignEntry(
  locale: string,
  domain: Domain,
  source: "workflow" | "shortcut",
  query = "",
  subject = "",
) {
  const brief = query.trim();
  openWorkspaceStudio(locale, {
    title: brief || greetings[domain][locale.startsWith("zh") ? 1 : 0],
    source: source + ":" + domain,
    mode: "prepare",
    entry: { domain, brief, choice: initialChoice(domain, brief, source === "shortcut") },
    subject: subject || undefined,
    tasks: [],
  });
}
export function priceFor(tasks: StudioTask[]) {
  return tasks.reduce(
    (total, task) =>
      total + (task.projectId ? 0 : task.kind === "video" ? PRODUCT_VIDEO_CREDITS : IMAGE_GENERATION_CREDITS),
    0,
  );
}
const templates: Record<Domain, string[]> = {
  product: ["product-poster"],
  education: ["", "kids-theme-fill-in-worksheet", "kids-vocabulary-poster"],
  packaging: ["food-product-packaging-design", "eco-farm-food-uniform-product-label"],
  merch: [
    "ip-character-expression-sheet",
    "ip-creative-cultural-goods-mockup-set",
    "museum-gift-themed-merchandise-collection-display",
  ],
  brand: ["theme-color-palette-card", "brand-logo-variant-set", "brand-vi-full-visual-pack-mockup"],
};
export function designTask(entry: DesignEntry, subject: string | undefined, zh: boolean): StudioTask | null {
  const { domain, choice } = entry;
  if (choice === undefined || !workflows[domain][choice] || (domain === "packaging" && choice === 2))
    return null;
  const title = zh ? labels[domain][choice] : workflows[domain][choice];
  const base = { title, status: "ready" as const, reference: subject, id: crypto.randomUUID() };
  const brief = entry.brief.trim();
  if (domain === "product") {
    if (!subject) return null;
    if (choice === 1)
      return entry.name?.trim()
        ? {
            ...base,
            kind: "video",
            requiresImage: true,
            video: {
              product_name: entry.name.trim(),
              features: (entry.features || "")
                .split(/\n/)
                .map((value) => value.trim())
                .filter(Boolean),
              orientation: entry.orientation || "portrait",
              image_urls: [subject],
            },
          }
        : null;
    if (brief && !/^(product (photo|poster|image)|商品图|主图)$/i.test(brief))
      return {
        ...base,
        kind: "freeform",
        prompt: "Create a product photo preserving the exact uploaded item. " + brief,
      };
    return {
      ...base,
      kind: "template",
      templateId: "template-product-poster",
      params: {},
      requiresImage: true,
    };
  }
  if (!brief && !subject) return null;
  const template = templates[domain][choice];
  if (
    !brief ||
    !template ||
    (domain === "brand" && choice === 1) ||
    subject ||
    (domain === "merch" && choice < 2)
  ) {
    const instruction =
      domain === "education" && choice === 0
        ? "Create a printable set of illustrated learning flashcards with clearly separated cards"
        : "Create a " + workflows[domain][choice];
    return {
      ...base,
      kind: "freeform",
      prompt: instruction + (subject ? ". Preserve the uploaded subject. " : " ") + brief,
    };
  }
  const keys: Record<string, string> = {
    "kids-theme-fill-in-worksheet": "topic",
    "kids-vocabulary-poster": "theme_name",
    "food-product-packaging-design": "topic",
    "eco-farm-food-uniform-product-label": "food_product_name",
    "museum-gift-themed-merchandise-collection-display": "art_theme_info",
    "theme-color-palette-card": "color_theme_info",
    "brand-logo-variant-set": "brand_name",
    "brand-vi-full-visual-pack-mockup": "brand_category_info",
  };
  return {
    ...base,
    kind: "template",
    templateId: "template-" + template,
    params: { [keys[template]]: brief },
  };
}
