/** Historical 2026-11-27 sample: watercolor 2, lineart 1 generate events.
 * Not a popularity ranking: keep all other choices behind More formats.
 */
export const DETAIL_PRIMARY_FORMATS = new Set(['watercolor', 'lineart']);
export function visibleDetailFormats<T extends {key: string}>(formats: T[], expanded: boolean, selected: string | null): T[] {
  if (expanded) return formats;
  const primary = [...formats.filter(f => DETAIL_PRIMARY_FORMATS.has(f.key)), ...formats.filter(f => !DETAIL_PRIMARY_FORMATS.has(f.key))].slice(0, 2);
  return formats.filter(f => primary.includes(f) || f.key === selected);
}
