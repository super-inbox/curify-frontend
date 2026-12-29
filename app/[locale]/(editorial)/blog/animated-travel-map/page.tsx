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

export default function AnimatedTravelMap() {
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
            <p>How do you make an animated travel map for Reels when all you have is three pictures? Put the stops in order, draw a route between them and animate a train along the line. Our 15-second example takes you from Tokyo to Kyoto to Osaka, with each overnight stop visible even on mute.</p>
            <p>For moving scenery, try our <a href="/blog/comfyui-image-to-video-workflow">image-to-video workflow</a>. Here the illustrations stay still so the labels stay readable.</p>
          </header>
          <EditorialHero slug={slug} locale="en" ctaFirst />
          <h2>Watch the Japan rail itinerary in 15 seconds</h2>
          <p>Follow the red train at seconds three and eight. The diagram shows stop order and overnight bases. The line does not follow the tracks on a geographic map.</p>
          <video aria-label="Silent rail itinerary from Tokyo to Kyoto to Osaka" controls playsInline preload="none" width="1080" height="1920" className="mx-auto w-full max-w-xs rounded-2xl" src="/illustrations/travel/route.mp4" poster="/illustrations/travel/still0.jpg" />
          <SkillDownload travel />
          <h2>1. Turn five nights into a six-day rail itinerary</h2>
          <p>List each overnight base and the number of nights you stay there. Two nights in Tokyo mean the next check-in is on day three. Five nights across three cities put checkout on day six.</p>
          <ul className="list-disc pl-6">
            <li>Days 1–2 · Tokyo · Ueno · <a href="/nano-template/city-miniature/example/template-city-miniature-tokyo">Tokyo miniature</a></li>
            <li>Days 3–4 · Kyoto · Gion · <a href="/nano-template/series-travel/example/template-series-travel-kyoto-10-9-15-9-2026">Kyoto guide card</a></li>
            <li>Day 5 · Osaka · Namba · <a href="/nano-template/travel/example/template-travel-osaka">Osaka illustration</a></li>
          </ul>
          <h2>2. Keep city names outside the artwork</h2>
          <p>The Tokyo miniature is tall and the Osaka illustration is wide. A full-bleed crop would cut off part of Osaka. We fit each illustration inside the same paper frame and keep the city and overnight base in a separate column. The dates printed inside the example artwork belong to those illustrations. Replace dated art with your own before sharing a real itinerary.</p>
          <h2>3. Edit your route in trip.json</h2>
          <p>Extract the ZIP. Keep exactly three entries in the order you visit them. Put your JPEGs in the assets folder and match the filenames. For example, if you replace the Kyoto artwork with your own file named kyoto.jpg, change the second entry to match. To reproduce the sample unchanged, keep the original filename.</p>
          <pre>{JSON.stringify({name:"Kyoto",stay:"Gion",nights:2,art:"kyoto.jpg"}, null, 2)}</pre>
          <h2>4. Time the train and city changes</h2>
          <p>The train travels for two seconds per leg, starting at seconds three and eight. The city card changes halfway through each leg. Swapping city names keeps that timing but does not calculate a new geographic track.</p>
          <h2>5. Export a vertical MP4 with FFmpeg</h2>
          <p>Use Node.js 20 or later and FFmpeg with libx264 on your PATH. Review the small renderer first. From the extracted folder run these commands in a fresh copy to avoid overwriting earlier exports.</p>
          <pre>{"npm install --no-save sharp@0.34.5\nnode render.cjs"}</pre>
          <p>The script draws 360 frames and sends them to FFmpeg at 24 fps. Open route.mp4 and check the two transitions against still96.jpg and still216.jpg. The <a href="/nano-template/travel">Curify travel map template</a> makes static artwork. This local script handles the motion.</p>
          <h2>6. Check the Reels cover on your phone</h2>
          <p>Pause the video above on the last stop. Can you read all three neighborhoods without zooming? If a label crowds the next one, shorten it before rendering again. For a <a href="/use-cases/for-creators">creator series</a>, keep the same layout and hand off each approved cut through the <a href="/blog/social-media-publishing-workflow">publishing checklist</a>.</p>
          <h2>Which travel map workflow fits the trip?</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-base [&_th]:p-3 [&_td]:p-3 [&_tr]:border-b">
              <thead><tr><th scope="col">Approach</th><th scope="col">Best use</th><th scope="col">What to check</th></tr></thead>
              <tbody>
                <tr><th scope="row">Curify travel map</th><td>A single itinerary image</td><td>Verify names and distances before sharing.</td></tr>
                <tr><th scope="row">This three-stop renderer</th><td>A fixed 9:16 rail story</td><td>Each leg gets two seconds regardless of distance.</td></tr>
                <tr><th scope="row"><a href="https://www.remotion.dev/docs/maps" target="_blank" rel="noopener noreferrer">Remotion with MapLibre</a></th><td>A geographic route with camera movement</td><td>Bring coordinates and check your map provider’s terms.</td></tr>
                <tr><th scope="row">Image-to-video</th><td>Motion within a city scene</td><td>Review signs and small text frame by frame.</td></tr>
              </tbody>
            </table>
          </div>
          <h2>Three export problems to catch before posting</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li><strong>The train reaches the wrong city.</strong> The renderer reads the array in order. Move the whole stop entry, including its artwork.</li>
            <li><strong>The label and illustration disagree.</strong> Replace dated artwork before changing the trip dates. The script cannot rewrite text inside a JPEG.</li>
            <li><strong>The renderer cannot find an image.</strong> Compare the filename and capitalization with the assets folder. Use a plain JPEG filename without a directory prefix.</li>
          </ul>
          <p>For the first run, keep the original assets. Check the city order, read the labels at phone size and verify the checkout day. Then replace one picture and render again.</p>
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
