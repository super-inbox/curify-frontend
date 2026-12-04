/** Shared presentation-only cleanup; never modifies stored SEO titles or URLs. */
export function buildNanoH1(title: string | undefined, fallback: string): string {
  const raw = title?.trim() || fallback;
  const cleaned = raw
    .replace(/^\s*(?:Nano Banana\s*(?:Prompt|提示词|提示詞)|नैनो बनाना प्रॉम्प्ट)\s*[:：]\s*/i, "")
    .replace(/(?:\s*[｜|]\s*(?:Curify(?: AI| Studio)?|Nano Banana(?: Pro)?|क्यूरिफाई एआई))+\s*$/i, "");
  return cleaned.trim() || fallback.trim() || raw;
}
