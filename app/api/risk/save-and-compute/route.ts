import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toLinguistic7 } from "@/app/utils/toLinguistic7";
import { calculateSimpleTOPSIS, type TOPSISSimpleInput } from "@/lib/methods/topsis-simple";
import { calculateSimpleAHP, type AHPSimpleInput } from "@/lib/methods/ahp-simple";
import { calculateSimplePFVIKOR, type PFVikorSimpleInput } from "@/lib/methods/pfvikor-simple";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, method, occurrence, severity, detection, methodConfig } = body;

    // Validation
    if (!name?.trim()) {
      return NextResponse.json({ error: "Kayıt adı gerekli" }, { status: 400 });
    }
    if (!method) {
      return NextResponse.json({ error: "Yöntem seçimi gerekli" }, { status: 400 });
    }
    if (occurrence === undefined || severity === undefined || detection === undefined) {
      return NextResponse.json({ error: "O/S/D değerleri gerekli" }, { status: 400 });
    }

    // Check unique name
    const existing = await prisma.riskAnalysis.findFirst({
      where: { name: name.trim() },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Bu isimde bir kayıt zaten mevcut. Lütfen farklı bir isim kullanın." },
        { status: 409 }
      );
    }

    // Calculate linguistic terms and RPN
    const occurrenceRounded = Math.round(occurrence);
    const severityRounded = Math.round(severity);
    const detectionRounded = Math.round(detection);

    const occ_term = toLinguistic7(occurrenceRounded);
    const sev_term = toLinguistic7(severityRounded);
    const det_term = toLinguistic7(detectionRounded);
    const rpn = occurrenceRounded * severityRounded * detectionRounded;

    // Helpers
    const LINGUISTIC_ALLOWED = new Set(["VL", "L", "ML", "M", "MH", "H", "VH"]);
    const LING_ORDER = ["VL", "L", "ML", "M", "MH", "H", "VH"] as const;
    const nudge = (label: string, dir: 1 | -1 = 1) => {
      const idx = LING_ORDER.indexOf(label as any);
      if (idx === -1) return label;
      const next = Math.max(0, Math.min(LING_ORDER.length - 1, idx + dir));
      return LING_ORDER[next];
    };
    const normalizeWeights = (arr: number[]): number[] => {
      if (!Array.isArray(arr) || arr.length === 0) return [];
      const sum = arr.reduce((a, b) => a + (isNaN(b) ? 0 : b), 0);
      if (sum <= 0) return Array.from({ length: arr.length }, () => Number((1 / arr.length).toFixed(4)));
      return arr.map((w) => Number((w / sum).toFixed(6)));
    };

    // Compute based on method
    let resultsJson: any = null;
    let computed = false;

    try {
      if (method === "RPN") {
        // Simple RPN storage
        resultsJson = {
          method: "RPN",
          rpn,
          occurrence,
          severity,
          detection,
          computed_at: new Date().toISOString(),
        };
        computed = true;
      } else if (method === "TOPSIS") {
        // TOPSIS with weights
        if (!methodConfig?.wO || !methodConfig?.wS || !methodConfig?.wD) {
          return NextResponse.json(
            { error: "TOPSIS için kriter ağırlıkları (wO, wS, wD) gerekli" },
            { status: 400 }
          );
        }

        const topsisInput: TOPSISSimpleInput = {
          o: occurrenceRounded,
          s: severityRounded,
          d: detectionRounded,
          wO: methodConfig.wO,
          wS: methodConfig.wS,
          wD: methodConfig.wD,
        };

        resultsJson = calculateSimpleTOPSIS(topsisInput);
        computed = true;
      } else if (method === "AHP") {
        // AHP with pairwise comparisons
        if (
          !methodConfig?.s_vs_o ||
          !methodConfig?.s_vs_d ||
          !methodConfig?.o_vs_d
        ) {
          return NextResponse.json(
            { error: "AHP için pairwise comparison (s_vs_o, s_vs_d, o_vs_d) gerekli" },
            { status: 400 }
          );
        }

        const ahpInput: AHPSimpleInput = {
          o: occurrenceRounded,
          s: severityRounded,
          d: detectionRounded,
          s_vs_o: methodConfig.s_vs_o,
          s_vs_d: methodConfig.s_vs_d,
          o_vs_d: methodConfig.o_vs_d,
        };

        resultsJson = calculateSimpleAHP(ahpInput);
        computed = true;
      } else if (method === "PF_VIKOR") {
        // Prepare calculation data (Either from advanced config or from OSD sliders)
        let expert_evaluations = methodConfig?.expert_evaluations;

        // If simple mode (no experts), create a single expert evaluation from OSD
        if (!expert_evaluations || expert_evaluations.length === 0) {
          // To make VIKOR work, we need at least 2 hazards. 
          // We'll fetch previous records to compare against.
          const previousRecords = await prisma.riskAnalysis.findMany({
            take: 10,
            orderBy: { createdAt: "desc" },
          });

          const currentEval = {
            hazard_id: name.trim(),
            occurrence: occ_term,
            severity: sev_term,
            detection: det_term,
          };

          const otherEvals = previousRecords.map(r => ({
            hazard_id: r.id, // Use ID for safer matching
            occurrence: r.occ_term as any,
            severity: r.sev_term as any,
            detection: r.det_term as any,
          })).filter(r => r.hazard_id !== name.trim());

          // Create one expert that evaluated all of them
          expert_evaluations = [[...otherEvals, {
            hazard_id: "CURRENT_NEW_RECORD",
            occurrence: occ_term,
            severity: sev_term,
            detection: det_term,
          }]];
        }

        // Advanced mode: External API call
        const apiUrl = process.env.API_URL || "https://risk-assesment.fly.dev/assess";
        
        // Build payload with proper expert_weight array matching number of experts
        const numExperts = expert_evaluations.length;
        const numHazards = expert_evaluations[0]?.length || 0;
        
        // Use provided weights or default to equal weights
        const expertWeights = methodConfig?.expert_weight && methodConfig.expert_weight.length === numExperts
          ? methodConfig.expert_weight
          : Array(numExperts).fill(1 / numExperts);
        
        // Use provided PEC weights or defaults
        const pecWeights = methodConfig?.pec_weight || [0.3641, 0.3369, 0.2989];
        
        const payload = {
          n_hazard: numHazards,
          linguistic_scale: "7_point",
          v: methodConfig?.v ?? 0.5,
          pec_weight: pecWeights,
          expert_weight: expertWeights, 
          expert_evaluations: expert_evaluations
        };

        // External API call with timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);

        try {
          const apiRes = await fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: controller.signal
          });

          clearTimeout(timeoutId);

          if (apiRes.ok) {
            const apiData = await apiRes.json();
            const vikorResults = apiData.results || apiData.rankings || apiData.final_ranking || [];
            const myResult = vikorResults.find((r: any) => {
              const hId = (r.hazard_id || r.hazard || "").toString().trim();
              return hId === "CURRENT_NEW_RECORD" || hId === name.trim();
            });
            
            resultsJson = {
              method: "PF_VIKOR_SERVER",
              q_score: myResult?.q_score ?? myResult?.q_value ?? 0,
              rank: myResult?.rank ?? 0,
              results: vikorResults,
              computed_at: new Date().toISOString(),
            };
            computed = true;
          } else {
            throw new Error("API server error");
          }
        } catch (e: any) {
          console.error("PF-VIKOR Server Request Failed, falling back to local:", e.message);
          // Fallback to local calculation if server is down or only 1 hazard exists
          resultsJson = calculateSimplePFVIKOR({ o: occurrenceRounded, s: severityRounded, d: detectionRounded });
          computed = true;
        }
      } else {
        return NextResponse.json(
          { error: `Desteklenmeyen yöntem: ${method}` },
          { status: 400 }
        );
      }
    } catch (computeError: any) {
      return NextResponse.json(
        { error: `Hesaplama hatası: ${computeError.message}` },
        { status: 500 }
      );
    }

    // Save to database
    const created = await prisma.riskAnalysis.create({
      data: {
        name: name.trim(),
        method,
        occurrence: occurrenceRounded,
        severity: severityRounded,
        detection: detectionRounded,
        rpn,
        occ_term,
        sev_term,
        det_term,
        methodConfigJson: methodConfig ? JSON.stringify(methodConfig) : null,
        resultsJson: resultsJson ? JSON.stringify(resultsJson) : null,
        computed,
      },
    });

    return NextResponse.json({
      success: true,
      data: created,
      analysisId: created.id,
      message: `${method} hesaplaması başarıyla tamamlandı!`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Sunucu hatası" },
      { status: 500 }
    );
  }
}
