import { notFound } from "next/navigation";
import { isSkillAsset, skillDownloads } from "@/lib/skillDownloads";
import DownloadAction from "./DownloadAction";

export const metadata = {title: "Download a Curify Skill", robots: {index:false,follow:false}};

export default async function DownloadPage({params}: {params: Promise<{asset:string}>}) {
  const {asset} = await params;
  if (!isSkillAsset(asset)) notFound();
  const item = skillDownloads[asset];
  return <main className="mx-auto max-w-xl px-5 py-16">
    <h1 className="text-2xl font-bold">{item.label}</h1>
    <DownloadAction asset={asset} />
    <a className="text-sm text-purple-700 underline" href={'/blog/'+item.article+'#skill'}>Back to the article</a>
  </main>;
}
