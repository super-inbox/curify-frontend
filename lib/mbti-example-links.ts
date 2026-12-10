import examples from "@/public/data/nano_inspiration.json";
import { getCanonicalPath } from "@/lib/canonical";

// Resolve retained artwork to an actual catalog record, never guess an example ID.
export function getMbtiExamplePath(char: { img: string; templateSlug: string }, locale: string): string {
  const example = examples.find((item) =>
    item.template_id === char.templateSlug && item.asset.preview_image_url === char.img);
  const slug = char.templateSlug.replace(/^template-/, "");
  return getCanonicalPath(locale, `/nano-template/${slug}${example ? `/example/${encodeURIComponent(example.id)}` : ""}`);
}
