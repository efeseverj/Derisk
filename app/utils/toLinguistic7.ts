export type Linguistic7 = "VL" | "L" | "ML" | "M" | "MH" | "H" | "VH";

export function toLinguistic7(value: number): Linguistic7 {
  const v = Math.max(1, Math.min(10, Math.round(value)));
  if (v <= 2) return "VL";
  if (v === 3) return "L";
  if (v === 4) return "ML";
  if (v === 5) return "M";
  if (v === 6) return "MH";
  if (v <= 8) return "H";
  return "VH";
}
