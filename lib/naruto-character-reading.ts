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
    heading: "What did Minato notice?",
    intro: "The card shows Minato as ENFJ. Does the way he protects Kushina reveal more about how he reassures others or how closely he observes them? Compare the INFJ reading below. Spoilers ahead.",
    sections: [
      { title: "What the story supports", text: "In chapter 498, Minato notices Kushina's trail of hair and rescues her. Chapters 503–504 show him protecting the village and his family at great personal cost. These actions support a reading centered on attentiveness, responsibility and protection; they do not establish a four-letter type." },
      { title: "INFJ versus ENFJ", text: "An INFJ interpretation emphasizes quiet observation and a focused long-term purpose. An ENFJ interpretation emphasizes leadership and reassurance of others. A calm public manner is not enough to establish introversion, just as being Hokage does not establish extraversion." },
      { title: "Compare him with Itachi", text: "Both characters make costly protective choices. Minato often supports others openly, while Itachi conceals information and tries to direct events from the shadows. Compare the way they communicate and the consequences of their choices, rather than equating sacrifice with a particular type." },
      { title: "Use the card as a discussion prompt", text: "Which scene best supports the ENFJ label on this card? Pick a moment when Minato changes how someone else acts and compare it with a moment of quiet observation." },
    ],
    links: [
      { label: "Official story recap and chapter references", href: "https://naruto-official.com/en/news/01_1517" },
      { label: "ENFJ fan analysis", href: "https://relaza.com/en/sociopassport/29151" },
      { label: "Compare Itachi's personality", href: ROOT + "template-mbti-naruto-itachi" },
    ],
  },
  "template-mbti-naruto-itachi": {
    heading: "Why did Itachi hide the truth?",
    intro: "The card shows Itachi as INFJ. His motives for protecting Sasuke and the plans he hides from him point to different readings. What does the INTJ interpretation explain? Spoilers ahead.",
    sections: [
      { title: "What the story supports", text: "The official birthday retrospective describes Itachi's aversion to war and his concern for Sasuke and Konoha. Chapter 590 also shows regret about withholding the truth from Sasuke. His private intentions and the harm caused by secrecy should both be part of a personality reading." },
      { title: "INTJ versus INFJ", text: "An INTJ reading emphasizes strategic control, secrecy and long-range planning. An INFJ reading emphasizes protective motives and a vision of peace. Strategic behavior is not exclusive to Thinking preferences; caring for someone does not by itself prove a Feeling preference." },
      { title: "Why compare Minato?", text: "Minato is another protective figure, but often communicates support directly. Itachi repeatedly relies on concealed plans. Asking how each character handles trust and other people's agency yields more than assigning the same type because both make sacrifices." },
      { title: "Read the image and the analysis separately", text: "Chapter 590 gives the INFJ reading on the card a useful test. Would Itachi have made a different plan if he had trusted Sasuke with the truth earlier?" },
    ],
    links: [
      { label: "Official Itachi retrospective", href: "https://naruto-official.com/en/news/01_1814" },
      { label: "INFJ fan analysis", href: "https://www.comingsoon.net/anime/news/1733656-naruto-shippuden-what-is-itachi-uchihas-mbti-personality-type" },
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
