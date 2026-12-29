import { browseLabels } from "@/lib/browseLabels";
import { getCanonicalPath } from "@/lib/canonical";

const groups = {
  maps: ["travel","series-travel","3d-region-landmark-map","whimsical-travel-map","world-travel-map-illustration","tourist-spot-watercolor-map-infographic"],
  guides: ["country-top10-travel-destinations","country-dos-and-donts-infographic","best-cities-travel-infographic","travel-packing-guide-infographic","global-city-walkability-infographic-card","weather","regional-alcoholic-drinks-infographic"],
  journals: ["watercolor-travel-journal-collage","vintage-travel-scrapbook-poster","cultural-travel-journey-infographic","country-tourism-collage-poster"],
  posters: ["city-miniature","country-souvenirs-watercolor","world-landmark-vintage-info-poster","city-landmark-fridge-magnet-collection","landmark-four-seasons-poster","watercolor-world-map-illustration"],
} as const;

export function TravelHub({locale, translate}: {locale:string; translate:(key:string)=>string | undefined}) {
  const t = browseLabels(locale);
  const link = (slug:string) => getCanonicalPath(locale, "/nano-template/"+slug);
  return <section className="mx-auto max-w-[1600px] px-4 pb-8 sm:px-6 lg:px-8">
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {(Object.keys(groups) as (keyof typeof groups)[]).map(key => <details key={key} className="self-start rounded-2xl border border-neutral-200 bg-white p-4">
        <summary className="cursor-pointer font-semibold text-purple-700">{t[key]} ({groups[key].length})</summary>
        <ul className="mt-3 space-y-3 text-sm">{groups[key].map(id => <li key={id}><a className="hover:underline" href={link(id)}>{translate("template-"+id+".category") || id}</a></li>)}</ul>
      </details>)}
    </div>
    <div className="mt-5 flex flex-wrap items-center gap-5 rounded-3xl border border-purple-100 bg-purple-50/50 p-4 sm:p-6">
      <video className="w-40 max-w-full rounded-2xl" width="180" height="320" controls playsInline preload="none" poster="/illustrations/travel/still0.jpg" src="/illustrations/travel/route.mp4" aria-label={t.animation} />
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="text-xl font-semibold">{t.stay} · {t.animation}</h2>
        <ol className="my-3 space-y-1 text-sm">{[
          ["travel","travel-tokyo","Tokyo · Ueno"],
          ["series-travel","series-travel-kyoto-10-9-15-9-2026","Kyoto · Gion"],
          ["travel","travel-osaka","Osaka · Namba"],
        ].map(([id,example,name],i)=><li key={id+example}><a className="hover:underline" href={link(id)+"/example/template-"+example}>0{i+1} · {name} · {i===2?1:2} × ☾</a></li>)}</ol>
        <a href="/blog/animated-travel-map" className="inline-block rounded-full bg-purple-700 px-4 py-2 text-sm font-semibold text-white">{t.english} · MP4 + Skill →</a>
      </div>
      <a className="flex items-center gap-3 text-sm font-semibold text-purple-700" href={link("3d-region-landmark-map")+"/example/template-3d-region-landmark-map-japan"}>
        <img src="/illustrations/travel/japan.jpg" alt="Japan" loading="lazy" className="w-24 rounded-xl" width="96" height="129" />{t.maps} →
      </a>
    </div>
  </section>;
}
