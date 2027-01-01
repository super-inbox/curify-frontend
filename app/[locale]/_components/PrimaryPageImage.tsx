export default function PrimaryPageImage({ url, src, name }: {
  url: string;
  src?: string;
  name: string;
}) {
  if (!src) return null;
  const page = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url,
    name,
    primaryImageOfPage: { "@type": "ImageObject", contentUrl: src, url: src },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify(page).replace(/</g, "\\u003c"),
  }} />;
}
