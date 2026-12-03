import Link from "next/link";
import Image from "next/image";

const examples = {
  en: {
    title: "Actual QA examples: what changed, and what stayed",
    note: "Authorized product-production images. The scene pair is a generated problem draft and its revision; the dimension pair starts from supplied artwork. These are different editing tasks.",
    more: "Read the full batch QA case",
    cards: [
      { id: "edging", title: "Garden edging: remove the invented upright stakes",
        labels: ["Rejected generated draft", "Revised production image"],
        alts: ["Generated garden edging with extra upright stakes on the soil side", "Revised garden edging scene with the redundant upright stakes removed"],
        images: ["edging-rejected", "edging-revised"],
        issue: "The draft looks coherent at first glance, but adds tall pegs on the soil side of the strip. Those extra parts change the product's anchoring arrangement.",
        change: "The repair request targeted the protruding pegs. In the revised image they are removed; the strip, planted bed, gravel path and flat heads on the anchoring tabs remain visibly comparable.",
        check: "Check the hardware along the whole curve, not just the overall scene. This pair illustrates a specific repair; it does not certify every product detail or customer acceptance." },
      { id: "dimensions", title: "Mop dimensions: change the background, preserve the supplied artwork",
        labels: ["Supplied dimension artwork", "Revised background composite"],
        alts: ["Supplied mop-and-bucket dimension artwork on a green background", "Same source dimension artwork composited onto a beige background"],
        images: ["mop-dimension-source", "mop-dimension-revised"],
        issue: "The background needed to change while the product and measurement information remained tied to the supplied source.",
        change: "An empty background was generated separately, then combined with protected source artwork. The final PNG hash matches the saved validation record for this image.",
        check: "The saved check reports zero difference inside the protected mask against the resized source, not across the whole frame. Green fringes remain around parts of the base: mask equality does not establish clean edges. The measurements were supplied, not independently verified. Web previews are compressed." }
    ],
    issue: "Review issue", change: "What was changed", check: "What still needs checking"
  },
  zh: {
    title: "看真实图片：具体改了哪里，保留了什么",
    note: "以下为已获展示授权的商品制作图片。场景组展示生成问题稿与修订稿；尺寸组从提供的尺寸源图开始。两组对应不同的处理任务。",
    more: "阅读完整批量质检案例",
    cards: [
      { id: "edging", title: "花园围边：去掉生成稿里多出来的竖桩",
        labels: ["被退回的生成稿", "修订后的制作图"],
        alts: ["花园围边生成稿：泥土侧多出高于围边的竖桩", "修订后的花园围边：已去掉多余竖桩"],
        images: ["edging-rejected", "edging-revised"],
        issue: "第一眼看，场景和色调都合理，但围边泥土侧多出了高高的固定桩，改变了产品的固定结构。",
        change: "返修要求针对这些突出竖桩。修订图移除了它们；围边、植物、碎石路及安装片上的扁平钉头仍可对照检查。",
        check: "应沿整条弯曲围边检查五金结构，而不只看整体是否好看。这组图只说明一次具体返修，不代表所有产品细节已认证或客户最终签收。" },
      { id: "dimensions", title: "拖把尺寸图：更换背景，保留提供的产品与标注",
        labels: ["提供的尺寸源图", "更换背景后的合成图"],
        alts: ["绿色背景上的拖把与水桶尺寸源图", "将源图产品及尺寸信息合成到米色背景上的修订图"],
        images: ["mop-dimension-source", "mop-dimension-revised"],
        issue: "需要让背景与源图明显不同，同时保留提供的产品和尺寸信息。",
        change: "先单独生成空背景，再与受保护的源图内容合成。这张最终PNG的哈希与保存的校验记录一致。",
        check: "保存的检查只说明蒙版内部与缩放后源图的像素差为0，并非整帧一致。底部局部仍有绿色残边，说明蒙版内一致不等于边缘干净。尺寸来自提供的素材，未独立测量；网页预览经过压缩。" }
    ],
    issue: "发现的问题", change: "实际做了什么", check: "复查与局限"
  }
};

export default function BatchQaImageExamples({ locale, compact = false }: { locale: string; compact?: boolean }) {
  const lang = locale === "zh" ? "zh" : "en";
  const c = examples[lang];
  return <section id="qa-real-examples" data-batch-qa-examples className="my-12">
    <h2 className="text-2xl font-semibold">{c.title}</h2>
    <p className="mt-4 max-w-3xl leading-7 text-slate-600">{c.note}</p>
    <div className="mt-7 space-y-10">
      {(compact ? c.cards.slice(0, 1) : c.cards).map(card => <figure key={card.id} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <h3 className="mb-5 text-xl font-semibold">{card.title}</h3>
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
          {card.images.map((image, i) => <div key={image} className="min-w-0">
            <p className="mb-2 text-sm font-medium text-slate-600">{card.labels[i]}</p>
            <Image src={`/case-studies/batch-product-qa/${image}.webp`} alt={card.alts[i]} width={800} height={800} sizes="(max-width: 640px) 100vw, 480px" className="h-auto w-full rounded-lg border border-slate-100 object-contain" />
          </div>)}
        </div>
        <figcaption className="mt-5 space-y-3 text-sm leading-7 text-slate-700">
          <p><strong>{c.issue}:</strong> {card.issue}</p>
          <p><strong>{c.change}:</strong> {card.change}</p>
          <p><strong>{c.check}:</strong> {card.check}</p>
        </figcaption>
      </figure>)}
    </div>
    {compact && <Link href={lang === "zh" ? "/zh/blog/batch-product-image-quality-control" : "/blog/batch-product-image-quality-control"} className="mt-5 inline-block font-medium underline">{c.more} →</Link>}
  </section>;
}
