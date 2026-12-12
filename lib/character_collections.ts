/** Curated visual-character collections, not a blanket classification of every character-tagged asset. */
export const CHARACTER_COLLECTIONS = [
  { id: 'profile-cards', en: 'Character profile cards', zh: '角色档案卡',
    description: 'Portraits, names and personality details for original characters and visual storytelling.',
    descriptionZh: '用人物画像、姓名和性格设定，制作原创角色档案与故事视觉参考。',
    templateIds: ['template-custom-character-card', 'template-cartoon-character-profile-card-kawaii-style', 'template-custom-ip-character-profile-poster-card', 'template-kawaii-cartoon-ip-profile-grid-infographic'] },
  { id: 'mbti-characters', en: 'MBTI character cards', zh: 'MBTI 人物卡',
    description: 'Browse character interpretations across Ghibli, Marvel, anime, TV and sports. Fictional typings are interpretations, not official assessments.',
    descriptionZh: '浏览吉卜力、漫威、动漫、影视和体育人物的性格卡。人物类型属于创意解读，不是正式测评结果。',
    templateIds: ['template-mbti-ghibli', 'template-mbti-marvel', 'template-mbti-naruto', 'template-mbti-breakingbad', 'template-friends-character-mbti', 'template-harry-potter-mbti-infographic', 'template-mbti-nba', 'template-mbti-yellowstone', 'template-detective-conan', 'template-princess-pearl-mbti-character-card', 'template-chinese-classic-character-mbti'] },
  { id: 'character-design', en: 'Character design', zh: '角色设计',
    description: 'Explore character design sheets, expression sheets and IP design boards. Open a template to check its inputs and output format.',
    descriptionZh: '探索角色设定图、表情图与 IP 设计板；进入具体模板查看所需输入和输出形式。',
    templateIds: ['template-character', 'template-ip-character-design-specification-sheet', 'template-ip-character-expression-sheet', 'template-ip-character-sprite-emoji-sheet', 'template-brand-ip-full-design-board'] },
] as const;

export const CHARACTER_COLLECTION_TEMPLATE_IDS = new Set<string>(CHARACTER_COLLECTIONS.flatMap(group => [...group.templateIds]));
export function getCharacterCollection(templateId: string) {
  return CHARACTER_COLLECTIONS.find(group => (group.templateIds as readonly string[]).includes(templateId));
}
export function hasCharacterCollections(locale: string) { return locale === 'en' || locale === 'zh'; }
