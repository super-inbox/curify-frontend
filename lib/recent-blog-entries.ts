type Entry = { image: string; imageSize?: { width: number; height: number }; target: string; category: string; en: [string,string,string]; zh?: [string,string,string] };
export const recentBlogEntries: Record<string,Entry> = {
  "animated-travel-map": {
    image: "/illustrations/travel/still96.jpg",
    imageSize: { width: 540, height: 960 },
    target: "/nano-template/travel",
    category: "content-automation",
    en: [
      "A train crossing the illustrated route from Tokyo to Kyoto, with Osaka ahead",
      "Create a static travel map",
      "Frame 96 of 360. The train is halfway through the first transition. The distances are schematic.",
    ],
  },
  "social-media-publishing-workflow": {
    image: "/illustrations/social-media-publishing-workbench.webp",
    imageSize: { width: 1600, height: 1000 },
    target: "/use-cases/for-creators",
    category: "content-automation",
    en: [
      "Illustrative publishing workbench with an account-level queue, API and manual routes, and a 24-hour episode report",
      "See creator tools",
      "Illustrative workbench with sample data. The queue shows who needs to act, and the episode panel links the published work to its assets and review.",
    ],
  },
  "comfyui-image-to-video-workflow": {"image": "/illustrations/comfyui-product-video-handoff.svg", "target": "/tools/product-video", "category": "merch-pod", "en": ["Diagram showing Comfy still generation, manual approval and loading, video request and sequence review", "Explore the product video tool", "Our diagram of the reviewed graph's production handoff, not generated output. The selected still must be loaded into the video stage; the article separates source inspection from the existing Curify demo."], "zh": ["Comfy 静帧生成、人工审核载入、视频请求及序列质检的流程示意", "查看商品视频工具", "我们绘制的工作流交接示意，不是生成结果。选中的静帧需要重新载入视频阶段；正文区分源码核查与已有 Curify 试片。"]},
  "asl-resources": {image:"/illustrations/asl-evaluation-workflow.svg",target:"/tools/asl-video-translator",category:"video-translation-dubbing",en:["A diagram of the ASL video review workflow, not an illustration teaching a sign","Explore the ASL video translator","Curify workflow illustration. Learning resources below are independently maintained; our experimental translator produces a draft that needs fluent ASL review."]},
  'batch-product-image-quality-control': {image:'/case-studies/batch-product-qa/edging-revised.webp',target:'/tools/product-photo-retouching-service',category:'creator-tools',en:['Revised generated garden-edging scene from the authorized product-production batch','Explore product photo retouching','Authorized production image. The comparisons below show the rejected draft and its repair, plus a dimension-background revision. Discuss samples and batch scope with our team.'],zh:['已获展示授权的商品批次制作图：修订后的花园围边场景','查看商品照片修图服务','已获授权展示的制作图。下方展示问题稿与返修稿，以及尺寸图背景修订；可咨询试片、质检要求与整批范围。']},
  'hotel-photo-editing-case-study': {image:'https://cdn.curify-ai.com/images/real_estate/hotel-room-before-after.jpg',target:'/tools/real-estate-photo-editing',category:'creator-tools',en:['Original hotel room and version 4 editing trial side by side','Explore hotel and real-estate photo editing','Original left, v4 trial right; a landscape was added to the TV. Published with permission. This trial is not final client sign-off.'],zh:['同一酒店客房原图与第4版修图试片对照','查看酒店与房产照片处理服务','左侧原图，右侧v4试片；电视内添加了风景。已获展示授权，不代表客户最终验收。']},
  'product-photos-to-feature-video': {image:'https://cdn.curify-ai.com/case-studies/zeelum-20261107/zeelum-poster.jpg',target:'/tools/product-video',category:'merch-pod',en:['ZEELUM backpack feature-video poster','Explore the product video tool','Poster from the AI-assisted feature demo. The project used a custom multi-step workflow; the tool is a starting point, not a one-click recreation. Watch the final clip below.'],zh:['ZEELUM背包功能短片封面','查看商品视频工具','AI辅助功能试片封面。本案例使用定制的多步制作流程，工具提供起点，不承诺一键复现。下方保留最终视频。']},
  'asl-visual-study-guide': {image:'/images/nano_insp/template-asl-sign-language-tutorial-infographic-five-parameters-visual.jpg',target:'/nano-template/asl-sign-language-tutorial-infographic',category:'video-translation-dubbing',en:['Five ASL features illustrated through handshape, location, movement, orientation and facial cues','Explore the ASL visual-study template','Original AI illustrations, not expert-certified sign instruction. Use them with fluent-signer video lessons to study the full motion.']},
  'choose-photo-for-ai-wedding-portraits': {image:'/generation-examples/wedding-retouching-concepts.jpg',target:'/tools/ai-wedding-photo-generator',category:'creator-tools',en:['Three synthetic wedding retouching concepts with the original disclosure footer','Try the AI wedding photo generator','Authorized social-series artwork. Both sides are AI-generated concepts made outside this generator, not customer photos or validated generator outputs. The complete disclosure footer is retained.']},
  'building-asl-video-translator': {image:'/illustrations/asl-evaluation-workflow.svg',target:'/tools/asl-video-translator',category:'ds-ai-engineering',en:['ASL evaluation workflow diagram','Open the ASL video translator','A methods diagram, not an accuracy result. The live tool produces an experimental English draft; check current credit pricing and review the result against the signing.']},
};
