import type { Metadata } from 'next';
import Link from 'next/link';
import { getCanonicalUrl, getLanguagesMap } from '@/lib/canonical';
import ResourceLink from './ResourceLink';

const path = '/resources/fashion-sketch-templates';
const title = 'Free Fashion Sketch Templates: Printable PDF & SVG';
const description = 'Download three original blank fashion sketch worksheets: single figure, front and back, and six-look planning. Free A4 and US Letter PDFs plus editable SVG files.';
const base = '/resources/fashion-sketches-v1';
const sheets = [
  { id: 'single', title: 'One look, room for notes', text: 'Develop one silhouette. Record fabric, color, details and questions alongside your drawing.', alt: 'Blank front-view fashion figure with lined space for silhouette, fabric, color and review notes' },
  { id: 'front-back', title: 'Front and back', text: 'Plan both sides of one garment. Compare neckline, length and intended seams across the two views.', alt: 'Two light-grey blank fashion figures labelled front and back with space for construction notes' },
  { id: 'six-ideas', title: 'Six-look idea sheet', text: 'Compare six variations before choosing one to develop. Give each look a short label.', alt: 'Six blank fashion sketch figures in a three-by-two layout for comparing clothing ideas' },
];
const template = '/nano-template/fashion-inspired-gown-design-sheet';
const brief = 'An A-line midi gown concept in matte sage fabric, a square neckline, short puff sleeves and a clean hem. Show one clear silhouette and readable design notes.';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title, description, alternates: { canonical: getCanonicalUrl('en', path), languages: getLanguagesMap(path, ['en']) }, robots: { index: locale === 'en', follow: true }, openGraph: { title, description, url: getCanonicalUrl('en', path), type: 'article', images: [{ url: `${base}/front-back-preview.png`, alt: 'Curify front and back fashion sketch worksheet' }] } };
}

export default function FashionSketchTemplates() {
  return <article lang="en" className="mx-auto max-w-6xl px-4 py-10 text-neutral-800 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" className="mb-6 text-sm text-neutral-600"><Link href="/topics/fashion" className="underline">Fashion inspiration</Link><span aria-hidden="true"> / </span><span>Sketch worksheets</span></nav>
    <header className="max-w-3xl">
      <p className="mb-3 text-sm font-medium text-purple-700">Curify open resources · Version 1.0 · December 11, 2026</p>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Free fashion sketch templates</h1>
      <p className="mt-4 text-lg leading-8">Start with a blank figure, draw your clothing idea, and keep the details next to it. Choose a single-look worksheet, front-and-back pair or six-look planning sheet.</p>
      <p className="mt-3 text-sm leading-6 text-neutral-600">Original schematic outlines. Free to print and adapt for personal, classroom or commercial design work. No signup required. These are drawing aids, not sewing patterns or measured technical flats.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <ResourceLink href={`${base}/front-back-a4.pdf`} id="hero-front-back-a4" download className="rounded-full bg-purple-700 px-5 py-3 font-semibold text-white hover:bg-purple-800">Download front &amp; back PDF · A4</ResourceLink>
        <a href="#worksheets" className="rounded-full border border-neutral-300 px-5 py-3 font-semibold hover:bg-neutral-50">Choose a worksheet</a>
      </div>
    </header>

    <section id="worksheets" aria-labelledby="worksheets-heading" className="mt-10 scroll-mt-6">
      <h2 id="worksheets-heading" className="text-2xl font-semibold">Three blank worksheets, ready to use</h2>
      <p className="mt-2 text-sm leading-6 text-neutral-600">PDFs are supplied in A4 and US Letter. SVG files preserve editable vector outlines and text; layout may vary with the fonts in your editor.</p>
      <div className="mt-5 grid gap-6 md:grid-cols-3">
        {sheets.map(sheet => <section key={sheet.id} className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          <ResourceLink href={`${base}/${sheet.id}-a4.pdf`} id={`${sheet.id}:preview`} className="block border-b border-neutral-100 bg-neutral-50 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${base}/${sheet.id}.svg`} alt={sheet.alt} width={600} height={840} loading="lazy" className="h-auto w-full bg-white shadow-sm" />
          </ResourceLink>
          <div className="p-5">
            <h3 className="text-lg font-semibold">{sheet.title}</h3>
            <p className="mt-2 text-sm leading-6 text-neutral-600">{sheet.text}</p>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-3 text-sm font-semibold text-purple-800 underline">
              <ResourceLink href={`${base}/${sheet.id}-a4.pdf`} id={`${sheet.id}:a4`} download>A4 PDF</ResourceLink>
              <ResourceLink href={`${base}/${sheet.id}-letter.pdf`} id={`${sheet.id}:letter`} download>US Letter PDF</ResourceLink>
              <ResourceLink href={`${base}/${sheet.id}.svg`} id={`${sheet.id}:svg`} download>Editable SVG</ResourceLink>
            </div>
          </div>
        </section>)}
      </div>
    </section>

    <section className="mt-12 max-w-3xl" aria-labelledby="use-heading">
      <h2 id="use-heading" className="text-2xl font-semibold">From a blank figure to a useful design brief</h2>
      <ol className="mt-4 list-decimal space-y-4 pl-5 leading-7">
        <li><strong>Choose the right sheet.</strong> Use one figure for detail, two views for one garment, or six figures to explore a small collection.</li>
        <li><strong>Draw the silhouette first.</strong> Mark neckline, sleeve shape and hem before adding trim. The faint figure is an underlay; change or ignore its shape to suit your design.</li>
        <li><strong>Write the decisions the drawing cannot show.</strong> Add fabric, opacity, intended drape, color and closures. Label unknowns rather than inventing measurements.</li>
        <li><strong>Review one change at a time.</strong> For example, compare an A-line midi with short sleeves against the same silhouette without sleeves. Keep fabric and color fixed so you can see the actual difference.</li>
      </ol>
      <h3 className="mt-6 text-lg font-semibold">A filled-in brief example</h3>
      <div className="mt-3 rounded-xl bg-neutral-50 p-5 text-sm leading-7">
        <p><strong>Silhouette:</strong> A-line midi, square neckline, short puff sleeves.</p>
        <p><strong>Material and color:</strong> matte sage fabric; intended drape still to be tested.</p>
        <p><strong>Back view:</strong> decide closure placement and keep the hem consistent.</p>
        <p><strong>Open questions:</strong> does the sleeve hold its volume, and does the fabric need lining? These require fabric tests and construction review.</p>
      </div>
    </section>

    <section className="mt-10 rounded-2xl border border-purple-200 bg-purple-50 p-6" aria-labelledby="ai-heading">
      <h2 id="ai-heading" className="text-2xl font-semibold">Want an AI gown concept instead?</h2>
      <p className="mt-3 max-w-3xl leading-7">Use the blank sheets for drawing by hand. Curify’s existing gown template generates a styled concept image from a text brief. It does not turn the worksheet into a sewing pattern or guarantee construction accuracy. Generation uses the price shown in the tool; the downloads above are free.</p>
      <div className="mt-4 flex flex-wrap gap-4 font-semibold text-purple-800 underline">
        <ResourceLink href={`${template}?inspiration_subject=${encodeURIComponent(brief)}#reproduce`} id="gown-example-brief">Try the example brief in the gown template →</ResourceLink>
        <Link href={template}>Browse existing gown concepts →</Link>
      </div>
    </section>

    <section className="mt-10 max-w-3xl space-y-5 leading-7" aria-labelledby="printing-heading">
      <h2 id="printing-heading" className="text-2xl font-semibold">Printing, editing and reuse</h2>
      <p>Choose the PDF matching your paper size. Print at “Actual size” or 100%; if your printer clips the margins, use “Fit”. These sheets carry no measurement scale, so fitting the page does not create or preserve a garment size.</p>
      <p>Open the SVG in a vector editor to change line color, labels or layout. Print on ordinary paper to sketch directly, or use the light outline as a tracing underlay. All three layouts use the same schematic figure; they are not three body types.</p>
      <p>You may reuse the original worksheets and your drawings for teaching, personal projects and commercial design work. Attribution is welcome, not required. Read the <a href={`${base}/LICENSE.txt`} className="text-purple-800 underline">reuse terms</a>. No third-party fashion drawings are included.</p>
      <p>Use a qualified patternmaker or technical designer for fit, construction and production specifications. These original code-drawn outlines have not been validated as an anatomical or professional croquis system.</p>
      <p className="text-sm text-neutral-600">Created by Curify · Worksheet artwork and files: version 1.0, December 11, 2026. <Link href="/topics/fashion" className="text-purple-800 underline">Explore more fashion visual templates</Link>.</p>
    </section>
  </article>;
}
