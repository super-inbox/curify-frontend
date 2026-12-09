import summary from "@/public/resources/asl-evaluation/2026-12-04/summary.json";

const copy = {
  en: {
    eyebrow: "Evidence, not an accuracy guarantee",
    title: "ASL video translation: what our evaluation shows",
    intro: "Our December 4 research update compares Neon native-video predictions with four other pipelines on the same clips. The results describe that research setup, not the correctness of every upload today.",
    completed: "matched clips evaluated from a 523-clip queue",
    methods: "pipelines compared on the same clip IDs",
    short: "clips of 10 seconds or less favored Uni-Sign in the subgroup comparison",
    exampleTitle: "A fluent draft can still change the event",
    reference: "Reference event",
    generated: "Generated account",
    referenceText: "Attempts to contact Nobel winner Bob Dylan were unsuccessful.",
    generatedText: "The draft kept the names but described committee turmoil instead.",
    reviewNote: "Reference-assisted text comparison, paraphrased from the research notes. This is not a new blind ASL video review. Matching names alone does not establish that a translation preserves meaning.",
    limit: "Neon improved aggregate text scores in this subset, but short clips and meaning changes remain limitations. Scores are not accuracy percentages. Review your draft against the signing with a fluent ASL reviewer.",
    results: "Inspect methods and paired results →",
    worksheet: "Download blank review worksheet (JSON)",
    protocol: "Read the review procedure (English)",
  },
  zh: {
    eyebrow: "评估证据，不是准确率保证",
    title: "ASL 视频翻译：现有评估说明了什么",
    intro: "12 月 4 日的研究更新，在相同片段上比较 Neon 原生视频预测与另外四套流程。这些结果描述当时的研究配置，不代表每个线上上传视频都能正确翻译。",
    completed: "条同 ID 片段，来自 523 条评估队列",
    methods: "套流程使用相同片段进行比较",
    short: "条不超过 10 秒的片段，子组比较中 Uni-Sign 更好",
    exampleTitle: "英文流畅，仍可能把事件讲错",
    reference: "参考事件",
    generated: "生成内容",
    referenceText: "联系诺贝尔奖得主 Bob Dylan 的尝试没有成功。",
    generatedText: "草稿保留了人名，却把事件改成委员会内部动荡。",
    reviewNote: "这是研究记录中参考译文辅助的文字对照摘要，不是新增的盲审 ASL 视频判定。人名一致，并不代表译文保留了原意。",
    limit: "Neon 在该子集的总体文本分数更高，但短片段与事实错换仍是局限。分数不是准确率百分比；使用前仍需熟练掌握 ASL 的审阅者对照手语检查。",
    results: "查看评估方法与配对结果（英文）→",
    worksheet: "下载空白审阅表（英文 JSON）",
    protocol: "阅读审阅步骤（英文）",
  },
};

export default function AslEvaluationEvidence({ locale }: { locale: string }) {
  const c = copy[locale === "zh" ? "zh" : "en"];
  const base = "/resources/asl-evaluation/2026-12-04";
  return (
    <section id="asl-evaluation-evidence" aria-labelledby="asl-evaluation-title" className="mt-10 scroll-mt-24 rounded-2xl border border-neutral-200 p-5 text-left sm:p-6">
      <p className="text-sm font-medium text-indigo-700">{c.eyebrow}</p>
      <h2 id="asl-evaluation-title" className="mt-2 text-2xl font-semibold text-[var(--c1)]">{c.title}</h2>
      <p className="mt-3 leading-relaxed">{c.intro}</p>
      <dl className="mt-5 grid gap-4 sm:grid-cols-3">
        {[[summary.scope.completed_clips, c.completed], [summary.methods.length, c.methods], [summary.duration_subgroups[0].clips, c.short]].map(([value, label]) => (
          <div key={label} className="rounded-xl bg-neutral-50 p-4">
            <dt className="text-sm leading-relaxed">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold text-[var(--c1)]">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm leading-relaxed">{c.limit}</p>
      <details className="mt-5 rounded-xl border border-neutral-200 p-4">
        <summary className="cursor-pointer font-semibold">{c.exampleTitle}</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><h3 className="text-sm font-semibold">{c.reference}</h3><p className="mt-1 text-sm leading-relaxed">{c.referenceText}</p></div>
          <div><h3 className="text-sm font-semibold">{c.generated}</h3><p className="mt-1 text-sm leading-relaxed">{c.generatedText}</p></div>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-neutral-600">{c.reviewNote}</p>
      </details>
      <div className="mt-5 flex flex-col items-start gap-3 text-sm">
        <a href="/blog/building-asl-video-translator#neon-fleurs-271" className="font-semibold underline underline-offset-4">{c.results}</a>
        <a href={`${base}/review-template.json`} download className="underline underline-offset-4">{c.worksheet}</a>
        <a href={`${base}/review-protocol.md`} className="underline underline-offset-4">{c.protocol}</a>
      </div>
    </section>
  );
}
