import Link from 'next/link';

export default function FashionSketchResourceLink({ templateId, locale }: { templateId: string; locale: string }) {
  if (templateId !== 'template-fashion-inspired-gown-design-sheet' || (locale !== 'en' && locale !== 'zh')) return null;
  return <nav aria-label={locale === 'zh' ? '服装草图资源' : 'Fashion sketch resources'} className="mt-3 text-sm">
    <Link href="/resources/fashion-sketch-templates" className="font-semibold text-purple-700 underline">
      {locale === 'zh' ? '想自己画？下载空白服装草图 PDF / SVG（英文资源）→' : 'Want to draw your own? Download free blank fashion sketch PDFs and SVGs →'}
    </Link>
  </nav>;
}
