export function SkillDownload({travel = false}: {travel?: boolean}) {
  const folder = travel ? "travel-route" : "social-publishing";
  return <aside className="my-6 rounded-2xl border border-purple-100 bg-purple-50 p-5 text-base">
    <strong>{travel ? "Three-stop travel animation" : "Social publishing review"} · Agent Skill</strong>
    <p>{travel ? "The ZIP includes three example images, the renderer, itinerary and instructions. Requires Node.js, Sharp and FFmpeg." : "Use this checklist with a finished video to plan releases and compare results. It does not sign in or publish."}</p>
    <div className="flex flex-wrap gap-4">
      {travel && <a href="/skills/travel-route.zip" download>Download project (.zip)</a>}
      <a href={`/skills/${folder}/SKILL.md`} download>Download SKILL.md</a>
    </div>
  </aside>;
}
