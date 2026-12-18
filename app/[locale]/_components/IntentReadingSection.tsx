import Link from "next/link";

export type IntentReading = {
  heading: string;
  intro: string;
  sections: { title: string; text: string }[];
  links: { label: string; href: string }[];
};

const toggleLabels: Record<string, [string, string]> = {
  en: ["Read more", "Show less"], zh: ["展开全文", "收起全文"],
  ru: ["Читать полностью", "Свернуть"], fr: ["Lire la suite", "Réduire"],
  es: ["Leer más", "Mostrar menos"], de: ["Mehr lesen", "Weniger anzeigen"],
  ja: ["続きを読む", "閉じる"], ko: ["더 읽기", "접기"],
  hi: ["और पढ़ें", "कम दिखाएँ"], tr: ["Devamını oku", "Daha az göster"],
};

/** Native disclosure retains the complete authored text in server HTML. */
export default function IntentReadingSection({ content, locale = "en" }: { content: IntentReading; locale?: string }) {
  const [expand, collapse] = toggleLabels[locale] ?? toggleLabels.en;
  return <section className="mb-6 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
    <h2 className="text-xl font-semibold text-neutral-900">{content.heading}</h2>
    <details className="group/reading mt-3">
      <summary className="cursor-pointer list-none rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-700 [&::-webkit-details-marker]:hidden">
        <span className="max-w-4xl line-clamp-3 text-sm leading-7 text-neutral-700 group-open/reading:line-clamp-none">{content.intro}</span>
        <span className="mt-2 inline-block text-sm font-medium text-purple-700 underline underline-offset-4">
          <span className="group-open/reading:hidden">{expand} ↓</span>
          <span className="hidden group-open/reading:inline">{collapse} ↑</span>
        </span>
      </summary>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {content.sections.map(section => <div key={section.title}>
          <h3 className="font-semibold text-neutral-900">{section.title}</h3>
          <p className="mt-2 text-sm leading-7 text-neutral-700">{section.text}</p>
        </div>)}
      </div>
      <nav className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-sm" aria-label={content.heading}>
        {content.links.map(link => <Link key={link.href} className="font-medium text-purple-700 underline underline-offset-4" href={link.href}>{link.label} →</Link>)}
      </nav>
    </details>
  </section>;
}
