// Basit PF-VIKOR hesaplaması (O-S-D çarpımı tabanlı)
export type PFVikorSimpleInput = {
  o: number; // Occurrence (1-10)
  s: number; // Severity (1-10)
  d: number; // Detection (1-10)
};

export type PFVikorSimpleOutput = {
  method: "PF_VIKOR";
  q_score: number;
  rpn: number;
  normalized_score: number;
  occurrence: number;
  severity: number;
  detection: number;
  computed_at: string;
};

export function calculateSimplePFVIKOR(input: PFVikorSimpleInput): PFVikorSimpleOutput {
  const { o, s, d } = input;
  
  // RPN hesabı
  const rpn = o * s * d;
  
  // Daha hassas bir normalizasyon: 
  // O=5, S=5, D=5 (Orta) -> Q=0.5 olsun istiyoruz.
  // Küp kök alarak lineerleştirme yapıyoruz (linearization of risk perception)
  const normalized_linear = Math.pow(rpn, 1/3) / 10;
  
  // Q score: VIKOR'da 0=İDEAL, 1=RİSKLİ (veya yöntemine göre tam tersi)
  // Bizim sistemde Q'nun düşük olması riskin düşük (güvenli) olduğunu temsil ederse:
  // Q = 1 - normalized_linear (Eski mantık)
  // Ama kullanıcı yüksek değerleri yüksek risk görmek istiyorsa:
  const q_score = normalized_linear; // Artık RPN arttıkça Q da artar (0=Güvenli, 1=Maks Risk)
  
  return {
    method: "PF_VIKOR",
    q_score: Math.max(0, Math.min(1, q_score)),
    rpn,
    normalized_score: normalized_linear,
    occurrence: o,
    severity: s,
    detection: d,
    computed_at: new Date().toISOString(),
  };
}
