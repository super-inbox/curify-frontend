import InlineContactCapture from "./InlineContactCapture";

type Props = {
  id: string;
  title: string;
  intro: string;
  source: string;
  subject: string;
  cta: string;
  note: string;
  showCallLink?: boolean;
};

export default function BusinessBrief({
  id,
  title,
  intro,
  source,
  subject,
  cta,
  note,
  showCallLink = false,
}: Props) {
  return (
    <section
      id={id}
      aria-labelledby={id + "-title"}
      className="mt-16 scroll-mt-32 rounded-3xl bg-purple-50 p-6 sm:p-10"
    >
      <h2 id={id + "-title"} className="text-3xl font-bold tracking-tight">
        {title}
      </h2>
      <p className="mt-3 max-w-2xl leading-7 text-neutral-600">{intro}</p>
      <InlineContactCapture
        source={source}
        subject={subject}
        cta={cta}
        trackingId={source}
        note={note}
        showCallLink={showCallLink}
        className="mt-6 max-w-xl"
      />
    </section>
  );
}
