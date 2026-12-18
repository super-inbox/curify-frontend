import Link from "next/link";

export type IntentReading = {
  heading: string;
  intro: string;
  sections: { title: string; text: string }[];
  links: { label: string; href: string }[];
};

/** Authored reading content; shared surface, no client JavaScript or FAQ markup. */
export default function IntentReadingSection({ content }: { content: IntentReading }) {
  return <section className="mb-6 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
    <h2 className="text-xl font-semibold text-neutral-900">{content.heading}</h2>
    <p className="mt-3 max-w-4xl text-sm leading-7 text-neutral-700">{content.intro}</p>
    <div className="mt-5 grid gap-5 md:grid-cols-2">
      {content.sections.map(section => <div key={section.title}>
        <h3 className="font-semibold text-neutral-900">{section.title}</h3>
        <p className="mt-2 text-sm leading-7 text-neutral-700">{section.text}</p>
      </div>)}
    </div>
    <nav className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-sm" aria-label={content.heading}>
      {content.links.map(link => <Link key={link.href} className="font-medium text-purple-700 underline underline-offset-4" href={link.href}>{link.label} →</Link>)}
    </nav>
  </section>;
}
