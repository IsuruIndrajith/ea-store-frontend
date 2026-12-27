export const DASH = "—";
export const pct = (v: number | null | undefined, signed = false) =>
  v == null || !Number.isFinite(v) ? DASH : `${signed && v > 0 ? "+" : ""}${v.toFixed(1)}%`;
export const tone = (v: number | null | undefined) =>
  v == null
    ? ""
    : v < 0
      ? "text-red-600 light:text-red-700"
      : "text-emerald-600 light:text-emerald-700";
