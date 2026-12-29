import type { Metadata } from "next";
import { EditorialHero, EditorialFooter } from "@/app/[locale]/_components/EditorialBlogEngagement";
import { getCanonicalUrl, getLanguagesMap } from "@/lib/canonical";
import { recentBlogEntries } from "@/lib/recent-blog-entries";
import blogs from "@/public/data/blogs.json";
import { SkillDownload } from "../SkillDownload";
import { PublishingWorkflowBody } from "./article";

const slug = "social-media-publishing-workflow";
const route = `/blog/${slug}`;
const article = blogs.find((blog) => blog.slug === slug)!;
const hero = recentBlogEntries[slug];
const publishedOn = "2026-12-05";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const canonical = getCanonicalUrl("en", route);
  return {
    title: { absolute: `${article.title} | Curify` },
    description: article.metaDescription,
    alternates: {
      canonical,
      languages: getLanguagesMap(route, article.locales),
    },
    robots: { index: locale === "en", follow: true },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.metaDescription,
      url: canonical,
      publishedTime: publishedOn,
      modifiedTime: article.lastmod,
      images: [{ url: new URL(hero.image, canonical).href, ...hero.imageSize, alt: hero.en[0] }],
    },
  };
}

export default function SocialMediaPublishingWorkflow() {
  return (
    <div className="mx-auto max-w-5xl px-1 py-10 sm:px-6 md:py-16">
        <article
          lang="en"
          className="text-base leading-7 text-slate-800 md:text-lg md:leading-8
            [&_a]:text-purple-700 [&_a]:underline [&_a]:underline-offset-2
            [&_h2]:mb-4 [&_h2]:mt-11 [&_h2]:text-2xl [&_h2]:font-semibold
            [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold
            [&_p]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-slate-100
            [&_pre]:p-4 [&_pre]:text-sm"
        >
          <header>
            <h1 className="my-4 text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
              {article.title}
            </h1>
            <p className="text-sm text-slate-600">
              Curify · <time dateTime={publishedOn}>{article.date}</time> · {article.readTime}
            </p>
            <p>The editor exports four videos. By the end of the day, two accounts have posted, one video is still processing, and a fourth is waiting for someone to sign in and publish it. The files are ready. Which posts are actually live? Keep one row per episode, platform and account, and mark it published only after checking the live link.</p>
            <p>This guide starts with a finished file. If you’re still assembling the video, start with the <a href="/blog/animated-travel-map">three-stop travel animation</a>. Then use the exported MP4 to test the queue below.</p>
          </header>
          <EditorialHero slug={slug} locale="en" ctaFirst />
          <SkillDownload />
          <PublishingWorkflowBody />
        </article>
      <EditorialFooter
        slug={slug}
        locale="en"
        primary={{
          label: "Discuss your publishing workflow",
          description: "Tell us which accounts you publish to and where scheduling, archiving or reporting takes time.",
          href: "/contact",
        }}
      />
    </div>
  );
}
