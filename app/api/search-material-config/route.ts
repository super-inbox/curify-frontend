import { NextRequest, NextResponse } from 'next/server';
import templates from '@/public/data/nano_templates.json';
import { IMAGE_GENERATION_CREDITS } from '@/lib/pricing';

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id');
  const locale = request.nextUrl.searchParams.get('locale') ?? 'en';
  const template = templates.find(t => t.id === id);
  if (!template?.allow_generation || template.archetype === 'consumption') {
    return NextResponse.json({error:'Template unavailable'}, {status:404});
  }
  const locales = template.locales as Record<string, {parameters?: {name:string;label?:string;type?:string;options?:unknown}[]}>;
  const definition = locales[locale] ?? locales[locale.split('-')[0]] ?? locales.en;
  return NextResponse.json({requiresImage:template.requires_image_upload || template.image_input === 'required',
    parameters:definition?.parameters ?? [], credits:IMAGE_GENERATION_CREDITS});
}
