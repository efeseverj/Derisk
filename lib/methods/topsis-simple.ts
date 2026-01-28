// TOPSIS - Basitleştirilmiş versiyon: O-S-D değerleriyle tek alternatif skoru hesapla

export interface TOPSISSimpleInput {
  o: number; // Occurrence value (1-10)
  s: number; // Severity value (1-10)
  d: number; // Detection value (1-10)
  wO: number; // Weight for Occurrence (0-1)
  wS: number; // Weight for Severity (0-1)
  wD: number; // Weight for Detection (0-1)
}

export interface TOPSISSimpleResult {
  method: "TOPSIS";
  score: number; // 0-1 arası, 1=ideal
  weighted_values: {
    occurrence: number;
    severity: number;
    detection: number;
  };
  raw_values: {
    occurrence: number;
    severity: number;
    detection: number;
  };
  computed_at: string;
}

/**
 * Basitleştirilmiş TOPSIS: Tek alternatif için O-S-D değerlerini ağırlıklandırarak skor hesapla
 * Normalizasyon: Her değer / max(10)
 * Ağırlıklı değer: normalized * weight
 * Skor: Ağırlıklı değerlerin toplamı (0-1 arası)
 */
export function calculateSimpleTOPSIS(input: TOPSISSimpleInput): TOPSISSimpleResult {
  const { o, s, d, wO, wS, wD } = input;

  // Normalize (max değer 10 olduğu için)
  const normO = o / 10;
  const normS = s / 10;
  const normD = d / 10;

  // Ağırlıklandır
  const weightedO = normO * wO;
  const weightedS = normS * wS;
  const weightedD = normD * wD;

  // Toplam skor (0-1 arası)
  const score = weightedO + weightedS + weightedD;

  return {
    method: "TOPSIS",
    score: Number(score.toFixed(4)),
    weighted_values: {
      occurrence: Number(weightedO.toFixed(4)),
      severity: Number(weightedS.toFixed(4)),
      detection: Number(weightedD.toFixed(4)),
    },
    raw_values: {
      occurrence: o,
      severity: s,
      detection: d,
    },
    computed_at: new Date().toISOString(),
  };
}
