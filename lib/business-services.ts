// Only EN and ZH are authored. Other locales share the English labels and copy.
export const services = [
  {
    id: "business",
    href: "/business",
    en: "Visual Production",
    zh: "视觉内容制作",
    description: {
      en: "Product images, ads and short films for brands and agency partners.",
      zh: "为品牌和渠道伙伴批量制作商品图、广告与短片。",
    },
  },
  {
    id: "workflow",
    href: "/enterprise",
    en: "AI Workflows",
    zh: "企业 AI 工作流",
    description: {
      en: "Search internal documents, review contracts and automate bid analysis.",
      zh: "在企业内部部署知识库检索、合同审查和标书解读工作流。",
    },
  },
  {
    id: "data-production",
    href: "/enterprise/data-production",
    en: "AI Training Data",
    zh: "训练与评测数据",
    description: {
      en: "Commission paired media, 3D scenes, expert evaluations and agent traces.",
      zh: "定制图像与视频样本、三维场景、专家评测题和 Agent 轨迹。",
    },
  },
] as const;
export type Service = (typeof services)[number];
