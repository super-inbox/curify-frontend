import { NextResponse } from "next/server";
import { buildSearchGenerationPlan } from "@/lib/searchGenerationPlan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_QUERY_LENGTH = 200;

export async function POST(request: Request) {
  let body: { query?: unknown; locale?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const query = typeof body.query === "string" ? body.query.trim() : "";
  const locale = typeof body.locale === "string" ? body.locale : "en";
  if (!query || query.length > MAX_QUERY_LENGTH) {
    return NextResponse.json(
      { error: "query must contain 1-200 characters" },
      { status: 400 },
    );
  }

  try {
    const started = Date.now();
    const plan = await buildSearchGenerationPlan(query, locale);
    // Bounded metadata only: queries, params and model responses can contain private input.
    const rejectionCounts: Record<string, number> = {};
    for (const rejected of plan.diagnostics?.rejected ?? []) {
      for (const reason of rejected.reasons) rejectionCounts[reason] = (rejectionCounts[reason] ?? 0) + 1;
    }
    console.info("[search-generation-plan]", {
      status: plan.status, source: plan.source, stage: plan.diagnostics?.stage,
      reason: plan.diagnostics?.reason, direction_count: plan.directions.length,
      rejection_counts: rejectionCounts, elapsed_ms: Date.now() - started,
    });
    return NextResponse.json(plan);
  } catch {
    console.error("[search-generation-plan]", { status: "unavailable", reason: "unexpected_failure" });
    return NextResponse.json(
      { error: "unable to build generation plan" },
      { status: 500 },
    );
  }
}
