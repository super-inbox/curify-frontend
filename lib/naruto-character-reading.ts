import type { IntentReading } from "@/app/[locale]/_components/IntentReadingSection";

import zh from "@/messages/zh/naruto-reading.json";
import fr from "@/messages/fr/naruto-reading.json";
import es from "@/messages/es/naruto-reading.json";
import de from "@/messages/de/naruto-reading.json";
import ru from "@/messages/ru/naruto-reading.json";
import ja from "@/messages/ja/naruto-reading.json";
import ko from "@/messages/ko/naruto-reading.json";
import hi from "@/messages/hi/naruto-reading.json";
import tr from "@/messages/tr/naruto-reading.json";

const ROOT = "/nano-template/mbti-naruto/example/";
const readings: Record<string, IntentReading> = {
  "template-mbti-naruto-Minato-Namikaze": {
    heading: "Minato's personality: why INFJ and ENFJ readings differ",
    intro: "The illustrated card uses INFJ. An ENFJ reading also appears in fan typing. Treat both as interpretations of Minato's choices, rather than an official personality classification. Story spoilers follow.",
    sections: [
      { title: "What the story supports", text: "In chapter 498, Minato notices Kushina's trail of hair and rescues her. Chapters 503–504 show him protecting the village and his family at great personal cost. These actions support a reading centered on attentiveness, responsibility and protection; they do not establish a four-letter type." },
      { title: "INFJ versus ENFJ", text: "An INFJ interpretation emphasizes quiet observation and a focused long-term purpose. An ENFJ interpretation emphasizes leadership and reassurance of others. A calm public manner is not enough to establish introversion, just as being Hokage does not establish extraversion." },
      { title: "Compare him with Itachi", text: "Both characters make costly protective choices. Minato often supports others openly, while Itachi conceals information and tries to direct events from the shadows. Compare the way they communicate and the consequences of their choices, rather than equating sacrifice with a particular type." },
      { title: "Use the card as a discussion prompt", text: "Keep the existing illustration as an INFJ-themed fan interpretation. If you prefer ENFJ, explain which scenes support your reading when creating another card; changing the label is not evidence that the interpretation is correct." },
    ],
    links: [
      { label: "Official story recap and chapter references", href: "https://naruto-official.com/en/news/01_1517" },
      { label: "An alternative ENFJ fan typing", href: "https://relaza.com/en/sociopassport/29151" },
      { label: "Compare Itachi's personality", href: ROOT + "template-mbti-naruto-itachi" },
    ],
  },
  "template-mbti-naruto-itachi": {
    heading: "Itachi's personality: the card's INTJ and an INFJ reading",
    intro: "This illustration labels Itachi INTJ. Some character analyses argue for INFJ instead. The useful comparison is the reasoning behind each reading, not treating either code as an official answer. Story spoilers follow.",
    sections: [
      { title: "What the story supports", text: "The official birthday retrospective describes Itachi's aversion to war and his concern for Sasuke and Konoha. Chapter 590 also shows regret about withholding the truth from Sasuke. His private intentions and the harm caused by secrecy should both be part of a personality reading." },
      { title: "INTJ versus INFJ", text: "An INTJ reading emphasizes strategic control, secrecy and long-range planning. An INFJ reading emphasizes protective motives and a vision of peace. Strategic behavior is not exclusive to Thinking preferences; caring for someone does not by itself prove a Feeling preference." },
      { title: "Why compare Minato?", text: "Minato is another protective figure, but often communicates support directly. Itachi repeatedly relies on concealed plans. Asking how each character handles trust and other people's agency yields more than assigning the same type because both make sacrifices." },
      { title: "Read the image and the analysis separately", text: "The INTJ label belongs to this existing creative card. It is preserved so the page does not contradict the image. When making a new card, choose and explain your interpretation, and review any generated claims against the story." },
    ],
    links: [
      { label: "Official Itachi retrospective", href: "https://naruto-official.com/en/news/01_1814" },
      { label: "An alternative INFJ character analysis", href: "https://www.comingsoon.net/anime/news/1733656-naruto-shippuden-what-is-itachi-uchihas-mbti-personality-type" },
      { label: "Compare Minato's personality", href: ROOT + "template-mbti-naruto-Minato-Namikaze" },
    ],
  },
};

// Server-side locale lookup; never substitute English analysis for a missing locale.
const localizedReadings: Record<string, Record<string, IntentReading>> = {
  en: readings, zh, es, fr, de, ja, ko, hi, tr, ru,
};

export function getNarutoCharacterReading(locale: string, slug: string, id: string): IntentReading | null {
  if (slug !== "mbti-naruto" || !Object.hasOwn(localizedReadings, locale)) return null;
  const localized = localizedReadings[locale];
  return Object.hasOwn(localized, id) ? localized[id] : null;
}
