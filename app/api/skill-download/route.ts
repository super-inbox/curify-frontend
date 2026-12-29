import { readFile } from "node:fs/promises";
import path from "node:path";
import { isSkillAsset, skillDownloads } from "@/lib/skillDownloads";
import { API_BASE } from "@/lib/constants";

export const runtime = "nodejs";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex",
  "X-Content-Type-Options": "nosniff",
};
const error = (status: number) => new Response(null, {status, headers});
const files = {
  "travel-project": () => readFile(path.join(process.cwd(), "private/skills/travel-route.zip")),
  "travel-skill": () => readFile(path.join(process.cwd(), "private/skills/travel-route/SKILL.md")),
  "publishing-skill": () => readFile(path.join(process.cwd(), "private/skills/social-publishing/SKILL.md")),
};

export async function POST(req: Request) {
  const asset = new URL(req.url).searchParams.get("asset") ?? "";
  if (!isSkillAsset(asset)) return error(404);
  const authorization = req.headers.get("authorization");
  if (!authorization || !/^Bearer \S+$/i.test(authorization)) return error(401);
  try {
    const profile = await fetch((process.env.CURIFY_API_URL || API_BASE).replace(/\/$/, "") + "/user/profile", {
      headers: { Authorization: authorization },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
    });
    if (profile.status === 401 || profile.status === 403) return error(401);
    if (!profile.ok) return error(503);
    if (!(await profile.json())?.data?.user_id) return error(401);
    const file = await files[asset]();
    return new Response(new Uint8Array(file), {headers: {
      ...headers,
      "Content-Type": asset === "travel-project" ? "application/zip" : "text/markdown; charset=utf-8",
      "Content-Disposition": 'attachment; filename="' + skillDownloads[asset].name + '"',
    }});
  } catch {
    return error(503);
  }
}
