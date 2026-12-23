import "../../globals.css";
import { services } from "@/lib/business-services";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Home, Video, PlusSquare, Bell, BookOpen } from "lucide-react";
import { API_BASE } from "@/lib/constants";

export function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

/**
 * Read-only editorial content must not depend on workspace/auth chunks to render.
 * Unlike SiteShell, this root has no client providers or interactive app chrome.
 * Keep tools and account workflows in their existing layouts.
 */
export default async function EditorialLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  // This group contains English-authored articles; their page metadata
  // noindexes non-English fallback routes and canonicalizes them to English.
  return <html lang="en"><body>
    <a href="#article-content" className="sr-only focus:not-sr-only">Skip to article</a>
    <header className="border-b border-gray-200 bg-white px-4 py-4 lg:hidden">
      <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
        <a href="/" className="text-xl font-bold text-gray-900">Curify</a>
        <a href="/blog" aria-current="page">Blog</a><a href="/tools">Tools</a>
        <a href="/tools/asl-video-translator">ASL translator</a><a href="/business">Business</a>
      </nav>
    </header>
    <nav aria-label="Main navigation" className="hidden lg:fixed lg:left-0 lg:top-0 lg:z-50 lg:flex lg:h-screen lg:w-[70px] lg:flex-col lg:items-center lg:gap-3 lg:bg-[#f7f7f7] lg:px-2 lg:py-4">
      {[
        {href:"/",label:"Home",Icon:Home},
        {href:"/inspiration-hub",label:"Videos",Icon:Video},
        {href:"/nano-banana-pro-prompts",label:"Create images",Icon:PlusSquare},
        {href:"/tools",label:"Tools",Icon:Bell},
        {href:"/blog",label:"Blog",Icon:BookOpen},
      ].map(({href,label,Icon}) => <a key={href} href={href} aria-label={label} aria-current={href === "/blog" ? "page" : undefined} className={`group relative flex h-12 w-12 items-center justify-center rounded-full text-[#2f2f2f] hover:bg-[#efefef] focus-visible:ring-2 focus-visible:ring-neutral-400 ${href === "/blog" ? "bg-[#efefef]" : ""}`}><Icon className="h-7 w-7" aria-hidden="true"/><span className="pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-xs text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">{label}</span></a>)}
    </nav>
    <main id="article-content" className="min-h-screen bg-[#FDFDFD] lg:ml-[70px]">
      <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl px-4 pt-6 text-sm text-gray-500 md:px-8 lg:px-10 xl:ml-16 xl:mr-64">
        <a href="/">Home</a> / <a href="/blog">Blog</a>
      </nav>
      {children}
    </main>
    <footer className="flex flex-wrap gap-x-6 gap-y-3 px-6 py-6 text-sm text-gray-500 sm:px-16 lg:ml-[70px]">
      <a href="/privacy">Privacy</a><a href="/agreement">Terms</a>
      <a href="/about">About</a><a href="/pricing">Pricing</a>
      {services.map(service => <a key={service.id} href={service.href}>{service.en}</a>)}
      <a href="/contact">Contact</a>
      <a href="mailto:team@curify-ai.com">team@curify-ai.com</a>
    </footer>
    {/* A plain optional script cannot reject the React component tree. */}
    <script async src="/editorial-tracking.js" data-track-endpoint={`${API_BASE}/interactions/track`} />
  </body></html>;
}
