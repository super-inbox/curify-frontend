import type { Metadata } from "next";
import { EditorialHero, EditorialFooter } from "@/app/[locale]/_components/EditorialBlogEngagement";
import { getCanonicalUrl, getLanguagesMap } from "@/lib/canonical";
import { recentBlogEntries } from "@/lib/recent-blog-entries";
import blogs from "@/public/data/blogs.json";
import { SkillDownload } from "../SkillDownload";

const slug = "animated-travel-map";
const route = `/blog/${slug}`;
const article = blogs.find((blog) => blog.slug === slug)!;
const hero = recentBlogEntries[slug];
const publishedOn = "2026-12-29";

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
            <p>Two nights in Ueno, two in Gion and one in Namba. I wanted a friend watching on a phone to see where we would sleep each night, even with the sound off. In this example the city art stays still. A little red train moves between the three stops.</p>
            <p>Watch the 15-second export, then download the editable files below. For a trip with a moving camera instead, see our <a href="/blog/comfyui-image-to-video-workflow">image-to-video workflow</a>.</p>
          </header>
          <video aria-label="Silent rail itinerary from Tokyo to Kyoto to Osaka" controls playsInline preload="none" width="1080" height="1920" className="mx-auto w-full max-w-xs rounded-2xl" src="/illustrations/travel/route.mp4" poster="/illustrations/travel/still0.jpg" />
          <SkillDownload travel />
          <h2>1. Count nights before drawing the route</h2>
          <p>The first version of a travel plan often lists cities and dates. For a short video, a more useful input is the neighborhood where you unpack. Two nights in Tokyo mean the next check-in is on day three. Five nights across three cities put checkout on day six.</p>
          <ul className="list-disc pl-6">
            <li>Days 1–2 · Tokyo · Ueno · <a href="/nano-template/city-miniature/example/template-city-miniature-tokyo">Tokyo miniature</a></li>
            <li>Days 3–4 · Kyoto · Gion · <a href="/nano-template/series-travel/example/template-series-travel-kyoto-10-9-15-9-2026">Kyoto guide card</a></li>
            <li>Day 5 · Osaka · Namba · <a href="/nano-template/travel/example/template-travel-osaka">Osaka illustration</a></li>
          </ul>
          <h2>2. Keep city names outside the artwork</h2>
          <p>The Tokyo miniature is tall and the Osaka illustration is wide. A full-bleed crop would cut off part of Osaka. We fit each illustration inside the same paper frame and keep the city and overnight base in a separate column. The dates printed inside the example artwork belong to those illustrations. Replace dated art with your own before sharing a real itinerary.</p>
          <EditorialHero slug={slug} locale="en" ctaFirst />
          <h2>3. Change the stops in trip.json</h2>
          <p>Extract the ZIP. Keep exactly three entries in the order you visit them. Put your JPEGs in the assets folder and match the filenames. Here is one entry.</p>
          <pre>{JSON.stringify({name:"Kyoto",stay:"Gion",nights:2,art:"kyoto.jpg"}, null, 2)}</pre>
          <p>The train travels for two seconds per leg, starting at seconds three and eight. The city card changes halfway through each leg. Swapping city names keeps that timing but does not calculate a new geographic track.</p>
          <h2>4. Export the vertical MP4 locally</h2>
          <p>Use Node.js 20 or later and FFmpeg with libx264 on your PATH. Review the small renderer first. From the extracted folder run these commands in a fresh copy to avoid overwriting earlier exports.</p>
          <pre>{"npm install --no-save sharp@0.34.5\nnode render.cjs"}</pre>
          <p>The script draws 360 frames and sends them to FFmpeg at 24 fps. Open route.mp4 and check the two transitions against still96.jpg and still216.jpg. The <a href="/nano-template/travel">Curify travel map template</a> makes static artwork. This local script handles the motion.</p>
          <h2>5. Check the final frame on your phone</h2>
          <p>Pause the <a href="/illustrations/travel/route.mp4">finished video</a> on the last stop. Can you read all three neighborhoods without zooming? If a label crowds the next one, shorten it before rendering again. For a <a href="/use-cases/for-creators">creator series</a>, keep the same layout and hand off each approved cut through the <a href="/blog/social-media-publishing-workflow">publishing checklist</a>.</p>
          <h2>Questions about the route animation</h2>
          <h3>Can I use the map for navigation?</h3><p>No. The curve shows stop order. Check actual connections and travel times in a navigation app.</p>
          <h3>Do I need Google Maps Timeline?</h3><p>No. Three city names and overnight areas are enough. Keep private location history off the project.</p>
          <h3>Can I add a fourth city?</h3><p>The sample has three slots. A fourth needs another card, a new marker position and a longer timeline.</p>
          <h3>Does the Skill need a paid map API?</h3><p>No. The included renderer draws its own route locally. You can use your own illustrations.</p>
          <h3>Can I use the end frame as a cover?</h3><p>Yes. The export includes still359.jpg at 540 × 960. Check the rights to your source pictures before distributing the cover.</p>
        </article>
      <EditorialFooter
        slug={slug}
        locale="en"
        primary={{
          label: "Make a travel map",
          description: "Start with a destination and dates for your own illustrated itinerary.",
          href: "/nano-template/travel",
        }}
      />
    </div>
  );
}
