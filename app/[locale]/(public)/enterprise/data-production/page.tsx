import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Download } from "lucide-react";
import BusinessBrief from "@/app/[locale]/_components/BusinessBrief";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { SITE_URL } from "@/lib/constants";
import BusinessNavigation from "@/app/[locale]/_components/BusinessNavigation";
import { enterpriseLang } from "../copy";

type Props = { params: Promise<{ locale: string }> };
const route = "/enterprise/data-production";
const titles = {
  zh: "面向 AI 模型的定制训练与评测数据",
  en: "Custom Training and Evaluation Data for AI Models",
};
const summary = {
  zh: "我们为 AI 研发团队定制图像与视频配对数据、三维重建数据、专家评测任务和智能体操作轨迹。双方先用样本确认质量标准，再按约定规格批量生产。",
  en: "We create paired images and videos, 3D reconstructions, expert evaluation tasks and agent trajectories for AI teams. You review a sample batch with us before we produce the full dataset to your specifications.",
};
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = enterpriseLang((await params).locale);
  const languages = { en: SITE_URL + route, zh: SITE_URL + "/zh" + route };
  return {
    title: titles[lang],
    description: summary[lang],
    alternates: {
      canonical: languages[lang],
      languages: { ...languages, "x-default": languages.en },
    },
    twitter: {
      card: "summary_large_image",
      title: titles[lang],
      description: summary[lang],
      images: [SITE_URL + "/enterprise/data-production/motion.webp"],
    },
    openGraph: {
      title: titles[lang],
      description: summary[lang],
      url: languages[lang],
      images: [SITE_URL + "/enterprise/data-production/motion.webp"],
    },
  };
}

function Photo({
  name,
  alt,
  hero = false,
}: {
  name: string;
  alt: string;
  hero?: boolean;
}) {
  return (
    <Image
      src={"/enterprise/data-production/" + name + ".webp"}
      alt={alt}
      fill
      unoptimized
      priority={hero}
      className="object-cover"
    />
  );
}

export default async function DataProduction({ params }: Props) {
  const lang = enterpriseLang((await params).locale);
  const t = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const cases = [
    [
      "visual",
      t("图像与视频", "Image & video"),
      t("图像与视频编辑数据集", "Image and Video Editing Datasets"),
    ],
    [
      "motion",
      t("三维白模", "3D reconstruction"),
      t("视频与三维重建配对数据集", "Video-to-3D Reconstruction Datasets"),
    ],
    [
      "expert",
      t("专家任务", "Expert tasks"),
      t(
        "专家评测任务与评分标准",
        "Expert-Designed Evaluation Tasks and Rubrics",
      ),
    ],
    [
      "science",
      t("制药评测", "Pharma evaluation"),
      t(
        "制药与科学推理评测",
        "Pharmaceutical and Scientific Reasoning Evaluation",
      ),
    ],
    [
      "agents",
      t("智能体轨迹", "Agent traces"),
      t("智能体操作轨迹与工具调用数据", "Agent Trajectories and Tool-Use Data"),
    ],
  ];
  const contact = t("咨询数据样本", "Request a sample dataset");
  const messages = await getMessages({ locale: lang });
  const uses = [
    t(
      "用编辑前后的图像与视频训练模型按指令修改画面，并检验模型能否保留未指定修改的细节。",
      "Train editing models to follow instructions and check whether they preserve details outside the requested edit.",
    ),
    t(
      "我们把视频中的人物、物体和运镜重建为可编辑的三维场景。配对数据可用于训练和评测模型的空间理解、动作识别与视频生成能力。",
      "We reconstruct people, objects and camera movements as editable 3D scenes paired with reference videos. Teams can use these pairs to study spatial reasoning, human motion and video generation.",
    ),
    t(
      "用专家设计的任务和分项评分标准，比较模型在投资分析、预算编制等任务中如何处理假设、计算和证据。",
      "Compare how models handle assumptions, calculations and evidence in investment analysis and budgeting with expert-designed tasks and scoring rubrics.",
    ),
    t(
      "评测模型能否从科研文献中找到依据、复核计算，并说明结论成立的条件。",
      "Test whether a model can find evidence in a paper, verify calculations and explain when its conclusions hold.",
    ),
    t(
      "用多轮对话和工具调用记录，检验智能体能否记住客户要求、选择合适的工具，并根据返回结果完成任务。",
      "Use conversations and tool logs to check whether an agent remembers requirements, chooses the right tool and acts on its results.",
    ),
  ];
  const checks = [
    t(
      "核对修改区域、图层边界和应保持不变的物体。",
      "Check edited regions, layer boundaries and objects that should stay in place.",
    ),
    t(
      "逐帧核对动作、遮挡和切镜时间，标出无法从原片确认的细节。",
      "Check motion, occlusion and cuts frame by frame. Flag details the footage cannot confirm.",
    ),
    t(
      "复算关键数值，检查评分标准能否区分计算错误和推理遗漏。",
      "Recalculate key figures and check that the rubric distinguishes arithmetic errors from gaps in reasoning.",
    ),
    t(
      "用反例检验论证，分别记录总分和关键证据是否齐全。",
      "Test claims against counterexamples and report missing evidence separately from the total score.",
    ),
    t(
      "逐次匹配工具调用与返回，并核对最终结果是否满足客户最初的要求。",
      "Match each tool call to its result and check the final response against the original request.",
    ),
  ];
  const steps = [
    [
      t("提供需求与验收标准", "Share your requirements"),
      t(
        "说明模型任务、数据规模和评分要求。双方核对数据来源、使用授权及保密与安全要求。",
        "Describe the task, volume and scoring criteria. We review data sources, usage rights, confidentiality and security requirements with you.",
      ),
    ],
    [
      t("审核试制样本", "Review a sample batch"),
      t(
        "先约定试制范围和费用，再用一小批样本核对文件格式、标注和质量。",
        "Agree on sample scope and cost, then review a small batch for file formats, annotations and quality.",
      ),
    ],
    [
      t("确认质量与报价", "Agree on quality and pricing"),
      t(
        "根据样本反馈确定评分细则、抽检方式、批量报价和交付时间。",
        "Use your feedback to finalize the rubric, sampling plan, price and delivery schedule.",
      ),
    ],
    [
      t("批量制作与交付", "Begin batch production"),
      t(
        "按确认的规格分批制作、复核和交付，记录待确认项。",
        "We produce, review and deliver each batch to the agreed specifications and flag unresolved items.",
      ),
    ],
  ];
  const deliverables = [
    t(
      "分层 PSD、修图前后图对、操作录屏和同步对照样例。",
      "Layered PSDs, before-and-after pairs, editing recordings and synchronized comparisons.",
    ),
    t(
      "可编辑的 Blender 工程、原片、白模视频、同步对照视频及逐帧复核记录。",
      "An editable Blender scene, reference video, render, synchronized comparison and frame-level review log.",
    ),
    t(
      "任务说明、输入材料、参考解、分项评分标准与核验脚本。",
      "Task brief, inputs, reference solution, scoring rubric and verification scripts.",
    ),
    t(
      "题面、文献依据、参考解、六份答卷、分项评分和反例复算记录。",
      "Task, source paper, reference solution, six responses, score breakdowns and counterexample calculations.",
    ),
    t(
      "按任务关联脱敏对话、工具调用与返回、交付版本及复核状态，标明真实与模拟来源、缺失环节及授权范围。",
      "Redacted conversations, paired tool calls and results, revisions and review status, with provenance, gaps and permitted uses labeled.",
    ),
  ];
  const contents = [
    <>
      <p>
        {t(
          "把同一间客房修图前后的画面并排，检查床品褶皱、室内亮度和窗外细节，同时核对家具位置。操作录屏还能还原曲线调整、蒙版选择和局部涂抹的先后顺序。",
          "Compare the bedding, exposure and window detail while checking that the furniture stays in place. A screen recording shows when the editor changed the curves, selected a mask and brushed in local adjustments.",
        )}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {["before", "after"].map((name, i) => (
          <figure key={name}>
            <div className="relative aspect-[3/2] overflow-hidden rounded-xl">
              <Photo
                name={name}
                alt={
                  i
                    ? t("修后客房", "Retouched room")
                    : t("原始客房", "Original room")
                }
              />
            </div>
            <figcaption className="mt-1 text-sm">
              {i ? t("修后", "After") : t("修前", "Before")}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <figure>
          <div className="relative aspect-[720/295]">
            <Photo
              name="layers"
              alt={t("电商服装图层示例", "Fashion artwork layers")}
            />
          </div>
          <figcaption className="mt-3 text-sm">
            {t(
              "分层 PSD 保留底图、标题、副标题和标签，可逐层检查边界和遮挡。",
              "A layered PSD separates the photo, title, subtitle and labels for boundary and occlusion checks.",
            )}
          </figcaption>
        </figure>
        <figure className="flex items-start gap-4">
          <div className="relative aspect-[550/460] w-2/5 shrink-0">
            <Photo
              name="paired"
              alt={t("上原片，下白模", "Reference above a 3D reconstruction")}
            />
          </div>
          <figcaption className="text-sm">
            {t(
              "上方是原片，下方是同步白模。对照人物站位、转身和切镜时机。",
              "The reference above and reconstruction below show how reviewers check positions, turns and cuts.",
            )}
          </figcaption>
        </figure>
      </div>
    </>,
    <>
      <p>
        {t(
          "12 秒试片共 10 个镜头，按 24 fps 对照全部 288 帧。第 7 镜中，两人的前臂在第 151–153 帧靠近或重叠，第 154 帧开始分开。暗部细节不足，复核表把实际接触标为待确认。",
          "We checked all 288 frames across 10 shots in a 12-second clip at 24 fps. In shot seven, two forearms approach or overlap in frames 151–153 and separate at frame 154. The shadows obscure their depth, so reviewers marked physical contact as uncertain.",
        )}
      </p>
      <div className="relative aspect-[1100/466] overflow-hidden rounded-xl">
        <Photo
          name="lab"
          alt={t(
            "多镜头试片中的双色角色",
            "Color-coded characters in the multi-shot sample",
          )}
        />
      </div>
      <p>
        {t(
          "另一批返修包含 5 条视频，合计约 215 秒。每条独立交付原片、白模、上下同步对照和可编辑 Blender 工程。还可按帧记录镜头切点、可见性、动作事件与复核状态，区分观察事实和重建推断。",
          "A separate revision batch covered five videos totaling about 215 seconds. Each package included the reference, render, synchronized comparison and editable Blender project. Optional frame maps record cuts, visibility, events and review status, separating observations from reconstruction assumptions.",
        )}
      </p>
    </>,
    <>
      <p>
        {t(
          "宠物 AI 产品投资试题包含 20 项评分标准和 12 项推演核验。题设中，50 例答对 43 例是 86%，少对一例就降到 84%。满分答案还要解释样本量、选优偏差、拒答计数和独立复测方案。",
          "A pet AI investment exercise uses 20 scoring criteria and 12 verification checks. In the hypothetical test, 43 out of 50 is 86%, but one fewer correct answer drops it to 84%. Full credit requires addressing sample size, selection bias, abstentions and independent retesting.",
        )}
      </p>
      <p>
        {t(
          "财务题要求分别在 60 万和 100 万元现金上限下编制预算。复算两份方案，检查薪资覆盖期和首笔投入是否重复列支。",
          "A budgeting task uses cash limits of RMB 600,000 and RMB 1 million. Reviewers recalculate payroll coverage and check for double counting.",
        )}
      </p>
      <p>
        {t(
          "开源项目 DRAFT-Bench 可从冻结标注重算 100 条询价记录，99 条计分，1 条因运行故障排除。",
          "DRAFT-Bench replays scoring from frozen annotations. Of 100 inquiry runs, 99 were scored and one was excluded due to a runtime failure.",
        )}
      </p>
      <a
        className="inline-flex items-center gap-1 font-semibold text-purple-700 hover:underline"
        href="https://github.com/super-inbox/agentic-generation-benchmark"
      >
        DRAFT-Bench · GitHub <ArrowUpRight size={16} />
      </a>
    </>,
    <>
      <p>
        {t(
          "与制药专家共同设计的溶出档案审计题要求找出最少回查字段，并证明已列出全部最优方案。参考解需要回查两个字段，有两种组合。这里核查的是数据关联，不能据此判定制剂不合格。",
          "In an audit designed with pharmaceutical experts, models had to identify the smallest set of dissolution records to recheck and prove that all optimal solutions were listed. Two fields need review, with two valid combinations. This assesses data consistency only.",
        )}
      </p>
      <table className="w-full text-left text-sm">
        <caption className="pb-2 text-left font-semibold">
          {t(
            "同题独立作答，每款模型 3 次",
            "Independent attempts on one task, three per model",
          )}
        </caption>
        <thead className="bg-purple-50 text-purple-950">
          <tr>
            {[
              t("逐级要求", "Criterion"),
              t("模型 A", "Model A"),
              t("模型 B", "Model B"),
            ].map((x) => (
              <th key={x} className="whitespace-nowrap p-2" scope="col">
                {x}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[
            t("答对最少字段数", "Minimum count"),
            t("列全两套方案", "Both solutions"),
            t(
              "完整证明可行性与最优性",
              "Full proof of feasibility and optimality",
            ),
          ].map((x, i) => (
            <tr key={x} className="border-b border-neutral-200">
              <th scope="row" className="p-2 font-normal">
                {x}
              </th>
              <td className="p-2">3/3</td>
              <td className="p-2">{2 - i}/3</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {t(
          "模型 B 的一份答卷列全了方案，但反例推翻了它给出的最大值。总分 9/10 超过 8 分门槛，三项关键证据却未全部拿到满分。",
          "One answer from model B listed both solutions, but a counterexample disproved its claimed maximum. It cleared the 8-point threshold with 9/10 while missing full credit on a mandatory proof criterion.",
        )}
      </p>
      <p className="text-sm">
        {t(
          "同一题面及 13 页论文，禁用外部计算工具，评分者知晓模型身份。仅为单题初测，迁移规则为题设。",
          "Both models received the same prompt and 13-page paper without external computation tools. Grading was unblinded. This pilot covers one task with custom migration rules. ",
        )}
        <a
          className="underline"
          href="https://doi.org/10.3390/molecules191016824"
        >
          de Oliveira et al., Molecules (2014)
        </a>
      </p>
    </>,
    <>
      <p>
        {t(
          "客户先询问小程序上架和页面美化的报价，随后要求挑选案例。17 次工具调用都有对应返回。复核时既要追溯报价依据，也要确认推荐作品仍覆盖最初两项需求。",
          "A customer asked for a quote for mini-app publication and visual updates, then requested examples. Each of 17 tool calls had a matching result. Reviewers traced pricing back to its sources and checked that the recommendations still addressed both requests.",
        )}
      </p>
      <p>
        {t(
          "模拟询价覆盖 40 个场景、100 条运行记录，用于检查追问和多轮记忆。客房修图的 7 个版本则用于辨别客户提出的床品要求与制作方自行尝试的色调变化。",
          "Across 40 simulated scenarios, 100 runs test clarification and recall. Seven hotel retouching versions test whether the agent distinguishes requested bedding edits from color experiments initiated by the editor.",
        )}
      </p>
    </>,
  ];
  return (
    <main
      lang={lang}
      className="mx-auto max-w-[1160px] px-5 pb-10 text-neutral-900 sm:px-10"
    >
      <BusinessNavigation />
      <header className="mb-10 grid items-center gap-8 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
        <div className="@container min-w-0">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-purple-700">
            {t("Curify AI / 数据生产", "Curify AI / Training data")}
          </p>
          <h1 className="text-[clamp(2rem,7.1cqi,3rem)] font-extrabold leading-tight tracking-tight">
            {titles[lang]}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-neutral-600">
            {summary[lang]}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-5 text-sm font-semibold">
            <a
              href="#pilot"
              className="inline-flex items-center gap-2 rounded-full bg-purple-700 px-5 py-3 text-white hover:bg-purple-800"
            >
              {contact}
              <ArrowRight size={16} />
            </a>
            <a
              href="/enterprise/data-production/Curify-AI-ZH.pdf"
              download
              className="inline-flex items-center gap-2 text-purple-700 hover:underline"
            >
              <Download size={16} />
              {t("下载中文 PDF", "Download PDF (Chinese)")}
            </a>
          </div>
        </div>
        <div className="relative aspect-[1.6] overflow-hidden rounded-2xl bg-neutral-900">
          <Photo
            name="motion"
            hero
            alt={t(
              "红蓝角色在场景中操作道具",
              "Red and blue characters interacting with a prop",
            )}
          />
          <div className="absolute bottom-0 right-0 w-2/5 overflow-hidden rounded-tl-xl border-l-4 border-t-4 border-white aspect-[1100/466]">
            <Photo
              name="water"
              hero
              alt={t("水下镜头中的角色", "Underwater scene")}
            />
          </div>
        </div>
      </header>
      <div className="grid gap-8 border-t border-neutral-200 py-10 lg:grid-cols-[240px_1fr] lg:gap-14">
        <nav
          aria-label={t("案例目录", "Cases")}
          className="flex flex-wrap gap-x-5 gap-y-3 self-start lg:sticky lg:top-28 lg:flex-col lg:gap-5"
        >
          <span className="w-full text-xs font-bold uppercase tracking-widest text-neutral-500">
            {t("案例目录", "Case studies")}
          </span>
          {cases.map(([id, label], i) => (
            <a
              key={id}
              href={"#" + id}
              className="text-sm font-semibold hover:text-purple-700"
            >
              <span className="mr-2 font-mono text-purple-600">0{i + 1}</span>
              {label}
            </a>
          ))}
        </nav>
        <div className="min-w-0">
          {cases.map(([id, label, title], i) => (
            <section
              key={id}
              id={id}
              className="mb-10 scroll-mt-28 border-b border-neutral-200 pb-10"
            >
              <p className="text-sm font-semibold text-purple-700">
                0{i + 1} / {label}
              </p>
              <h2 className="mb-5 mt-2 text-2xl font-bold sm:text-3xl">
                {title}
              </h2>
              <p className="mb-5 text-lg leading-7">{uses[i]}</p>
              <h3 className="mb-2 font-semibold">
                {t("项目示例", "Sample project")}
              </h3>
              <div className="space-y-5 leading-7 text-neutral-700">
                {contents[i]}
              </div>
              <h3 className="mb-2 mt-5 font-semibold">
                {t("质量检查", "Quality checks")}
              </h3>
              <p className="leading-7 text-neutral-700">{checks[i]}</p>
              <div className="mt-6 border-l-2 border-teal-600 bg-teal-50 px-4 py-3 text-sm leading-6 text-teal-950">
                <strong className="block">
                  {t("交付内容示例", "Sample deliverables")}
                </strong>
                {deliverables[i]}
              </div>
            </section>
          ))}
        </div>
      </div>
      <section aria-labelledby="data-process" className="mt-6">
        <h2 id="data-process" className="text-3xl font-bold">
          {t("如何开展数据合作", "How to start a data project")}
        </h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([name, body], i) => (
            <li key={name} className="border-t-2 border-purple-200 pt-4">
              <span className="font-mono text-sm text-purple-700">
                0{i + 1}
              </span>
              <h3 className="my-2 text-lg font-semibold">{name}</h3>
              <p className="leading-7 text-neutral-600">{body}</p>
            </li>
          ))}
        </ol>
      </section>
      <NextIntlClientProvider
        locale={lang}
        messages={{ contact: messages.contact }}
      >
        <BusinessBrief
          id="pilot"
          title={t(
            "提交训练与评测数据需求",
            "Tell us about your data requirements",
          )}
          intro={t(
            "请留下邮箱，说明模型任务、样本数量和验收要求。我们会与你确认试制范围、交付格式和报价。",
            "Tell us what your model needs to do, how many examples you need and how you’ll assess them. We’ll follow up by email to discuss the sample size, file formats and pricing.",
          )}
          source={`business:${lang}:data-production:pilot`}
          subject={titles[lang]}
          cta={contact}
          note={t(
            "任务类型、预期规模、验收要求（选填）",
            "Task, expected volume and acceptance criteria (optional)",
          )}
        />
      </NextIntlClientProvider>
    </main>
  );
}
