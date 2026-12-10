import Link from "next/link";

/** Editorial pilot: answer the reading intent before offering generation. */
export default function EnfpGuide({ locale }: { locale: string }) {
  const zh = locale === "zh";
  return (
    <section className="mt-6 space-y-5 text-sm leading-6 text-neutral-700" aria-labelledby="enfp-meaning">
      <div>
        <h2 id="enfp-meaning" className="text-lg font-bold text-neutral-900">{zh ? "ENFP 是什么意思？" : "What does ENFP mean?"}</h2>
        <p className="mt-2">{zh ? "ENFP 表示外向（E）、直觉（N）、情感（F）和知觉（P）四种偏好。它描述倾向于通过交流探索想法、关注可能性、用价值观衡量选择，并为新信息保留调整空间的偏好组合，不是对每个人行为的预测。" : "ENFP stands for Extraversion, Intuition, Feeling and Perceiving. In this personality framework, it describes preferences for exploring ideas through interaction, noticing possibilities, weighing personal values and keeping options open. It does not predict every individual’s behavior."}</p>
      </div>
      <div>
        <h2 className="text-lg font-bold text-neutral-900">{zh ? "如何用这些偏好理解日常选择" : "Use the preferences to reflect on everyday choices"}</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>{zh ? "讨论：你会在对话中梳理想法，还是先独自整理再分享？前者可以帮助理解 E，后者可以帮助理解 I；两者都不等于社交能力。" : "Discussion: do you work out an idea by talking it through, or prefer to reflect before sharing? That contrast can help you consider E versus I; neither measures social skill."}</li>
          <li>{zh ? "决策：比较 ENFP 和 ENTP 时，可以观察你更先考虑价值观和对人的影响，还是逻辑一致性。F 不代表缺乏逻辑，T 也不代表没有同理心。" : "Decisions: when comparing ENFP with ENTP, consider whether you first weigh values and effects on people, or logical consistency. Feeling does not mean being illogical; Thinking does not mean lacking empathy."}</li>
          <li>{zh ? "项目：保持选择开放有助于探索，但交付仍需要明确下一步。偏好不能替代实际能力，也不应成为工作或关系中的固定标签。" : "Projects: keeping options open can support exploration, while delivery still needs a clear next step. A preference is not a measure of ability or a fixed rule for work and relationships."}</li>
        </ul>
      </div>
      <div className="rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="font-bold text-neutral-900">{zh ? "人物卡片怎么看？" : "How should you read the character cards?"}</h2>
        <p className="mt-2">{zh ? "这些卡片是对虚构人物的创意解读，不是原作者确认的类型，也不是社区投票结果。打开卡片，比较它选取的人物特征与自己的理解；不同情节、时期和解读都可能得到不同结论。" : "These cards are creative interpretations of fictional characters, not confirmed author typings or community voting results. Open a card and compare the traits it emphasizes with your reading of the character. Different scenes, story arcs and interpretations can support different conclusions."}</p>
        <p className="mt-2">{zh ? "你可以先阅读和分享，无需先生成卡片。MBTI 偏好适合自我反思，不是临床诊断；本页也不提供正式测评。" : "You can read and share before generating anything. Personality preferences are a reflection tool, not a clinical diagnosis; this page does not administer an official assessment."}</p>
        <a href="https://www.myersbriggs.org/my-mbti-personality-type/the-mbti-preferences/" className="mt-2 inline-block font-medium text-purple-700 underline" rel="noopener noreferrer">{zh ? "了解 MBTI 四组偏好的原始说明" : "Read the Myers & Briggs Foundation’s explanation of the preferences"}</a>
      </div>
      <nav className="flex flex-wrap gap-3" aria-label={zh ? "比较人格类型" : "Compare personality guides"}>
        <Link href={`/${locale}/personality/INFP`} className="font-semibold text-purple-700 underline">{zh ? "浏览 INFP 人物卡片" : "Browse INFP character cards"}</Link>
        <Link href={`/${locale}/personality/ENTP`} className="font-semibold text-purple-700 underline">{zh ? "浏览 ENTP 人物卡片" : "Browse ENTP character cards"}</Link>
      </nav>
    </section>
  );
}
