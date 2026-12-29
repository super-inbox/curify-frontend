export const skillDownloads = {
  "travel-project": { name: "travel-route.zip", article: "animated-travel-map", label: "Travel animation project (.zip)" },
  "travel-skill": { name: "SKILL.md", article: "animated-travel-map", label: "Travel animation Skill" },
  "publishing-skill": { name: "SKILL.md", article: "social-media-publishing-workflow", label: "Social publishing Skill" },
} as const;

export type SkillAsset = keyof typeof skillDownloads;
export function isSkillAsset(value: string): value is SkillAsset {
  return Object.prototype.hasOwnProperty.call(skillDownloads, value);
}
