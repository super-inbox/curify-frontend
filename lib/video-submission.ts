import { ApiError } from "@/services/api";

export function submissionFailure(error: unknown, submitted: boolean, zh: boolean) {
  const status = error instanceof ApiError ? error.status : undefined;
  const code = status ?? "unknown";
  const reason = submitted ? `create:${code}` : `preflight:${code}`;
  let message: string;
  if (status === 401) {
    message = zh ? "请重新登录后继续。" : "Please sign in again to continue.";
  } else if (submitted && status === 404) {
    message = zh ? "找不到视频，请重新上传。" : "Video unavailable. Please upload it again.";
  } else if (status === 400 || status === 422) {
    message = zh ? "请检查视频时长和任务设置。" : "Please check your video length and task settings.";
  } else if (!submitted) {
    message = zh ? "提交前检查失败，尚未创建项目。请重试。" : "Preflight failed. No project was submitted. Please retry.";
  } else {
    message = zh ? "未能确认项目是否创建。视频和设置已保留，请重试。"
      : "We couldn’t confirm your project. Your video and settings are still here. Please retry.";
  }
  return { reason, message };
}
