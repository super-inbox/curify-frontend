import { recommendTopicCuratedQueries } from "@/lib/curatedSearchQueries";
import TopicStrip, { type TopicStripItem } from "./TopicStrip";
import { curatedQueryHref } from "@/lib/curatedQueryLink";

/** Keep the existing tile layout. Use reviewed queries from the page topic library, independent of example matching. */
export default function CuratedQueryFooter({ locale, topics, trackPrefix }: {
  locale: string;
  topics: TopicStripItem[];
  trackPrefix: string;
}) {
  const queries = recommendTopicCuratedQueries(topics.map(topic => topic.slug), locale);
  const hasQueries = queries.length > 0;
  return <TopicStrip
    locale={locale}
    heading={hasQueries ? (locale === "zh" ? "精选创作搜索" : "Search ideas to create") : "Browse topics"}
    trackPrefix={hasQueries ? `${trackPrefix}:curated-query` : trackPrefix}
    requireThumbnail={!hasQueries}
    descriptiveLabels={hasQueries}
    items={hasQueries ? queries.map(query => ({
      slug: query.id,
      path: curatedQueryHref("en", query),
      label: query.query,
    })) : topics}
  />;
}
