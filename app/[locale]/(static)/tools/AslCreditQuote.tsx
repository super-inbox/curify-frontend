import { creditsToDollars } from "@/lib/pricing";
import { minimumTopUp } from "@/lib/topUpPolicy";

export function AslCreditQuote({ required, available, zh }: {
  required: number; available: number; zh: boolean;
}) {
  const shortfall = Math.max(0, required - available);
  const minimum = minimumTopUp({ required, available });
  const price = creditsToDollars(minimum).toFixed(2);
  return (
    <div role="status" className="my-3 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-950">
      <p>{zh ? `预计需要 ${required} 积分 · 可用 ${available} 积分` : `Estimated ${required} credits · ${available} available`}</p>
      {shortfall > 0 && <>
        <p className="mt-1 font-semibold">{zh
          ? `还差 ${shortfall} 积分 · 最低充值 ${minimum} 积分（$${price}）`
          : `${shortfall} credit${shortfall === 1 ? "" : "s"} short · Minimum top-up $${price} (${minimum} credits)`}</p>
        <p className="mt-1 text-xs">{zh ? "先保存项目，核实视频时长后再确认付款。" : "Save your project first. Review payment after we verify the duration."}</p>
      </>}
    </div>
  );
}
