/** Shared capability checks. Query subjects and template IDs are deliberately absent:
 * these checks apply to any entity using the same output/input contract. */
import taxonomy from './taxonomy.json';

export const GENERATION_REQUIREMENTS_VERSION = 'requirements-v3';
const styleNames = new Set([
  ...taxonomy.content_styles.aesthetic.entries.map(e => e.value.toLowerCase()),
  'vintage', 'watercolor', 'watercolour', 'photorealistic', 'minimalist', 'retro',
]);
const words = (text: string) => text.toLowerCase().match(/[a-z]+/g) ?? [];
const stylePattern = (style: string) => style === 'watercolor' || style === 'watercolour'
  ? /\bwatercolou?r\b/i : new RegExp(`\\b${style}\\b`, 'i');
// Negative/explanatory references cannot establish a capability ("not slides").
const positiveText = (text: string) => text.split(/[.!?\n]/).filter(s => !/\b(?:not|never|without|rather than)\b|不是|不要|禁止/i.test(s)).join('. ');
export function explicitGenerationStyles(query: string): string[] {
  return [...new Set(words(query).filter(t => styleNames.has(t)))];
}

export function unsupportedGenerationConstraint(query: string, basePrompt: string, params: Record<string,string> = {}): boolean {
  // Style must be native to the prompt or supplied through a genuine style slot.
  // Stuffing "vintage" into planet_name cannot override a fixed cinematic style.
  const declaredStyle = Object.entries(params).filter(([key]) => /style|aesthetic|art_direction/i.test(key) && basePrompt.includes(`{${key}}`)).map(([,value]) => value).join(' ');
  const positive = positiveText(basePrompt);
  if (explicitGenerationStyles(query).some(style => !stylePattern(style).test(positive + ' ' + declaredStyle))) return true;
  if (/\b(?:slides?|slide deck|presentation slides)\b|幻灯片|演示文稿/i.test(query)
      && !/\b(?:slide deck|slides|multi.slide|presentation deck)\b|幻灯片|演示文稿/i.test(positive)) return true;
  if (/\b(?:presentation|design) board\b|设计展板|展示板/i.test(query) && !/presentation board|设计展板|展示板/i.test(positive)) return true;
  // A brand system board is not a product design board merely because both are boards.
  if (/\b(?:presentation|design) board\b|设计展板|展示板/i.test(query)
      && /brand (?:identity|visual identity)|品牌视觉|品牌识别/i.test(positive)
      && !/brand|identity|logo|branding|品牌|标识/i.test(query)) return true;
  if (/\b(?:presentation|design) board\b|设计展板|展示板/i.test(query)
      && /IP character|character.{0,30}design.{0,30}board|角色.{0,20}设计/i.test(positive)
      && !/\b(?:character|mascot|IP)\b|角色|吉祥物/i.test(query)) return true;
  if (/\btimeline\b|时间线|时间轴/i.test(query) && !/\btimeline\b|时间线|时间轴/i.test(positive)) return true;
  if (/\bflashcards?\b|闪卡/i.test(query)
      && (!/\bflashcards?\b|闪卡/i.test(positive) || /ontology|mind.?map|体系|思维导图/i.test(basePrompt))) return true;
  // A tutorial ABOUT drawing is a different deliverable from the drawing itself.
  if (/\b(?:illustration|drawing|sketch)\b|插画|绘图/i.test(query)
      && !/tutorial|how to|step.by.step|教程|步骤/i.test(query)
      && /(?:tutorial|step.by.step).{0,60}(?:guide|poster)|painting tutorial/i.test(basePrompt)) return true;
  return false;
}

export type MissingGenerationInput = 'design_brief' | 'timeline_events';
/** Conservative missing-input gate, not a substitute for the semantic audit.
 * Passing this only establishes that some source material exists. */
export function missingGenerationInput(query: string, basePrompt: string): MissingGenerationInput | null {
  const technicalBoard = /presentation board|设计展板|展示板/i.test(basePrompt)
    && /dimensions?|尺寸|mm\b/i.test(basePrompt) && /materials?|材质|材料/i.test(basePrompt);
  if (technicalBoard && !(/[:：\n]/.test(query) && query.split(/[:：;；\n]/).filter(part=>part.trim()).length >= 3)) return 'design_brief';
  const timeline = /timeline|event calendar|时间线|时间轴|事件日历/i.test(basePrompt);
  const retrospective = /\b(?:review|recap|retrospective|year.in.review)\b|年度回顾|年终总结|复盘/i.test(query);
  const suppliedEventsRequired = /\{milestones\}|user.supplied.{0,30}(?:events|milestones)|用户提供.{0,20}(?:事件|节点)/i.test(basePrompt);
  if (timeline && (retrospective || suppliedEventsRequired) && !(/[:：\n]/.test(query) && query.split(/[:：;；\n]/).filter(part=>part.trim()).length >= 3)) return 'timeline_events';
  return null;
}
