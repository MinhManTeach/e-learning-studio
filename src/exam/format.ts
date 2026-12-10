/** Vietnamese score display only; calculations and API values stay numeric. */
export function formatPoints(value: number): string {
  return Number.isFinite(value)
    ? new Intl.NumberFormat("vi-VN", {
        useGrouping: false,
        maximumFractionDigits: 4,
      }).format(value)
    : "";
}
/** Normalize a score written inside prose without changing other math numbers. */
export function formatPointText(text: string): string {
  return text.replace(
    /(\d+)\.(\d+)(?=\s*(?:điểm|đ(?![\p{L}\p{N}])))/gu,
    "$1,$2",
  );
}
export function parsePoints(value: string): number {
  const text = value.trim();
  return /^\d*(?:[,.]\d*)?$/.test(text) ? Number(text.replace(",", ".")) : NaN;
}
