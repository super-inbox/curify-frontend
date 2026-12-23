import type { IntentReading } from "@/app/[locale]/_components/IntentReadingSection";

const tree = "template-beauty-step-by-step-guide-christmas-tree-nails";
const snow = "template-beauty-step-by-step-guide-snowflake-nails";

export function getWinterGuide(locale: string, id: string) {
  if (locale !== "en" && locale !== "zh") return null;
  const zh = locale === "zh";
  const root = zh ? "/zh" : "";
  if (id === "template-vocabulary-christmas-en-zh") {
    const reading: IntentReading = {
      heading: zh ? "看图猜词：你能记住几个？" : "Can you name all eight pictures?",
      intro: zh ? "遮住文字，指着图片说出中文。再看拼音检查声调。雪人和雪花的第一个字有什么共同点？" : "Cover the labels, point to each picture and say the Mandarin word. Check the tones below. Which two words start with xuě?",
      sections: [
        { title: "Santa Claus · Reindeer", text: "圣诞老人 shèngdàn lǎorén · 驯鹿 xùnlù" },
        { title: "Christmas tree · Wreath", text: "圣诞树 shèngdànshù · 花环 huāhuán" },
        { title: "Gift · Stocking", text: "礼物 lǐwù · 长筒袜 chángtǒngwà" },
        { title: "Snowman · Snowflake", text: "雪人 xuěrén · 雪花 xuěhuā" },
      ],
      links: [
        { label: zh ? "制作冬季中英词卡" : "Make a winter vocabulary poster", href: root + "/nano-template/vocabulary?language_pair=en-zh&topic_name=Winter#reproduce" },
        { label: zh ? "浏览更多词卡" : "Browse vocabulary examples", href: root + "/topics/vocabulary" },
      ],
    };
    return {
      title: zh ? "圣诞节中英词汇卡：8 个常用词和拼音" : "Christmas Vocabulary in Chinese – 8 Words with Pinyin",
      description: zh ? "对照图片、英文和拼音学八个圣诞词。换个主题或语言组合，制作自己的词卡。" : "Learn eight Mandarin Christmas words with pictures, English and pinyin. Change the topic or language pair to make your own poster.",
      metaDescription: zh ? "用圣诞树、驯鹿和雪花等八张图学习中英文词汇，借助拼音和看图猜词练习声调。" : "Learn eight Christmas words in Mandarin Chinese with pictures, pinyin and English. Try a picture quiz, then make a poster for a new theme.",
      reading,
    };
  }
  if (id !== tree && id !== snow) return null;
  const isTree = id === tree;
  const title = isTree
    ? (zh ? "短甲圣诞树美甲九步教程" : "Christmas Tree Nails for Short Nails – Step by Step")
    : (zh ? "蓝底白色雪花美甲九步教程" : "Snowflake Nail Art Step by Step – Blue Winter Nails");
  const description = isTree
    ? (zh ? "用一条绿色折线在短甲上画圣诞树，再加金色树顶和红色挂饰。可修改配色和甲型。" : "Paint a Christmas tree on short nails with a green zigzag, gold topper and red dots. Change the colors or nail shape to make your own guide.")
    : (zh ? "在蓝色甲面上用三条白线画出六角雪花，再加分枝和雪点。可修改图案和底色。" : "Turn three white lines into a six-arm snowflake on blue nails. Follow the nine illustrated steps or change the motif and base color.");
  const reading: IntentReading = {
    heading: zh ? "从底色到封层" : "From base color to top coat",
    intro: zh ? "修整甲形，涂底油和底色。等底色干透再用细笔画图案。" : "Shape the nail, apply base coat and paint the background. Let it dry before switching to a fine nail brush.",
    sections: [
      { title: zh ? "画主体" : "Build the shape", text: isTree
        ? (zh ? "在裸粉色甲面上从树尖往下画绿色折线，每次转弯都加宽一点。下方留出树干的位置。" : "On a nude pink base, start at the tip of the tree. Widen each turn of the green zigzag and leave room below for a short gold trunk.")
        : (zh ? "在蓝底上画白色竖线，再画两条斜线穿过同一个中点，形成六条雪花臂。" : "Draw a vertical white line on the blue base. Cross it with two diagonals through the same midpoint to form six arms.") },
      { title: zh ? "加细节" : "Add the details", text: isTree
        ? (zh ? "画出金色树干，树尖点金色圆点，再沿折线点红色挂饰。干透后涂亮油。" : "Add the gold trunk and a gold dot at the top. Scatter small red dots along the zigzag. Let the design dry before adding top coat.")
        : (zh ? "靠近每条雪花臂的末端各画两笔小分枝，周围点白色雪点。干透后涂亮油。" : "Add two tiny branches near each tip. Dot the space around the snowflake with white polish. Let it dry before applying top coat.") },
    ],
    links: [{ label: isTree ? (zh ? "试试雪花" : "Try snowflake nails") : (zh ? "试试圣诞树" : "Try Christmas tree nails"),
      href: root + "/nano-template/beauty-step-by-step-guide/example/" + (isTree ? snow : tree) }],
  };
  return { title, description, metaDescription: description, reading };
}
