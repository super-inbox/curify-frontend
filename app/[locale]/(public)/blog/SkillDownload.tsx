import type { SkillAsset } from "@/lib/skillDownloads";

function FileLink({asset, children}: {asset: SkillAsset; children: React.ReactNode}) {
  return <a href={`/skill-download/${asset}`} rel="nofollow" className="rounded-lg border border-purple-200 bg-white px-3 py-2 text-sm font-semibold">
    {children}
  </a>;
}

export function SkillDownload({travel = false}: {travel?: boolean}) {
  return <aside id="skill" className="my-6 scroll-mt-6 rounded-2xl border border-purple-100 bg-purple-50 p-5 text-base">
    <strong>{travel ? "Three-stop travel animation" : "Social publishing review"} · Agent Skill</strong>
    <p>{travel ? "The ZIP contains three illustrations, trip.json, the renderer and SKILL.md. To export video you’ll need Node.js, Sharp and FFmpeg. The separate Skill file contains instructions only." : "Give your agent the checklist and an approved video. It prepares a posting queue and a review plan. You keep control of your accounts and publish each post yourself."}</p>
    <p className="text-sm text-slate-600">Sign in to download. After sign-in, the selected file downloads automatically.</p>
    <div className="flex flex-wrap gap-3">
      {travel && <FileLink asset="travel-project">Download project (.zip)</FileLink>}
      <FileLink asset={travel ? "travel-skill" : "publishing-skill"}>Download SKILL.md</FileLink>
    </div>
  </aside>;
}
