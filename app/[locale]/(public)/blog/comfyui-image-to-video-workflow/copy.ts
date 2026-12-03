export const copy = {
  "en": {
    "title": "ComfyUI Image-to-Video Workflow: Product Shots and QA",
    "description": "Build a ComfyUI image-to-video workflow from product photos. Compare a public graph with a real Curify production case, including controls and review limits.",
    "intro": "A product video can move smoothly while showing the wrong mechanism. Before animating a photograph, decide whether the shot needs to show appearance or explain how a product opens, folds or connects.",
    "sibling": "Our ZEELUM backpack production notes show why this distinction matters.",
    "method": "Source review · December 3, 2026. We inspected a downloaded 14-node Comfy workflow and compared its decisions with our existing ZEELUM production records. We did not run the Comfy graph. The examples use different inputs, so this is a workflow analysis rather than an output-quality benchmark.",
    "answerTitle": "What does an image-to-video workflow need?",
    "answer": "It needs an input image, a video model or service, motion instructions and an output stage. Product work adds two decisions: which approved still enters the video stage, and whether the moving product still matches the reference. A connected graph helps repeat settings; the acceptance decision still needs evidence.",
    "steps": [
      {
        "title": "1. Define the shot before choosing a video model",
        "body": "Write the intended action and the details that must survive it. A camera orbit can show the surface of a bag. Showing the lower compartment opening also needs a reference that reveals its construction. In the ZEELUM trial, the supplied open-compartment view answered a question that an exterior photograph could not.",
        "example": "Shot brief: product-only backpack; no hands; show the lower compartment opening. Preserve silhouette, zipper tracks, seams and lettering. Request missing interior views before generation.",
        "gotcha": "If the mechanism is hidden in every input, a plausible-looking opening can still be invented. Use an appearance-led shot or obtain another view."
      },
      {
        "title": "2. Download a ComfyUI workflow and inspect its connections",
        "body": "Open the official product-photography workflow linked below and use its offered download. In ComfyUI, load the downloaded workflow and inspect the photography, editing and video groups before executing anything. The snapshot we reviewed contains 14 nodes. Its video stage receives an image from a separate LoadImage node, not directly from the image-edit outputs.",
        "example": "Handoff in the reviewed graph: generate or edit stills → review and save a selected still → load that still into the video group's LoadImage node → request video.",
        "gotcha": "A graph containing three production stages does not mean the stages run as one unattended batch. Record where an operator selects the approved image."
      },
      {
        "title": "3. Check the execution path and service requirements",
        "body": "Inspect each model or service node and its requirements in your environment. This graph includes OpenAI image nodes and a ByteDance video node. Its saved video selection is Seedance 2.0; the image nodes select gpt-image-2. These are settings in the downloaded graph, not models we installed or tested. Check current access and credit requirements with the provider before running.",
        "example": "Run record: workflow source and download date; ComfyUI environment; node dependencies; selected model/service; input filename; prompt; output settings; seed; output file or error; charged credits.",
        "gotcha": "Running the ComfyUI interface locally does not make API-backed generation free or local. The official Wan2.2 tutorial is a separate model workflow, not a substitute filename set for this graph."
      },
      {
        "title": "4. Load the approved still and request one specific motion",
        "body": "At the video group's image input, load the still you have checked. Inspect the first- and last-frame connections rather than inferring them from the node name. Our snapshot connects only the first frame. Its saved request is a seven-second, 720p orbit with adaptive aspect ratio. Those settings describe the request; they do not establish an actual generated result.",
        "example": "Saved motion prompt: “Camera slowly orbits left to right around the subject, one continuous take, no cuts.” Start with one camera movement. If the shot needs a product action, supply references for that action and review it separately.",
        "gotcha": "A node supporting a last frame does not mean one is connected. Save the actual graph and request settings with each output so another reviewer can reconstruct what happened."
      },
      {
        "title": "5. Review the whole sequence against the product references",
        "body": "Play the clip, pause at the action and compare the beginning, transition and ending. Check lettering, silhouette, zipper paths, fabric opacity and whether the mechanism can be understood. The ZEELUM records include an early failure where dark fabric or lining appeared translucent: the clip needed a physical-product check, not only a visual-style check.",
        "example": "Review log: time or frame → observed defect → reference view → accept / reject / revise. For an opening shot, trace which panel moves and whether the revealed space agrees with the supplied interior photograph.",
        "gotcha": "An ImageCompare node or an attractive first frame does not certify a video. Keep rejected attempts and their reasons; our batch-product QA case shows the same discipline for still images."
      },
      {
        "title": "6. Choose a production path that fits the shot",
        "body": "Use a configurable graph when you need control over inputs, settings and repeatable handoffs. Use a self-serve tool when its available controls match the task. For a product feature sequence, budget for reference preparation, shot selection and editing. The ten-second ZEELUM demo was assembled through a custom multi-step process.",
        "example": "Next decision: can the existing tool express this shot with the available references? If yes, test one output and review it. If not, prepare a production brief with the action, reference views, duration, ratios and batch size.",
        "gotcha": "The public ZEELUM result does not promise one-click reproduction in Curify's product-video tool. Its production case explains the extra preparation and review."
      }
    ],
    "sourceLabel": "Official product-photography workflow and download",
    "wanLabel": "Separate reference: official Wan2.2 video tutorial",
    "compareTitle": "Which workflow fits a product image-to-video task?",
    "headers": [
      "Path",
      "Useful when",
      "What to check"
    ],
    "rows": [
      [
        "Reviewed Comfy advertising graph",
        "You want photography, editing and a configurable video request in one workspace.",
        "The approved-still handoff is manual. API access and credits need checking; we have not measured runtime or output quality."
      ],
      [
        "Native-model ComfyUI workflow, such as Wan2.2",
        "You want to manage the model setup described in its own official tutorial.",
        "Hardware, exact model files and dependencies belong to that workflow. We did not run it here."
      ],
      [
        "Curify product-video tool",
        "You want to start with the controls available in the current self-serve interface.",
        "Test whether those controls express the required shot. A successful simple animation does not validate a mechanism sequence."
      ],
      [
        "Custom ZEELUM production process",
        "You need reference preparation, multiple feature shots and editorial selection.",
        "This is an existing custom demo with different inputs. It is not a controlled comparison with the downloaded graph."
      ]
    ],
    "videoTitle": "How the ZEELUM photos became a feature video",
    "videoIntro": "The photography studio requested a bag-only sequence without hands. We used supplied exterior views and an actual open-compartment view, prepared relit studio frames, generated motion, selected usable shots and assembled the feature sequence. Checking seams, lettering and the opening action mattered at every handoff.",
    "videoCaption": "Existing ZEELUM V10 demo · 10 seconds · silent · AI-assisted custom production. This is the Curify case output, not output from the Comfy graph reviewed above; it does not represent client campaign approval.",
    "caseLink": "Read the references, preparation and revision notes",
    "pitfallsTitle": "Three product-video mistakes to catch before export",
    "pitfalls": [
      [
        "A smooth orbit substitutes for the requested action",
        "Write the action into the shot brief and check that a viewer can identify it without reading the caption."
      ],
      [
        "The generated still passes directly into motion without review",
        "Insert a selected-still checkpoint. Inspect product geometry and text before spending another generation on video."
      ],
      [
        "The export looks good only at its first frame",
        "Review the action transition and final state. Reject warped hardware, changing labels or an interior that conflicts with the supplied reference."
      ]
    ],
    "calloutTitle": "Use the product brief to choose your next step",
    "callout": "Curify's product-video tool provides a self-serve starting point. The ZEELUM feature sequence used additional production work. Teams planning several products can use our DTC-brand workflow overview and batch QA case to define inputs, review rules and revision scope before requesting a custom sample.",
    "persona": "Visual production for DTC brands",
    "qa": "See the batch product-image QA case",
    "business": "Discuss a custom production brief",
    "faqTitle": "ComfyUI image-to-video workflow FAQ",
    "faq": [
      [
        "Where can I download the workflow reviewed here?",
        "Use the official product-photography workflow page linked in step 2 and its offered download. Our findings refer to the snapshot retrieved on December 3, 2026. Keep its attribution and check the current requirements; we do not redistribute the graph."
      ],
      [
        "Is this a free, fully local ComfyUI workflow?",
        "We have not established a free local execution path for this graph. Its image and video nodes call services with their own access and credit requirements. Other ComfyUI workflows can use locally installed models; inspect the requirements of the one you select."
      ],
      [
        "Does an image-to-video model understand how a product opens?",
        "A generated opening can look believable while contradicting the product. Provide reference views showing the mechanism and compare the moving panels, zipper paths and interior with those views."
      ],
      [
        "Can I compare ComfyUI and Curify using different inputs?",
        "You can compare the stages, controls and manual decisions. Different inputs and production processes do not establish which system produces better output, is faster or costs less."
      ],
      [
        "Can the Curify tool recreate the ZEELUM demo in one click?",
        "The published ZEELUM demo used a custom process with prepared frames, shot selection and editing. Check the current tool's controls for your own task; the case is not a one-click template."
      ],
      [
        "What should I check before using a clip in a product listing?",
        "Review product identity, labels, materials, geometry, moving parts and the final state against authorized references. Confirm rights to the source material and approval for the specific intended use."
      ]
    ],
    "end": "Start with one shot whose action you can verify. Save its references and settings, review the full clip, and expand the batch only after the selected shot meets the brief.",
    "heroAlt": "Diagram showing Comfy still generation, manual approval and loading, video request and sequence review",
    "heroLabel": "Explore the product video tool",
    "heroCaption": "Our diagram of the reviewed graph's production handoff, not generated output. The selected still must be loaded into the video stage; the article separates source inspection from the existing Curify demo."
  },
  "zh": {
    "title": "ComfyUI 图生视频工作流：商品镜头、交接与质检",
    "description": "从商品照片梳理 ComfyUI 图生视频工作流，核查公开节点图中的手动交接，并结合 ZEELUM 背包功能短片解释输入、动作、返修与质检。",
    "intro": "商品视频可以运镜流畅，却把产品的开合方式做错。开始图生视频前，先确定镜头是展示外观，还是解释产品如何打开、折叠或连接：这两种任务需要的参考图与验收方法不同。",
    "sibling": "ZEELUM 背包的真实制作记录说明了这个区别。",
    "method": "源码核查 · 2026 年 12 月 3 日。我们下载并检查了一份含 14 个节点的 Comfy 工作流，再对照已有 ZEELUM 制作记录。此次没有运行 Comfy 工作流；两边输入不同，本文比较制作流程与决策，不评比输出质量。",
    "answerTitle": "商品图生视频工作流需要什么？",
    "answer": "基本链路是输入图片、视频模型或服务、动作指令和输出。商品制作还要明确两个决定：哪张已审核的静帧进入视频阶段，以及运动后的产品是否仍与参考一致。节点图有助于重复配置，验收仍需要逐项证据。",
    "steps": [
      {
        "title": "1. 先确定镜头，再选择模型",
        "body": "写清动作与必须保留的细节。环绕运镜可以展示包的外观；下层隔仓打开则需要能看清结构的参考。ZEELUM 项目中，客户提供的真实打开图，回答了仅凭外观照无法确定的问题。",
        "example": "镜头简报：只拍背包，不出现手；展示下部隔仓打开。保留轮廓、拉链轨迹、缝线与字样。开始生成前补齐看不到的内部结构。",
        "gotcha": "如果全部输入都遮住了机构，生成的开合即便自然，也可能是虚构的。先补参考，或改成外观展示镜头。"
      },
      {
        "title": "2. 下载 ComfyUI 工作流，先检查接线",
        "body": "打开下方官方商品摄影工作流，用页面提供的下载入口取得文件。在 ComfyUI 载入后，先看摄影、编辑和视频三个分组，再决定执行。我们核查的版本包含 14 个节点；视频输入来自独立的 LoadImage 节点，并没有直接接上前面的修图输出。",
        "example": "该版本的实际交接：生成或修改静帧 → 人工审核并保存选图 → 在视频分组的 LoadImage 节点载入选图 → 请求视频。",
        "gotcha": "一张节点图包含三个阶段，不等于全自动批量流水线。要把谁来选图、在哪里交接写清楚。"
      },
      {
        "title": "3. 确认环境、模型与服务要求",
        "body": "逐个检查模型或服务节点的依赖与访问要求。该图包含 OpenAI 图片节点及 ByteDance 视频节点，保存的视频选择为 Seedance 2.0，图片模型为 gpt-image-2。这些是图中的配置，不代表我们已经安装或测试这些模型。执行前查看当前服务权限与积分要求。",
        "example": "运行记录字段：工作流来源与下载日期、ComfyUI 环境、节点依赖、模型或服务、输入文件、提示词、输出设置、随机种子、输出或报错、实际扣费。",
        "gotcha": "界面在本地运行，不代表 API 生成免费或在本地完成。官方 Wan2.2 教程是另一套模型工作流，不能把模型文件名直接套进这张图。"
      },
      {
        "title": "4. 载入已审核静帧，一次指定一种运动",
        "body": "在视频分组的图片输入处，载入已通过检查的静帧。检查首帧、尾帧是否真正接线，不要只看节点名称。我们下载的版本只连接首帧；配置请求为 7 秒、720p、自适应比例的环绕镜头。这说明请求设置，不证明已经生成对应结果。",
        "example": "保存的运动提示词是：Camera slowly orbits left to right around the subject, one continuous take, no cuts. 先验证一种运镜；涉及产品开合时，另行提供动作参考并验收。",
        "gotcha": "节点支持尾帧，不等于当前已连接尾帧。把实际节点图与请求设置随输出保存，方便复核。"
      },
      {
        "title": "5. 对照产品参考，检查整个动作过程",
        "body": "播放视频，在动作发生处暂停，对比起始、过渡和结束状态。检查文字、轮廓、拉链路径、面料是否透光，以及动作能否被看懂。ZEELUM 的早期试片曾把深色面料或内衬做成半透明，需要检查物理结构，不能只看风格。",
        "example": "质检记录：时间或帧号 → 具体问题 → 对应参考图 → 通过／拒收／返修。开合镜头要检查哪块面板在动，露出的空间是否与真实内部照片一致。",
        "gotcha": "出现 ImageCompare 节点，或首帧好看，都不代表视频通过验收。保留失败稿及理由；商品图批量 QA 案例也使用同样的记录思路。"
      },
      {
        "title": "6. 按镜头需求选择制作路径",
        "body": "需要控制输入、参数与交接时，可以用可配置节点图；现有自助工具的控制项能表达任务时，先用工具做单条验证。产品功能短片通常还需要参考整理、选镜头与剪辑。ZEELUM 的 10 秒试片来自定制多步制作。",
        "example": "下一步先判断：现有控制项能否配合参考图表达这个动作？可以就试一条并验收；不可以就整理动作、参考视角、时长、比例及批量数量，形成制作简报。",
        "gotcha": "公开 ZEELUM 结果不代表 Curify 商品视频工具能一键复现。案例页说明了额外的准备与审核过程。"
      }
    ],
    "sourceLabel": "官方商品摄影工作流及下载入口",
    "wanLabel": "另一套参考：官方 Wan2.2 视频教程",
    "compareTitle": "商品图生视频，该选哪条制作路径？",
    "headers": [
      "路径",
      "适合的需求",
      "需要核实"
    ],
    "rows": [
      [
        "本次核查的 Comfy 广告工作流",
        "希望在一个工作区里配置摄影、修图和视频请求。",
        "选图到视频之间需人工交接；服务权限与积分另查。本次没有测量运行或输出质量。"
      ],
      [
        "Wan2.2 等原生模型 ComfyUI 工作流",
        "希望自行管理官方教程所列的模型环境。",
        "硬件、模型文件与依赖以该教程为准；本次没有运行。"
      ],
      [
        "Curify 商品视频工具",
        "希望从当前自助界面提供的控制项开始。",
        "先验证能否表达所需镜头；简单动画成功不代表开合机构准确。"
      ],
      [
        "ZEELUM 定制制作流程",
        "需要整理参考、生成多个功能镜头并剪辑选择。",
        "这是不同输入的既有定制试片，不构成与下载工作流的同条件对比。"
      ]
    ],
    "videoTitle": "ZEELUM 如何从商品照片得到功能短片",
    "videoIntro": "摄影工作室希望只展示背包、不出现手，并看清开合与内部。我们使用客户提供的外观照片及真实隔仓打开图，准备棚拍感重打光静帧，再生成运动、选择可用镜头并剪辑。每次交接都要核对缝线、字样与开合动作。",
    "videoCaption": "已有 ZEELUM V10 试片 · 10 秒 · 无声 · AI 辅助定制制作。这是 Curify 案例输出，不是上文 Comfy 图的运行结果，也不代表客户广告投放验收。",
    "caseLink": "查看参考图、制作准备与修订记录",
    "pitfallsTitle": "导出前，抓住三类商品视频问题",
    "pitfalls": [
      [
        "用流畅运镜替代客户要求的动作",
        "把动作写入镜头简报，确认观众不看说明也能辨认动作。"
      ],
      [
        "生成静帧未经检查就进入视频",
        "增加选图审核关口，先核对结构与文字，再投入下一次视频生成。"
      ],
      [
        "只看首帧，没有检查过渡",
        "逐段看动作和结束状态，拒收变形五金、变化的标签或与参考不符的内部。"
      ]
    ],
    "calloutTitle": "用制作简报决定下一步",
    "callout": "Curify 商品视频工具可作为自助试做起点；ZEELUM 功能片包含额外制作。需要多个商品的团队，可以结合 DTC 品牌制作入口和批量 QA 案例，先确定输入、审核规则及返修范围，再讨论定制试片。",
    "persona": "DTC 品牌视觉制作",
    "qa": "查看批量商品图 QA 案例",
    "business": "讨论定制制作简报",
    "faqTitle": "ComfyUI 图生视频工作流常见问题",
    "faq": [
      [
        "在哪里下载本文核查的工作流？",
        "使用第 2 步的官方商品摄影工作流页面及其下载入口。本文对应 2026 年 12 月 3 日下载版本。保留来源并核对最新要求；我们不转载该节点图文件。"
      ],
      [
        "它是免费、完全本地的工作流吗？",
        "本次没有验证免费本地执行路径。该图的图片与视频节点涉及服务权限和积分。其他 ComfyUI 工作流可使用本地模型，应分别查看所选方案的要求。"
      ],
      [
        "图生视频模型能理解产品怎么打开吗？",
        "生成动作看似合理，也可能与实际产品矛盾。应提供机构参考，并逐项检查移动面板、拉链路径及露出的内部。"
      ],
      [
        "不同输入可以比较 ComfyUI 和 Curify 吗？",
        "可以比较阶段、控制项及人工决策；不能据此判断哪一方画质更好、更快或更便宜。"
      ],
      [
        "Curify 工具能一键复现 ZEELUM 视频吗？",
        "该试片使用准备静帧、选镜头与剪辑的定制流程。请根据当前工具控制项判断自己的任务；案例不是一键模板。"
      ],
      [
        "用于商品详情页之前要检查什么？",
        "对照已授权参考，检查身份、标签、材质、结构、运动部件和结束状态；确认原始素材的使用权及具体发布用途的批准。"
      ]
    ],
    "end": "先做一个能验证动作的镜头，保存参考和配置，检查完整视频。单镜头符合简报后，再扩展批量。",
    "heroAlt": "Comfy 静帧生成、人工审核载入、视频请求及序列质检的流程示意",
    "heroLabel": "查看商品视频工具",
    "heroCaption": "我们绘制的工作流交接示意，不是生成结果。选中的静帧需要重新载入视频阶段；正文区分源码核查与已有 Curify 试片。"
  }
} as const;
