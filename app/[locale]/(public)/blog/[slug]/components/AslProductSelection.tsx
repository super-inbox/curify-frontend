// Editorial comparison of documented workflows, not a shared-clip accuracy test.
const sourceLinks = {
  signSpeak: 'https://www.sign-speak.com/',
  handSpeak: 'https://www.handspeak.com/word/asl-eng/',
  rylo: 'https://rylo.com/sign/translate/',
};

export default function AslProductSelection({ locale }: { locale: string }) {
  // These new sections are authored in EN/ZH only. Existing other-language guides retain their earlier content.
  if (locale !== 'en' && locale !== 'zh') return null;
  const zh = locale === 'zh';
  const prefix = zh ? '/zh' : '';
  const cards = zh ? [
    { name: 'Curify', best: '已有授权 ASL 视频，希望先得到可复核的英文草稿。', price: '当前工具标价每分钟 8 积分；提交前核对实时价格。', output: '英文草稿及项目当前提供的字幕／文字导出。', limit: '必须对照源片核对意思；不是实时人工口译，也不生成 ASL 或 gloss。', pick: '有连续视频且有人能审阅手语时，从工具页上传。先审语义，再检查字幕时间；英文流畅不能证明译对了。', href: `${prefix}/tools/asl-video-translator`, link: '查看当前工具与价格 →' },
    { name: 'Sign-Speak / SignCaption', best: '寻找上传手语视频、编辑字幕与导出的产品路径。', price: '官网 Trial 提供 15 分钟；Pro 月付 $19.99，含每月 60 分钟，发布时可能调整。', output: '官网列出字幕审阅／编辑、Transcript Mode 和 SRT 导出。', limit: '本次未登录测试，未验证实际编辑、导出或识别质量。', pick: '字幕编辑是主要需求时，可核对这条工作流是否适合；先用有授权、可人工复核的片段验证，再决定是否购买。', href: sourceLinks.signSpeak, link: '核对 Sign-Speak 产品说明 →' },
    { name: 'HandSpeak ASL-to-English Reverse Dictionary', best: '看见一个不认识的 ASL 单词，并能描述它的视觉参数。', price: '公开页面可查看；部分说明有 Patron 入口，不将全站内容概括为免费。', output: '按手形、动作、位置和单双手筛选英文候选词。', limit: '逐词查找，不能把整段视频直接变成英文译文；词典也注明仍在修订。', pick: '只卡在一个手势时先反查。它解决的是查词问题，不是另一个连续视频识别器。', href: sourceLinks.handSpeak, link: '查看 HandSpeak 反向词典 →' },
  ] : [
    { name: 'Curify', best: 'An authorized ASL video and a reviewer who needs an English first draft.', price: 'The tool currently lists 8 credits per minute; check the live price before submitting.', output: 'An English draft and the subtitle/text exports available in the project.', limit: 'Meaning must be checked against the signing. It is not live human interpreting or English-to-ASL/gloss generation.', pick: 'Choose this route for continuous footage you can review. Check meaning before subtitle timing; fluent English is not proof of accurate signing recognition.', href: '/tools/asl-video-translator', link: 'Check the current tool and price →' },
    { name: 'Sign-Speak / SignCaption', best: 'A product workflow for uploading signed video and editing/exporting captions.', price: 'Its site lists a 15-minute trial and Pro at $19.99/month for 60 minutes/month; recheck current terms.', output: 'The vendor lists caption review/editing, Transcript Mode and SRT export.', limit: 'We did not log in or test its editor, exports or recognition quality for this comparison.', pick: 'Consider this route when caption editing is central. Verify it with an authorized clip and a fluent reviewer before making a purchase decision.', href: sourceLinks.signSpeak, link: 'Check Sign-Speak’s product documentation →' },
    { name: 'HandSpeak ASL-to-English Reverse Dictionary', best: 'One unfamiliar sign whose visual parameters you can describe.', price: 'The public page is viewable and includes Patron entry points; this is not a claim that all site content is free.', output: 'Candidate English words filtered by handshape, movement, location and handedness.', limit: 'It is a word lookup, not continuous uploaded-video translation; the dictionary also notes ongoing revisions.', pick: 'Use reverse lookup when one sign is blocking you. Treat it as a dictionary task rather than another video-recognition model.', href: sourceLinks.handSpeak, link: 'Open HandSpeak’s reverse dictionary →' },
  ];
  const dimensions = zh ? [
    ['输入', '连续 ASL 视频', '官网说明支持上传手语视频', '手形／动作／位置／单双手'],
    ['结果', '需复核的英文草稿', '官网列出可编辑字幕、文字与 SRT', '英文候选词与词典示例'],
    ['人工工作', '核对完整源片与草稿，再检查时间', '需自行验证编辑流程与语义', '自己描述参数并结合上下文选词'],
    ['适用边界', '异步视频草稿，不替代真人口译', '厂商功能说明，未做账号实测', '单词反查，不翻译整段视频'],
  ] : [
    ['Input', 'Continuous ASL video', 'Signed-video upload, per vendor', 'Handshape, movement, location, handedness'],
    ['Result', 'English draft to review', 'Editable captions, text and SRT, per vendor', 'Candidate English words and dictionary examples'],
    ['Human work', 'Review the full clip and draft, then timing', 'Verify the editing workflow and meaning yourself', 'Describe visual parameters and choose in context'],
    ['Boundary', 'Asynchronous draft; no human interpreting replacement', 'Documented features, not account-tested here', 'Single-sign lookup; no continuous-video translation'],
  ];
  return <section id="asl-translator-comparison" className="my-10 clear-both" lang={zh ? 'zh' : 'en'}>
    <h2 className="mb-4 text-2xl font-bold">{zh ? 'ASL 转英文：Curify、SignCaption 和 HandSpeak 怎么选？' : 'ASL to English: choosing Curify, SignCaption or HandSpeak'}</h2>
    <p className="mb-4 leading-7">{zh ? '整段视频需要视频识别；一个不认识的手势可能只需要反向词典。先按输入和希望交付的结果选，再考虑价格与人工工作量。下面比较的是这三条路径，不做准确率排名。' : 'A full video needs a video workflow; one unfamiliar sign may need only a reverse dictionary. Choose by input and deliverable before price and review effort. These are three different routes, not an accuracy ranking.'}</p>
    <aside className="my-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6">
      <strong>{zh ? '比较方法与利益关系' : 'Method and disclosure'}</strong>
      <p>{zh ? '2026 年 12 月 10 日核查：Curify 当前页面／代码与下列官方公开资料。本文由 Curify 团队撰写；我们没有用同一视频测试这些产品，没有登录竞品账号，也没有专家对它们做盲评。字幕功能与价格是公开说明，不能当作我们验证过的效果。' : 'Checked December 10, 2026: Curify’s current page/code and the official public sources below. Written by the Curify team. We did not run a shared video through these products, log into competitor accounts or commission an expert blind review. Documented features and prices are not independently tested outcomes.'}</p>
    </aside>
    <div className="space-y-5">
      {cards.map(card => <article key={card.name} className="rounded-xl border border-slate-200 p-5">
        <h3 className="mb-3 text-xl font-semibold">{card.name}</h3>
        <dl className="grid gap-3 text-base leading-7 sm:grid-cols-[7rem_1fr]">
          {[[zh ? '适合' : 'Best for', card.best], [zh ? '价格／入口' : 'Pricing / access', card.price], [zh ? '交付结果' : 'Output', card.output], [zh ? '主要限制' : 'Limitation', card.limit]].map(([label,value]) => <div key={label} className="contents"><dt className="font-semibold">{label}</dt><dd className="m-0">{value}</dd></div>)}
        </dl>
        <p className="my-3 leading-7">{card.pick}</p>
        <a href={card.href} {...(card.href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="text-indigo-700 underline">{card.link}</a>
      </article>)}
    </div>
    <div className="my-6 max-w-full overflow-x-auto rounded-lg border border-slate-200" role="region" aria-label={zh ? 'ASL 翻译路径比较表，可横向滚动' : 'ASL workflow comparison table, scroll horizontally'} tabIndex={0}>
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <caption className="p-3 text-left font-semibold">{zh ? '按同一组标准比较输入、结果与人工工作' : 'Compare input, output and review work on the same dimensions'}</caption>
        <thead><tr>{[zh ? '维度' : 'Dimension', 'Curify', 'SignCaption', 'HandSpeak'].map(h => <th scope="col" key={h} className="border-b bg-slate-50 p-3">{h}</th>)}</tr></thead>
        <tbody>{dimensions.map(row => <tr key={row[0]}>{row.map((cell,i) => i === 0 ? <th scope="row" key={i} className="border-b p-3 align-top">{cell}</th> : <td key={i} className="border-b p-3 align-top leading-6">{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <h3 className="mb-3 text-xl font-semibold">{zh ? '把选择用在三个具体场景里' : 'Apply the choice to three concrete situations'}</h3>
    <ol className="list-decimal space-y-4 pl-6 leading-7">
      <li>{zh ? '已有连续视频，需要英文字幕：查看 Curify 或 SignCaption 的视频路径，安排能看懂 ASL 的人核对完整片段。不要只挑最好的一句话。我们工程记录中的短片段失败说明了为什么机器草稿仍需复核。' : 'A continuous video needs English captions: consider the Curify or SignCaption video route and arrange a fluent ASL review of the full clip. Do not pick only the best-looking sentence. The short-clip failures in our engineering record explain why a machine draft still needs checking.'} <a className="text-indigo-700 underline" href="/blog/building-asl-video-translator#neon-fleurs-271">{zh ? '查看已有评测与局限（英文） →' : 'Read the evaluation and limits →'}</a></li>
      <li>{zh ? '只认不出一个手势：HandSpeak 文档给出 EVERYDAY 的反查示例，按手形、重复动作和头侧／脸部位置缩小候选。这是词典作者的用法示例，不是我们新做的识别测试；选到候选后仍需结合上下文。' : 'One unfamiliar sign is blocking you: HandSpeak’s instructions use EVERYDAY to demonstrate narrowing candidates by handshape, repeated movement and a head/face location. That is the dictionary author’s worked example, not a new recognition test by us; confirm a candidate in context.'} <a className="text-indigo-700 underline" href={sourceLinks.handSpeak} target="_blank" rel="noopener noreferrer">{zh ? '查看原始查询示例 →' : 'See the original lookup example →'}</a></li>
      <li>{zh ? '重要的实时双向交流：异步上传和查词都不提供在场的真人口译。需要澄清、追问或及时沟通的医疗／法律等场景，应安排适合该情境的合格人工支持；不要把 AI 草稿当成已经完成的交流。' : 'A consequential live two-way conversation: neither asynchronous upload nor word lookup supplies a human interpreter. For medical, legal or other situations needing immediate clarification, arrange qualified human support appropriate to the setting; a generated draft is not a completed conversation.'}</li>
    </ol>
    <p className="mt-5 text-sm leading-6">{zh ? 'Rylo 为什么没有作为第四个可用视频产品？它当前的 ' : 'Why is Rylo not a fourth tested video option? Its current '}<a className="text-indigo-700 underline" href={sourceLinks.rylo} target="_blank" rel="noopener noreferrer">Rylo Translate</a>{zh ? ' 页面注明最新 Sign 模型处于 research preview，尚未向公众开放。语言选择器和排名不等于我们已经验证了可用的视频工作流。' : ' page says the latest Sign models are in research preview and unavailable to the public. A language selector or search ranking does not establish a working upload workflow we have verified.'}</p>
    <div className="mt-6 rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50 p-5">
      <h3 className="mb-2 text-xl font-semibold">{zh ? '用 Curify 做可复核的第一稿' : 'Use Curify for a reviewable first draft'}</h3>
      <p className="leading-7">{zh ? '如果你已有授权 ASL 视频并能安排人工核对，可以从现有工具开始。教学练习则先选合适的课程、词典或示例，不必把每个问题都变成一次生成。' : 'If you have authorized ASL footage and can arrange review, start with the existing tool. For learning practice, choose a suitable lesson, dictionary or example first; every question does not need a generation job.'}</p>
      <p className="mt-3"><a className="text-indigo-700 underline" href={`${prefix}/tools/asl-video-translator`}>{zh ? '查看 ASL 视频翻译流程 →' : 'Review the ASL video translation workflow →'}</a></p>
      <p className="mt-3"><a className="text-indigo-700 underline" href={`${prefix}/blog/asl-resources`}>{zh ? '选择 ASL 学习资源 →' : 'Choose ASL learning resources →'}</a></p>
      <p className="mt-3 text-sm leading-6">{zh ? '还需要将已核对的内容制作成创作者素材？查看 ' : 'Need to turn reviewed content into creator assets? See '}<a className="text-indigo-700 underline" href={`${prefix}/use-cases/for-creators`}>{zh ? '创作者工作流' : 'creator workflows'}</a>{zh ? '；这不替代 ASL 语义审阅。' : '; this does not replace an ASL meaning review.'}</p>
    </div>
  </section>;
}
