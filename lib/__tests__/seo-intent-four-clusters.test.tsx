import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { routing } from "@/i18n/routing";
import type { IntentReading } from "@/app/[locale]/_components/IntentReadingSection";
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
  it("does not publish character analysis for unrelated examples or unsupported locales", () => {
    expect(getNarutoCharacterReading("en", "mbti-naruto", "unknown")).toBeNull();
    expect(getNarutoCharacterReading("pt", "mbti-naruto", "template-mbti-naruto-itachi")).toBeNull();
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

const characterIds = ["template-mbti-naruto-Minato-Namikaze", "template-mbti-naruto-itachi"] as const;
const localeCopy = (locale: string, file: string) => JSON.parse(readFileSync(new URL(`../../messages/${locale}/${file}.json`, import.meta.url), "utf8"));

describe("Complete supported-locale reading coverage", () => {
  it.each(routing.locales)("serves localized ENFP and both character readings in %s without English fallback", locale => {
    const prefix = locale === "en" ? "" : `/${locale}`;
    const entry = localeCopy(locale, "topics").topics["mbti-enfp"];
    const enfp: IntentReading = entry.reading;
    const englishEnfp: IntentReading = localeCopy("en", "topics").topics["mbti-enfp"].reading;
    const metadata = localeCopy(locale, "example");
    const readings = [enfp, ...characterIds.map(id => getNarutoCharacterReading(locale, "mbti-naruto", id)!)];
    for (const reading of readings) {
      expect(reading).toBeTruthy();
      expect(reading.heading.length).toBeGreaterThan(8);
      expect(reading.intro.length).toBeGreaterThan(40);
      expect(reading.sections).toHaveLength(4);
      expect(reading.sections.every(section => section.title && section.text.length > 40)).toBe(true);
      expect(reading.links).toHaveLength(3);
      const html = renderToStaticMarkup(<IntentReadingSection content={reading} locale={locale} />);
      expect(html).toContain("line-clamp-3");
      expect(html).not.toMatch(/<details[^>]*\bopen(?:[= >])/);
      expect(html).not.toContain("FAQPage");
      for (const link of reading.links.filter(link => link.href.startsWith("/"))) {
        expect(link.href).toMatch(new RegExp(`^${prefix}/(?:topics|nano-template)/`));
        expect(html).toContain(link.href);
      }
      // All hidden body content is emitted by SSR, including escaped apostrophes.
      for (const section of reading.sections) {
        expect(html).toContain(renderToStaticMarkup(<p>{section.text}</p>).slice(3, -4));
      }
      if (locale !== "en") expect(html).not.toContain(">Read more");
    }
    if (locale !== "en") expect(enfp.intro).not.toBe(englishEnfp.intro);
    characterIds.forEach((id, index) => {
      const reading = readings[index + 1];
      const english = getNarutoCharacterReading("en", "mbti-naruto", id)!;
      const label = index === 0 ? "INFJ" : "INTJ";
      expect(reading.intro).toContain(label);
      expect(reading.sections[0].text).toContain(index === 0 ? "498" : "590");
      expect(reading.links[2].href).toBe(`${prefix}/nano-template/mbti-naruto/example/${characterIds[1 - index]}`);
      expect(reading.links.slice(0, 2).map(link => link.href)).toEqual(english.links.slice(0, 2).map(link => link.href));
      expect(metadata[id].title).toContain("MBTI");
      expect(metadata[id].description.length).toBeGreaterThan(40);
      expect(metadata[id].metaDescription.length).toBeGreaterThan(40);
      if (locale !== "en") {
        expect(reading.intro).not.toBe(english.intro);
        expect(metadata[id].description).toBe(reading.intro);
      }
    });
  });
  it("rejects inherited keys and unsupported locales instead of supplying fallback content", () => {
    for (const locale of ["en", "fr", "pt", "toString"]) {
      expect(getNarutoCharacterReading(locale, "mbti-naruto", "toString")).toBeNull();
    }
  });
});
