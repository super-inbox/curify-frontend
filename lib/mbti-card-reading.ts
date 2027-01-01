import type { IntentReading } from "@/app/[locale]/_components/IntentReadingSection";
import { getNarutoCharacterReading } from "./naruto-character-reading";
import readings from "./mbti-card-readings.json";

const sources: Record<string, string> = {
  "template-mbti-generic-Marvel-Thor-Strange-Banner-Loki":
    "https://www.thewrap.com/loki-season-2-finale-ending-justin-benson-aaron-moorhead-interview/",
  "template-mbti-siliconvalley-darioamodei":
    "https://darioamodei.com/essay/machines-of-loving-grace",
  "template-mbti-siliconvalley-huang":
    "https://blogs.nvidia.com/blog/cnbc-charts-evolution-generative-ai/",
};

type Reading = Pick<IntentReading, "heading" | "sections"> & { source: string };
const localized: Record<string, Record<string, Reading>> = readings;

export function getMbtiCardReading(
  locale: string, slug: string, id: string, description?: string | null,
): IntentReading | null {
  if (slug === "mbti-naruto") return getNarutoCharacterReading(locale, slug, id);
  if (!description || !id.startsWith(`template-${slug}-`) || !Object.hasOwn(sources, id)) return null;
  const entry = localized[locale]?.[id];
  if (!entry) return null;
  return {
    heading: entry.heading,
    intro: description,
    sections: entry.sections,
    links: [{ label: entry.source, href: sources[id] }],
  };
}
