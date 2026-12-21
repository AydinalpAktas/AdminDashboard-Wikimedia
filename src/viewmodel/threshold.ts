// Validation for the raw text the user typed into the threshold box
export type ThresholdResult = { ok: true; value: number } | { ok: false; error: string };

export function parseThreshold(text: string): ThresholdResult {
  const t = text.trim();
  if (t === "") return { ok: false, error: "Enter a threshold, for example 600." };
  if (!/^-?\d+$/.test(t)) return { ok: false, error: "Threshold must be a whole number, like 600." };
  const n = Number(t);
  if (n < 0) return { ok: false, error: "Threshold cannot be negative." };
  if (!Number.isSafeInteger(n)) return { ok: false, error: "Threshold is too large." };
  return { ok: true, value: n };
}
