import Image from "next/image";

const cards = {
  "mbti-enfp": {
    src: "/seo-previews/20261228/enfp-ja-trip.webp",
    alt: "ENFPの旅行計画の例。行き先が変わった理由を、友人と本人の視点で比較",
    heading: "ENFPの意外な一面｜旅行の計画を立てるとき",
    story: "「海に行こう」と決めた翌日、友だちが「山もいいね」と言ったら？ 行き先を変えたくなったのは、海に飽きたからではなく、みんなの希望をかなえたいからかもしれません。あなたなら、どう提案しますか？",
  },
  "mbti-istp": {
    src: "/seo-previews/20270101/istp-ja-trip.webp",
    alt: "ISTPの旅先での行動例。急に黙った友人は次の電車を調べていた",
    heading: "ISTPの意外な一面｜電車に乗り遅れたとき",
    story: "乗るはずの電車が目の前で発車。みんなが慌てる中、ひとりだけスマホを見ています。次の電車とバスの到着時刻を比べていたのです。「別の行き方を調べるね」と先に伝えたら、周りの印象はどう変わるでしょう？",
  },
  "mbti-isfp": {
    src: "/seo-previews/20270101/isfp-ja-trip.webp",
    alt: "ISFPの旅先での行動例。立ち止まった理由は夕方の光を絵に残すため",
    heading: "ISFPの意外な一面｜夕暮れの路地で",
    story: "駅に向かう途中、白い壁に映った木の影を見て足を止めます。友人には休憩に見えても、本人は今だけの色をスケッチしたいのかもしれません。旅先であなたが立ち止まるのはどんなときですか？",
  },
  "mbti-entj": {
    src: "/seo-previews/20270101/entj-ja-trip.webp",
    alt: "ENTJの旅行計画の例。自由な時間を確保するために先に予定を決める",
    heading: "ENTJの意外な一面｜先に予約する理由",
    story: "行きたい場所を聞いた翌朝には、もう美術館の予約が完了。予定を詰めたいように見えても、朝一番の入場枠を取ったのは午後を丸ごと自由にするためでした。あなたならどこまで決めておきますか？",
  },
};

export function japaneseTypeCard(locale: string, slug: string) {
  return locale === "ja" && Object.hasOwn(cards, slug) ? cards[slug as keyof typeof cards] : null;
}

export default function JapaneseTypeCard({ card }: { card: (typeof cards)[keyof typeof cards] }) {
  return (
    <figure className="mt-5 flex flex-col items-center gap-5 rounded-2xl border border-neutral-200 p-4 sm:flex-row sm:p-6">
      <Image
        src={card.src}
        width={1600}
        height={1600}
        unoptimized
        className="h-auto w-full max-w-xs rounded-xl sm:w-2/5"
        alt={card.alt}
      />
      <figcaption className="min-w-0">
        <h2 className="text-xl font-semibold">{card.heading}</h2>
        <p className="mt-3 leading-relaxed text-neutral-700">
          {card.story}
        </p>
        <a className="mt-4 inline-block font-semibold text-purple-700 underline" href="/ja/nano-template/mbti-stereotype-vs-reality-infographic">
          タイプを選んで比較カードを作る →
        </a>
      </figcaption>
    </figure>
  );
}
