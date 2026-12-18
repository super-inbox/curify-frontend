export const VIDEO_TASK_EXPERIMENT = 'video-task-ui-v1';
export const DEFAULT_VIDEO_TASK_PERCENT = 75;
export type VideoTaskArm = 'control' | 'treatment';
export function videoTaskPercent(value = process.env.NEXT_PUBLIC_VIDEO_TASK_UI_PERCENT): number {
  if (value === undefined || value === '') return DEFAULT_VIDEO_TASK_PERCENT;
  const percent = Number(value);
  return Number.isFinite(percent) && percent >= 0 && percent <= 100 ? percent : DEFAULT_VIDEO_TASK_PERCENT;
}
// Public entry changes ship to everyone. Only signed-in accounts are randomized.
export function assignVideoTask(userId?: string | number | null, percent = videoTaskPercent()) {
  const user = userId !== undefined && userId !== null && /^\d+$/.test(String(userId)) && Number(userId)>0 ? String(userId) : null;
  let hash = 2166136261;
  for (const char of VIDEO_TASK_EXPERIMENT + ':user:' + (user || '')) hash = Math.imul(hash ^ char.charCodeAt(0),16777619);
  const bucket = user ? (hash >>> 0) % 10000 : null;
  const forced = user === '155' && percent > 0;
  const variant:VideoTaskArm = !user || (percent > 0 && (forced || (bucket !== null && bucket < percent * 100))) ? 'treatment' : 'control';
  return {version:VIDEO_TASK_EXPERIMENT,variant,percent,bucket,forced,eligible:!!user};
}
