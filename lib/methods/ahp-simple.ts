// AHP - Basitleştirilmiş versiyon: 3 pairwise comparison ile ağırlık hesapla

export interface AHPSimpleInput {
  o: number; // Occurrence value (1-10)
  s: number; // Severity value (1-10)
  d: number; // Detection value (1-10)
  s_vs_o: number; // Severity vs Occurrence (1-9)
  s_vs_d: number; // Severity vs Detection (1-9)
  o_vs_d: number; // Occurrence vs Detection (1-9)
}

export interface AHPSimpleResult {
  method: "AHP";
  weights: {
    occurrence: number;
    severity: number;
    detection: number;
  };
  consistency_ratio: number;
  is_consistent: boolean; // CR < 0.1
  score: number; // Ağırlıklı toplam skor
  raw_values: {
    occurrence: number;
    severity: number;
    detection: number;
  };
  computed_at: string;
}

// Random Index (RI) values for n=1 to 10
const RI_VALUES = [0, 0, 0.58, 0.90, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49];

/**
 * Basitleştirilmiş AHP: 3 pairwise comparison ile O-S-D ağırlıkları hesapla
 * 3x3 pairwise comparison matrix oluştur
 * Geometric mean method ile ağırlıkları hesapla
 * Consistency Ratio (CR) hesapla
 * Ağırlıklı toplam skor hesapla
 */
export function calculateSimpleAHP(input: AHPSimpleInput): AHPSimpleResult {
  const { o, s, d, s_vs_o, s_vs_d, o_vs_d } = input;

  // 3x3 Pairwise comparison matrix oluştur
  // Criteria sırası: O, S, D
  const pairwiseMatrix = [
    [1, 1 / s_vs_o, o_vs_d], // O satırı: O vs O=1, O vs S=1/s_vs_o, O vs D=o_vs_d
    [s_vs_o, 1, s_vs_d], // S satırı: S vs O=s_vs_o, S vs S=1, S vs D=s_vs_d
    [1 / o_vs_d, 1 / s_vs_d, 1], // D satırı: D vs O=1/o_vs_d, D vs S=1/s_vs_d, D vs D=1
  ];

  // Geometric mean method: Her satırın geometrik ortalamasını al
  const geometricMeans = pairwiseMatrix.map((row) => {
    const product = row.reduce((acc, val) => acc * val, 1);
    return Math.pow(product, 1 / 3); // 3 criteria olduğu için 1/3
  });

  // Normalize et (toplamı 1 olacak şekilde)
  const sum = geometricMeans.reduce((acc, val) => acc + val, 0);
  const weights = geometricMeans.map((gm) => gm / sum);

  // Lambda max hesapla (consistency check için)
  const weightedSums = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      weightedSums[i] += pairwiseMatrix[i][j] * weights[j];
    }
  }

  const lambdaMax = weightedSums.reduce((acc, ws, i) => acc + ws / weights[i], 0) / 3;

  // Consistency Index (CI)
  const n = 3;
  const CI = (lambdaMax - n) / (n - 1);

  // Consistency Ratio (CR)
  const RI = RI_VALUES[n]; // RI for n=3 is 0.58
  const CR = CI / RI;
  const isConsistent = CR < 0.1;

  // Ağırlıklı toplam skor hesapla (normalize edilmiş değerlerle)
  const normO = o / 10;
  const normS = s / 10;
  const normD = d / 10;

  const score = normO * weights[0] + normS * weights[1] + normD * weights[2];

  return {
    method: "AHP",
    weights: {
      occurrence: Number(weights[0].toFixed(4)),
      severity: Number(weights[1].toFixed(4)),
      detection: Number(weights[2].toFixed(4)),
    },
    consistency_ratio: Number(CR.toFixed(4)),
    is_consistent: isConsistent,
    score: Number(score.toFixed(4)),
    raw_values: {
      occurrence: o,
      severity: s,
      detection: d,
    },
    computed_at: new Date().toISOString(),
  };
}
