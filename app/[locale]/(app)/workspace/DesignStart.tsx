import { useState } from "react";
import ReferenceImageUpload from "@/app/[locale]/_components/ReferenceImageUpload";
import PackagingMockupForm from "@/app/[locale]/_components/PackagingMockupForm";
import { designTask, greetings, labels, workflows, type DesignEntry } from "@/lib/designEntry";
import { IMAGE_GENERATION_CREDITS, PRODUCT_VIDEO_CREDITS } from "@/lib/pricing";
import type { StudioTask } from "@/lib/workspaceStudio";

type Props = {
  entry: DesignEntry;
  subject?: string;
  zh: boolean;
  busy: boolean;
  change: (entry: DesignEntry, subject?: string) => void;
  submit: (task: StudioTask) => void;
};
export default function DesignStart({ entry, subject, zh, busy, change, submit }: Props) {
  const [uploading, setUploading] = useState(false);
  const { domain, choice } = entry;
  const text = (en: string, cn: string) => (zh ? cn : en);
  const options = zh ? labels[domain] : workflows[domain];
  const video = domain === "product" && choice === 1;
  const field = "mt-1 w-full rounded-xl border border-neutral-200 bg-white p-3 text-sm text-neutral-900";
  const patch = (values: Partial<DesignEntry>) => change({ ...entry, ...values }, subject);
  const price = video ? PRODUCT_VIDEO_CREDITS : IMAGE_GENERATION_CREDITS;
  const ready =
    domain === "product" ? !!subject && (!video || !!entry.name?.trim()) : !!subject || !!entry.brief.trim();
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h2 className="text-lg font-semibold">{greetings[domain][zh ? 1 : 0]}</h2>
      <div className="flex flex-wrap gap-2">
        {options.map((label, index) => (
          <button
            type="button"
            key={label}
            disabled={busy || uploading}
            aria-pressed={choice === index}
            onClick={() => patch({ choice: index })}
            className="cursor-pointer rounded-xl border px-4 py-3 text-sm font-semibold hover:border-purple-400 aria-pressed:border-purple-500 aria-pressed:bg-purple-50 aria-pressed:text-purple-700"
          >
            {label}
          </button>
        ))}
      </div>
      {domain === "packaging" && choice === 2 ? (
        <PackagingMockupForm initialImage={subject} />
      ) : (
        <>
          <ReferenceImageUpload
            value={subject || null}
            label={
              domain === "product" ? text("Product photo", "商品照片") : text("Reference image", "参考图")
            }
            required={domain === "product"}
            onChange={(url) => change(entry, url || undefined)}
            onUploadingChange={setUploading}
          />
          {video && (
            <>
              <label className="block text-sm">
                {text("Product name", "商品名")} *
                <input
                  className={field}
                  value={entry.name || ""}
                  onChange={(e) => patch({ name: e.target.value })}
                />
              </label>
              <label className="block text-sm">
                {text("Video format", "视频比例")}
                <select
                  className={field}
                  value={entry.orientation || "portrait"}
                  onChange={(e) =>
                    patch({ orientation: e.target.value === "portrait" ? "portrait" : "landscape" })
                  }
                >
                  <option value="portrait">9:16</option>
                  <option value="landscape">16:9</option>
                </select>
              </label>
            </>
          )}
          <label className="block text-sm">
            {video
              ? text("Selling points (optional, one per line)", "卖点（选填，每行一个）")
              : text("Your brief", "制作要求")}
            <textarea
              className={field}
              rows={2}
              value={video ? (entry.features ?? entry.brief) : entry.brief}
              onChange={(e) => patch(video ? { features: e.target.value } : { brief: e.target.value })}
              placeholder={
                domain === "education"
                  ? text("Enter a topic or word list", "输入主题或词表")
                  : text("Describe what you need", "描述你想制作的内容")
              }
            />
          </label>
          {choice !== undefined && (
            <button
              disabled={busy || uploading || !ready}
              onClick={() => {
                const task = designTask({ ...entry, features: entry.features ?? entry.brief }, subject, zh);
                if (task) submit(task);
              }}
              className="w-full cursor-pointer rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {text("Generate", "生成")} · {price} {text("credits", "积分")}
            </button>
          )}
        </>
      )}
    </div>
  );
}
