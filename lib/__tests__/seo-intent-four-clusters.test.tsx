import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import IntentReadingSection from "@/app/[locale]/_components/IntentReadingSection";
import { getNarutoCharacterReading } from "@/lib/naruto-character-reading";
import { buildNanoTemplateMetadata } from "@/lib/nano_seo_utils";
import ru from "@/messages/ru/topics.json";
import fr from "@/messages/fr/topics.json";
import es from "@/messages/es/topics.json";
import enNano from "@/messages/en/nano.json";
import deNano from "@/messages/de/nano.json";
import templates from "@/public/data/nano_templates.json";
import inspirations from "@/public/data/nano_inspiration.json";

describe("Scoped reading and existing generation contracts", () => {
  it("defaults to a native closed disclosure while retaining full text and sources in HTML", () => {
    const html = renderToStaticMarkup(<IntentReadingSection content={fr.topics["mbti-enfp"].reading} locale="fr" />);
    expect(html).toContain("<details");
    expect(html).not.toMatch(/<details[^>]*\bopen(?:[= >])/);
    expect(html).toContain("line-clamp-3");
    expect(html).toContain("Lire la suite");
    expect(html).toContain("Réduire");
    expect(html).toContain(fr.topics["mbti-enfp"].reading.sections[0].text);
    expect(html).toContain(fr.topics["mbti-enfp"].reading.links[0].href);
  });
  it.each([ru, fr, es])("renders the localized answer and real example links as visible server HTML", messages => {
    const copy = messages.topics["mbti-enfp"];
    const html = renderToStaticMarkup(<IntentReadingSection content={copy.reading} />);
    expect(html).toContain(copy.reading.heading);
    expect(html).not.toContain("sr-only");
    expect(html).not.toContain("FAQPage");
    for (const link of copy.reading.links.filter(l => l.href.includes("/example/"))) {
      expect(inspirations.some(i => link.href.endsWith(i.id))).toBe(true);
    }
  });
  it("does not publish English character analysis on unrelated examples or locale fallbacks", () => {
    expect(getNarutoCharacterReading("en", "mbti-naruto", "unknown")).toBeNull();
    expect(getNarutoCharacterReading("fr", "mbti-naruto", "template-mbti-naruto-itachi")).toBeNull();
    expect(getNarutoCharacterReading("en", "mbti-nba", "template-mbti-naruto-itachi")).toBeNull();
  });
  it("preserves the existing card labels and supports reciprocal comparison links", () => {
    const minato = getNarutoCharacterReading("en", "mbti-naruto", "template-mbti-naruto-Minato-Namikaze")!;
    const itachi = getNarutoCharacterReading("en", "mbti-naruto", "template-mbti-naruto-itachi")!;
    expect(minato.intro).toContain("uses INFJ");
    expect(itachi.intro).toContain("labels Itachi INTJ");
    expect(minato.links.some(l => l.href.endsWith("template-mbti-naruto-itachi"))).toBe(true);
    expect(itachi.links.some(l => l.href.endsWith("template-mbti-naruto-Minato-Namikaze"))).toBe(true);
    for (const reading of [minato, itachi]) expect(reading.links.some(l => l.href.startsWith("https://naruto-official.com/"))).toBe(true);
  });
  it("keeps EN and DE moodboard URLs independently canonical and indexed", () => {
    for (const [locale, messages] of [["en", enNano], ["de", deNano]] as const) {
      const m = buildNanoTemplateMetadata({ templateId: "template-interior-design-mood-board-generator", localeStr: locale, slug: "interior-design-mood-board-generator", nanoMessages: messages });
      expect(m.alternates?.canonical).toBe(`https://www.curify-ai.com${locale === "en" ? "" : "/de"}/nano-template/interior-design-mood-board-generator`);
      expect(m.robots).toEqual({index:true,follow:true});
    }
  });
  it("retains the required room photo and parameter name when translating the German generation prompt", () => {
    const t = templates.find(t => t.id === "template-interior-design-mood-board-generator")!;
    expect(t.image_input).toBe("required");
    const german = t.locales.de;
    if (!german) throw new Error("German generation config missing");
    expect(german.parameters[0].name).toBe("space_type");
    expect(german.base_prompt.match(/\{[^}]+\}/g)).toEqual(["{space_type}"]);
    expect(t.locales.en.base_prompt).toContain("{space_type}");
  });
  it("makes the free picker and paid photo output distinct in outfit metadata", () => {
    const copy = enNano["template-personal-fashion-outfit-style-variations"];
    expect(copy.description).toContain("free outfit style");
    expect(copy.description).toContain("credit pricing");
    expect(copy.content.sections.how[1]).toContain("Outfit Styles");
  });
});
