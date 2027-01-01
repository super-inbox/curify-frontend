import { describe, expect, it } from "vitest";
import { routing } from "@/i18n/routing";
import { getExampleI18n } from "@/lib/nano_example_utils";
import { getMbtiCardReading } from "@/lib/mbti-card-reading";
import images from "@/public/data/nano_inspiration.json";

// Reviewed against the full-size art and its preview. For a group, the
// subject is Loki (bottom right). Recheck both files when changing a card.
const reviewed = [
  ["template-mbti-naruto-Minato-Namikaze", "ENFJ", "template-mbti-naruto-Minato-Namikaze-prev.jpg"],
  ["template-mbti-naruto-itachi", "INFJ", "template-mbti-naruto-itachi-prev.jpg"],
  ["template-mbti-generic-Marvel-Thor-Strange-Banner-Loki", "INFJ", "template-mbti-generic-Marvel-Thor-Strange-Banner-Loki-prev.jpg"],
  ["template-mbti-siliconvalley-darioamodei", "INTP", "template-mbti-siliconvalley-en-darioamodei-prev.jpg"],
  ["template-mbti-siliconvalley-huang", "ENTP", "template-mbti-siliconvalley-en-huang-prev.jpg"],
  ["template-mbti-naruto-hinata", "ISFJ", "template-mbti-naruto-hinata-prev.jpg"],
  ["template-mbti-generic-leader-mao", "ENTP", "template-mbti-generic-en-leader-mao-prev.jpg"],
  ["template-mbti-nba-kobebryant", "ISTP", "template-mbti-nba-en-kobebryant-prev.jpg"],
  ["template-mbti-naruto-Neji-Hyuga", "ISTJ", "template-mbti-naruto-Neji-Hyuga-prev.jpg"],
  ["template-mbti-generic-leader-cheguevara", "ENFP", "template-mbti-generic-en-leader-cheguevara-prev.jpg"],
  ["template-mbti-naruto-Rock-Lee", "ESFP", "template-mbti-naruto-Rock-Lee-prev.jpg"],
] as const;

const types = (text: string) => text.match(/[EI][NS][FT][JP]/g) ?? [];

describe("reviewed MBTI cards", () => {
  for (const [id, label, filename] of reviewed) {
    const image = images.find(item => item.id === id)!;
    it(`keeps the reviewed assets for ${id}`, () => {
      expect(image.asset.preview_image_url).toBe("/images/nano_insp_preview/" + filename);
      expect(image.asset.image_url).toBe("/images/nano_insp/" + filename.replace("-prev.jpg", ".jpg"));
    });

    it.each(routing.locales)(`${id} matches its illustrated label in %s`, async locale => {
      const copy = await getExampleI18n(id, locale);
      expect(copy).toBeTruthy();
      const slug = image.template_id.replace(/^template-/, "");
      const reading = getMbtiCardReading(locale, slug, id, copy!.description);
      for (const field of [copy!.title, copy!.metaDescription, copy!.description]) {
        expect(field).toContain(label);
        expect(types(field)[0]).toBe(label);
        if (!reading) expect(new Set(types(field))).toEqual(new Set([label]));
      }
      if (reviewed.slice(0, 5).some(([key]) => key === id)) {
        expect(reading?.intro).toBe(copy!.description);
        expect(reading?.sections.length).toBeGreaterThanOrEqual(2);
        expect(reading?.links[0].href).toMatch(/^https:\/\//);
        expect(reading?.heading).not.toBe(copy!.title);
      }
    });
  }

  it("does not insert a reading into another template or language", () => {
    const id = "template-mbti-siliconvalley-huang";
    expect(getMbtiCardReading("en", "mbti-nba", id, "demo")).toBeNull();
    expect(getMbtiCardReading("pt", "mbti-siliconvalley", id, "demo")).toBeNull();
  });
});
