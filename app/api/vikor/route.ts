import { toLinguistic7 } from "@/app/lib/linguistic";

export const runtime = "nodejs";

// Linguistic scales for 7-point
const LINGUISTIC_SCALES = {
  "7_point": {
    "VL": { membership: 0.1, non_membership: 0.9 },
    "L": { membership: 0.25, non_membership: 0.75 },
    "ML": { membership: 0.4, non_membership: 0.6 },
    "M": { membership: 0.5, non_membership: 0.5 },
    "MH": { membership: 0.6, non_membership: 0.4 },
    "H": { membership: 0.75, non_membership: 0.25 },
    "VH": { membership: 0.9, non_membership: 0.1 },
  },
};

// Convert percentage to linguistic term
function percentToLinguistic(percent: number): string {
  if (percent <= 10) return "VL";
  if (percent <= 20) return "L";
  if (percent <= 35) return "ML";
  if (percent <= 50) return "M";
  if (percent <= 65) return "MH";
  if (percent <= 85) return "H";
  return "VH";
}

// Extract linguistic term from risk notes (minimal impact)
function extractLinguisticFromNotes(notes: string): string | undefined {
  const lower = notes.toLowerCase();
  // Only strong keywords increase detection difficulty
  if (lower.includes("gizli") || lower.includes("saklı")) return "VH"; // Hidden = Very Hard
  if (lower.includes("kırık") || lower.includes("kopma")) return "VH";
  if (lower.includes("dayanıksız") || lower.includes("hasar")) return "H";
  return undefined; // Will use default calculation
}

// Calculate detection based on delay + quality relationship
function calculateDetection(delayPercent: number, qualityPercent: number, notes: string): string {
  // Check for explicit keywords first
  const notesDetection = extractLinguisticFromNotes(notes);
  if (notesDetection) return notesDetection;

  // Otherwise: high delay + low quality = hard to detect (hidden issues)
  const delayRatio = delayPercent / 100;
  const qualityRatio = qualityPercent / 100;
  
  // Combined risk score
  const combinedRisk = (delayRatio * 0.6) + ((1 - qualityRatio) * 0.4);

  if (combinedRisk >= 0.75) return "VH"; // Very High risk = Hard to detect
  if (combinedRisk >= 0.6) return "H";
  if (combinedRisk >= 0.45) return "MH";
  if (combinedRisk >= 0.3) return "M";
  if (combinedRisk >= 0.15) return "ML";
  if (combinedRisk >= 0.05) return "L";
  return "VL";
}

// Pythagorean Fuzzy aggregation
function aggregatePythagoreanFuzzy(
  evaluations: Array<{ membership: number; non_membership: number }>
) {
  if (evaluations.length === 0) return { membership: 0.5, non_membership: 0.5 };

  const n = evaluations.length;

  // Pythagorean mean
  const sumMembershipSq = evaluations.reduce((sum, e) => sum + e.membership ** 2, 0);
  const sumNonMembershipSq = evaluations.reduce((sum, e) => sum + e.non_membership ** 2, 0);

  const aggMembership = Math.sqrt(sumMembershipSq / n);
  const aggNonMembership = Math.sqrt(sumNonMembershipSq / n);

  return { membership: aggMembership, non_membership: aggNonMembership };
}

// Map linguistic term to numeric risk score (0-1)
function linguisticToScore(term: string): number {
  const scores: { [key: string]: number } = {
    "VL": 0.1,   // Very Low = 0.1
    "L": 0.25,   // Low = 0.25
    "ML": 0.4,   // Medium Low = 0.4
    "M": 0.5,    // Medium = 0.5
    "MH": 0.6,   // Medium High = 0.6
    "H": 0.75,   // High = 0.75
    "VH": 0.9,   // Very High = 0.9
  };
  return scores[term] || 0.5;
}

// VIKOR Q-index: simple average of risk scores
function calculateVikorQ(
  occurrenceTerm: string,
  severityTerm: string,
  detectionTerm: string,
  v: number = 0.5
) {
  const O = linguisticToScore(occurrenceTerm);
  const S = linguisticToScore(severityTerm);
  const D = linguisticToScore(detectionTerm);

  // Weighted average: Occurrence 40%, Severity 35%, Detection 25%
  const Q = (O * 0.4) + (S * 0.35) + (D * 0.25);

  return { Q: Math.min(1, Math.max(0, Q)), S, R: D }; // R represents detection difficulty
}

function riskLevel(q: number): string {
  if (q >= 0.65) return "Kritik";
  if (q >= 0.5) return "Yüksek";
  if (q >= 0.35) return "Orta";
  if (q >= 0.2) return "Düşük";
  return "Çok Düşük";
}

export async function POST(request: Request) {
  try {
    const { suppliers } = await request.json();

    if (!suppliers || suppliers.length === 0) {
      return Response.json({ error: "No suppliers provided" }, { status: 400 });
    }

    const scales = LINGUISTIC_SCALES["7_point"];
    const results = [];

    for (const supplier of suppliers) {
      const delayPercent = parseFloat(supplier["Gecikme Oranı (%)"] || "0");
      const qualityPercent = parseFloat(supplier["Kalite Onay Oranı (%)"] || "50");
      const notes = supplier["Risk Notları / Operasyonel Durum"] || supplier.notes || "";

      const suppliedOccurrence = supplier.occurrence;
      const suppliedSeverity = supplier.severity;
      const suppliedDetection = supplier.detection;

      // Convert metrics to linguistic terms (prefer provided terms or 1-10 sliders)
      const occurrenceTerm = suppliedOccurrence
        ? typeof suppliedOccurrence === "number"
          ? toLinguistic7(suppliedOccurrence)
          : suppliedOccurrence
        : percentToLinguistic(delayPercent);

      const severityTerm = suppliedSeverity
        ? typeof suppliedSeverity === "number"
          ? toLinguistic7(suppliedSeverity)
          : suppliedSeverity
        : percentToLinguistic(100 - qualityPercent); // Invert quality

      const detectionTerm = suppliedDetection
        ? typeof suppliedDetection === "number"
          ? toLinguistic7(suppliedDetection)
          : suppliedDetection
        : calculateDetection(delayPercent, qualityPercent, notes);

      // Get fuzzy values for both experts (simulate 2 experts)
      const occurrence1 = scales[occurrenceTerm as keyof typeof scales];
      const occurrence2 = { membership: occurrence1.membership * 0.95, non_membership: occurrence1.non_membership * 1.05 };

      const severity1 = scales[severityTerm as keyof typeof scales];
      const severity2 = { membership: severity1.membership * 0.95, non_membership: severity1.non_membership * 1.05 };

      const detection1 = scales[detectionTerm as keyof typeof scales];
      const detection2 = { membership: detection1.membership * 0.90, non_membership: detection1.non_membership * 1.10 };

      // Aggregate expert evaluations
      const aggOccurrence = aggregatePythagoreanFuzzy([occurrence1, occurrence2]);
      const aggSeverity = aggregatePythagoreanFuzzy([severity1, severity2]);
      const aggDetection = aggregatePythagoreanFuzzy([detection1, detection2]);

      // Calculate VIKOR Q-index
      const { Q, S, R } = calculateVikorQ(occurrenceTerm, severityTerm, detectionTerm, 0.5);

      results.push({
        name: supplier["Tedarikçi Adı"] || supplier.name || "Unknown",
        category: supplier["Kategori"] || supplier.category || "-",
        occurrence: occurrenceTerm,
        severity: severityTerm,
        detection: detectionTerm,
        q_index: Number(Q.toFixed(4)),
        s_value: Number(S.toFixed(4)),
        r_value: Number(R.toFixed(4)),
        risk_level: riskLevel(Q),
        notes: notes.substring(0, 80),
      });
    }

    // Sort by Q-index (descending = highest risk first)
    results.sort((a, b) => b.q_index - a.q_index);

    // Generate markdown table
    let markdown = "## Tedarikçi VIKOR Risk Analizi\n\n";
    markdown += "| Tedarikçi | Q-Index | Risk Seviyesi | O | S | D |\n";
    markdown += "|-----------|---------|---------------|---|---|---|\n";
    results.forEach((r) => {
      markdown += `| ${r.name} | ${r.q_index} | ${r.risk_level} | ${r.occurrence} | ${r.severity} | ${r.detection} |\n`;
    });

    return Response.json({
      success: true,
      results,
      markdown,
      from: "vikor",
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("VIKOR error:", error);
    return Response.json(
      { error: error?.message || "VIKOR analysis failed" },
      { status: 500 }
    );
  }
}
