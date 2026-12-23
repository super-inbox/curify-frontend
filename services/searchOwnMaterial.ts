import type { SearchGenerationDirection } from '@/lib/searchGenerationPlan';
import { freeformGenerateService } from './freeformGenerate';
import { nanoGenerateService } from './nanoGenerate';
import { importSearchReference } from './searchGenerationBatch';

export async function generateWithOwnMaterial(input: {
  attribution?: import("@/lib/journey").Attribution;
  direction: SearchGenerationDirection; subject?: string; params: Record<string,string>;
  brief: string; styleParts: string[]; locale: string; requiresImage: boolean; quotedCredits: number;
}) {
  const {direction,subject} = input;
  if (input.requiresImage && !subject) throw new Error('Upload your subject image first.');
  if (direction.kind !== 'web_reference') {
    return nanoGenerateService.generate({attribution:input.attribution, template_id:direction.template_id, params:input.params,
      example_id:`${direction.template_id}-material-${crypto.randomUUID()}`,
      ...(subject ? {reference_image_url:subject} : {})}, {locale:input.locale});
  }
  const capabilities = await freeformGenerateService.capabilities();
  if (capabilities.credits_per_image !== input.quotedCredits) throw new Error('Price changed. Reopen the settings to review the current quote.');
  if (subject && !capabilities.subject_and_style) throw new Error('Subject + style generation is not available on this server yet.');
  if (!input.styleParts.length || !input.brief.trim()) throw new Error('Choose a style element and describe your result.');
  const style = await importSearchReference(direction);
  if (!subject) {
    return freeformGenerateService.generate({
      attribution: input.attribution,
      reference_image_url: style,
      source_prompt_id: direction.template_id,
      prompt: `Create an original image of: ${input.brief.trim()}.\nUse the reference for ${input.styleParts.join(', ')}. Do not reproduce reference text, logos or watermarks.`,
    });
  }
  return freeformGenerateService.generate({attribution:input.attribution, reference_image_url:subject, style_reference_image_url:style,
    source_prompt_id:direction.template_id,
    prompt:`Use my subject to create: ${input.brief.trim()}.\nBorrow only these elements from the style reference: ${input.styleParts.join(', ')}. Preserve my subject, not the reference subject. Do not reproduce reference text, logos or watermarks.`});
}
