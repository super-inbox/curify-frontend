// Copy for /enterprise, in the two languages the Enterprise-AI line actually
// sells in: English (UK/EU/US entity) and Chinese (CN entity). Every other
// locale falls back to English.
//
// Source of truth for the substance:
// ~/curify-studio/docs/enterprise-ai-capability-one-pager.md — keep in sync.
//
// The Chinese is not a translation of the English; it is written in the
// vocabulary CN enterprise buyers use (招投标解读 / 合同审查 / 私有化部署 /
// 可溯源), because the CN buyers in this pipeline are traditional
// manufacturing, military-software and trading owners reached through
// relationships, not through search.
//
// TWO INTEGRITY CONSTRAINTS, both from
// ~/curify-studio/docs/workstream-enterprise-ai-b2b.md — do not relax them
// without a real change in the underlying facts:
//   1. The anchor engagement is a PROPOSAL, not a delivered contract. The
//      buyer is not named and it is described as architecture/approach.
//   2. The KPI numbers are targets we CONTRACT to and validate in the paid
//      POC on the buyer's own documents — not measured production averages.

export type EnterpriseLang = "en" | "zh";

export type EnterpriseCopy = {
  meta: { title: string; description: string };
  eyebrow: string;
  h1: string;
  problem: string;
  positioning: string;
  ctaPrimary: string;
  ctaSecondary: string;
  pillarsTitle: string;
  pillarsIntro: string;
  pillars: Array<{ n: string; title: string; body: string; detail: string[] }>;
  commitTitle: string;
  targetLabel: string;
  languages: string;
  commitIntro: string;
  commitments: Array<{ metric: string; label: string; note: string }>;
  onPrem: { lead: string; body: string };
  whoTitle: string;
  founderTitle: string;
  founderBody: string;
  teamTitle: string;
  teamBody: string;
  teamCaveat: string;
  engageTitle: string;
  forEnterprises: string;
  pocTitle: string;
  pocBody: string;
  pocCta: string;
  forSi: string;
  siTitle: string;
  siBody: string;
  siCta: string;
  siAnchor: string;
  fitTitle: string;
  fits: Array<[string, string]>;
  closeTitle: string;
  closeBody: string;
  closeCta: string;
};

const EN: EnterpriseCopy = {
  meta: {
    title: "Custom AI Workflows for Business",
    description:
      "We build custom AI workflows for document processing, knowledge management, compliance review and more, integrated with the systems your team already uses.",
  },
  eyebrow: "AI Workflows",
  h1: "AI for the way your business works",
  problem:
    "We build custom AI workflows for document processing, knowledge management, compliance review and more, integrated with the systems your team already uses.",
  positioning:
    "We can set this up on your servers using your existing access permissions.",
  ctaPrimary: "Discuss a pilot project",
  ctaSecondary: "Explore delivery partnerships →",
  pillarsTitle: "What we can help you automate",
  pillarsIntro:
    "We help teams extract information from documents, find answers across internal files and check business documents against company policies.",
  pillars: [
    {
      n: "01",
      title: "Document processing and data extraction",
      body: "Turn reports, contracts and specifications into a checklist or spreadsheet your team can review.",
      detail: [
        "Read scanned files and sort documents by type.",
        "Extract the fields you choose, including values, units and conditions.",
        "Show where each value came from and flag missing information.",
      ],
    },
    {
      n: "02",
      title: "Internal knowledge search",
      body: "Ask a question across reports, policies and emails and open the passage behind the answer.",
      detail: [
        "Link answers to the document, section and page.",
        "Limit access by role and keep each client’s files separate.",
        "Keep a record of questions and answers for audits.",
      ],
    },
    {
      n: "03",
      title: "Contract and compliance review",
      body: "Give reviewers a list of clauses that may conflict with company policies.",
      detail: [
        "Compare contract versions and rank issues by risk.",
        "Show the clause behind each finding.",
        "Let legal and finance teams update review rules in plain language.",
      ],
    },
  ],
  commitTitle: "How we measure success",
  commitIntro:
    "Before a pilot, we agree on the test documents, scoring method and acceptance targets. We put those targets in the pilot agreement and test them in your environment.",
  targetLabel: "Example pilot targets",
  commitments: [
    { metric: "≥ 90%", label: "Extraction accuracy", note: "Share of key fields and risk clauses extracted correctly" },
    { metric: "100%", label: "Source coverage", note: "Share of extracted values linked to a source passage" },
    { metric: "≥ 98%", label: "Repeatability", note: "Share of results that match across runs on the same input" },
  ],
  languages: "We can read scans and process documents in English, Chinese, French, Spanish, Russian and Portuguese.",
  onPrem: {
    lead: "Deployment options.",
    body: "We can run the workflow on your servers, in a private cloud or on an isolated network and mask sensitive details locally before processing.",
  },
  whoTitle: "Our team",
  founderTitle: "Jay Wang, founder and AI lead",
  founderBody:
    "Jay has over 16 years of experience in AI and data, including leadership roles at Bybit, Microsoft and Kuaishou. He holds a PhD in statistics and wrote Building Recommender Systems Using LLMs (Springer, 2025).",
  teamTitle: "Engineering team",
  teamBody:
    "Our engineers build systems for document processing, computer vision, speech and video.",
  teamCaveat:
    "Proposal in progress — We designed a system for a listed electrical equipment manufacturer to review tenders and contracts in six languages on its own servers.",
  engageTitle: "Ways to work with us",
  forEnterprises: "For enterprises",
  pocTitle: "Paid pilot projects",
  pocBody:
    "In a 2–4 week pilot, we test one workflow with your documents. You can review the results against the agreed targets before deciding whether to roll it out.",
  pocCta: "Discuss a pilot project",
  forSi: "For systems integrators and consultancies",
  siTitle: "AI implementation for consulting partners",
  siBody:
    "You manage the client relationship and lead the proposal. We build and integrate the document processing, search or review tools under your brand.",
  siCta: "Discuss a partnership",
  siAnchor: "si-partners",
  fitTitle: "Examples of pilot projects",
  fits: [
    ["Market research", "Find a sales figure across reports and open the source page."],
    ["Finance and audit", "Extract amounts and payment terms into a review sheet."],
    ["Tender preparation", "List required submissions and flag terms for legal review."],
  ],
  closeTitle: "Tell us which workflow you want to improve",
  closeBody: "Describe the task, the documents you use and any systems we need to connect to. We’ll follow up by email to discuss a pilot or a delivery partnership.",
  closeCta: "Submit your requirements",
};

const ZH: EnterpriseCopy = {
  meta: {
    title: "企业 AI 工作流定制",
    description:
      "我们为文档处理、知识管理、合规审查等业务定制 AI 工作流，并将它们接入团队正在使用的系统。",
  },
  eyebrow: "AI 工作流",
  h1: "让 AI 适应你的业务流程",
  problem:
    "我们为文档处理、知识管理、合规审查等业务定制 AI 工作流，并将它们接入团队正在使用的系统。",
  positioning:
    "支持部署在企业自己的服务器上，沿用现有访问权限。",
  ctaPrimary: "咨询试点项目",
  ctaSecondary: "了解集成商与咨询公司合作方式 →",
  pillarsTitle: "我们可以帮你自动化哪些工作",
  pillarsIntro:
    "帮助团队从文档中提取关键信息，在内部资料中查找答案，并根据企业制度审核业务文件。",
  pillars: [
    {
      n: "01",
      title: "文档处理与数据提取",
      body: "把报告、合同和技术规格书中的关键信息整理成清单或表格，供团队核对。",
      detail: [
        "识别扫描件，按文档类型自动归档。",
        "按需提取数值、单位、适用条件等字段。",
        "标明每项数据的出处，提示原文缺失的信息。",
      ],
    },
    {
      n: "02",
      title: "企业知识检索与问答",
      body: "跨报告、制度文件和邮件查找答案，直接打开对应的原文段落。",
      detail: [
        "标明答案对应的文档、章节和页码。",
        "按角色控制访问权限，隔离不同客户的资料。",
        "保留问答记录，方便审计。",
      ],
    },
    {
      n: "03",
      title: "合同与合规审查",
      body: "列出可能与公司制度冲突的合同条款，供业务和法务团队复核。",
      detail: [
        "比对合同版本，按风险等级列出问题。",
        "每项审查意见都附上对应条款。",
        "法务和财务人员可以直接用文字更新审查规则。",
      ],
    },
  ],
  commitTitle: "我们如何评估项目效果",
  commitIntro:
    "试点前，双方共同选定测试文档，商定评分方法和验收目标。具体指标写入试点协议，在你的业务环境中实测。",
  targetLabel: "试点指标示例",
  commitments: [
    { metric: "≥ 90%", label: "提取准确率", note: "关键字段和风险条款中，正确提取的比例" },
    { metric: "100%", label: "来源覆盖率", note: "提取结果中，附有原文出处的比例" },
    { metric: "≥ 98%", label: "重复运行一致性", note: "相同输入多次运行，结果一致的比例" },
  ],
  languages: "支持中文、英文、法语、西班牙语、俄语和葡萄牙语的扫描件识别与文档处理。",
  onPrem: {
    lead: "部署方式",
    body: "支持企业自有服务器、私有云和隔离内网部署，可在处理前对敏感信息进行本地脱敏。",
  },
  whoTitle: "团队介绍",
  founderTitle: "Jay Wang，创始人兼 AI 负责人",
  founderBody:
    "拥有超过 16 年的 AI 与数据工作经验，曾在 Bybit、微软和快手担任技术管理职务。统计学博士，著有《Building Recommender Systems Using LLMs》（Springer，2025 年）。",
  teamTitle: "技术团队",
  teamBody: "团队负责文档处理、计算机视觉、语音与视频系统的开发与集成。",
  teamCaveat: "提案阶段｜为一家上市电气设备制造企业设计了支持六种语言的招投标文件解读与合同审查方案，计划部署在企业内部。",
  engageTitle: "合作方式",
  forEnterprises: "面向企业",
  pocTitle: "付费试点项目",
  pocBody:
    "用 2–4 周时间，选取一项业务流程，用你的实际文档测试。团队可根据约定的验收指标核对结果，再决定是否正式部署。",
  pocCta: "咨询试点项目",
  forSi: "面向系统集成商与咨询公司",
  siTitle: "面向合作伙伴的 AI 技术交付",
  siBody:
    "你负责客户沟通和项目提案，我们以你的品牌开发并集成文档处理、知识检索或合规审查工具。",
  siCta: "咨询技术合作",
  siAnchor: "si-partners",
  fitTitle: "试点项目示例",
  fits: [
    ["市场研究", "从多份报告中查找销售数据，直接打开原文核对。"],
    ["财务与审计", "提取金额和付款条件，生成复核表。"],
    ["投标准备", "整理投标材料清单，标出需要法务复核的条款。"],
  ],
  closeTitle: "你希望改进哪项工作流程？",
  closeBody: "请简述业务任务、文档类型和需要对接的系统。我们会通过邮件与你讨论试点方案或技术合作。",
  closeCta: "提交项目需求",
};

export const ENTERPRISE_COPY: Record<EnterpriseLang, EnterpriseCopy> = { en: EN, zh: ZH };

/** Every locale except `zh` gets the English page. */
export function enterpriseLang(locale: string): EnterpriseLang {
  return locale === "zh" ? "zh" : "en";
}
