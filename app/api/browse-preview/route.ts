import { NextResponse } from 'next/server';
import templates from '@/public/data/nano_templates.json';
import examples from '@/public/data/nano_inspiration.json';
import { nanoPromptsService } from '@/services/nanoPrompts';
// Read-only public catalog data; account eligibility is enforced by the preview UI.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const path = url.searchParams.get('path') || '';
  const locale = url.searchParams.get('locale') || 'en';
  const gallery = path.match(/\/nano-banana-pro-prompts\/(\d+)/);
  if (gallery) {
    try { const prompt = await nanoPromptsService.getNanoPrompt(gallery[1]); return NextResponse.json({kind:'gallery',prompt}); }
    catch { return NextResponse.json({error:'Could not load prompt'},{status:502}); }
  }
  const match = path.match(/\/nano-template\/([^/?#]+)/);
  const template:any = match && templates.find(t=>t.id===`template-${match[1]}`);
  if (!template) return NextResponse.json({error:'Template not found'},{status:404});
  const content = template.locales[locale] || template.locales.en || Object.values(template.locales)[0];
  const id = path.match(/\/example\/([^/?#]+)/)?.[1];
  const example = id && examples.find(e=>e.id===decodeURIComponent(id));
  return NextResponse.json({kind:'template',template:{template_id:template.id,...content,image_input:template.image_input,requires_image_upload:template.requires_image_upload,allow_generation:template.allow_generation},initialParams:example ? example.params : {}});
}
