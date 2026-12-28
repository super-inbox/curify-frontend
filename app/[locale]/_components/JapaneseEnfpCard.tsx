import Image from "next/image";

export default function JapaneseEnfpCard() {
  return (
    <figure className="mt-5 flex flex-col items-center gap-5 rounded-2xl border border-neutral-200 p-4 sm:flex-row sm:p-6">
      <Image
        src="/seo-previews/20261228/enfp-ja-trip.webp"
        width={1600}
        height={1600}
        unoptimized
        className="h-auto w-full max-w-xs rounded-xl sm:w-2/5"
        alt="ENFPの旅行計画の例。行き先が変わった理由を、友人と本人の視点で比較"
      />
      <figcaption className="min-w-0">
        <h2 className="text-xl font-semibold">ENFPの意外な一面｜旅行の計画を立てるとき</h2>
        <p className="mt-3 leading-relaxed text-neutral-700">
          「海に行こう」と決めた翌日、友だちが「山もいいね」と言ったら？
          行き先を変えたくなったのは、海に飽きたからではなく、みんなの希望をかなえたいからかもしれません。あなたなら、どう提案しますか？
        </p>
        <a className="mt-4 inline-block font-semibold text-purple-700 underline" href="/ja/nano-template/mbti-stereotype-vs-reality-infographic">
          タイプを選んで比較カードを作る →
        </a>
      </figcaption>
    </figure>
  );
}
