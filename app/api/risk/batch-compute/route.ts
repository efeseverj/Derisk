import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toLinguistic7 } from "@/app/utils/toLinguistic7";

export async function POST(request: Request) {
  try {
    const { ids } = await request.json();

    if (!ids || !Array.isArray(ids) || ids.length < 2) {
      return NextResponse.json({ error: "En az 2 kayıt seçilmelidir" }, { status: 400 });
    }

    // Fetch hazards from DB
    const hazards = await prisma.riskAnalysis.findMany({
      where: { id: { in: ids } },
    });

    if (hazards.length < 2) {
      return NextResponse.json({ error: "Seçili kayıtlar bulunamadı" }, { status: 404 });
    }

    // Prepare expert evaluations (Default: system expert using stored OSD)
    // Use h.id as hazard_id for safety (no spaces/special chars)
    const evaluations = hazards.map((h) => ({
      hazard_id: h.id,
      occurrence: h.occ_term || toLinguistic7(Math.round(h.occurrence)),
      severity: h.sev_term || toLinguistic7(Math.round(h.severity)),
      detection: h.det_term || toLinguistic7(Math.round(h.detection)),
    }));

    // Call external API
    const apiUrl = process.env.API_URL || "https://risk-assesment.fly.dev/assess";
    
    // Exact weights from main.py test case
    const payload = {
      n_hazard: hazards.length,
      linguistic_scale: "7_point",
      v: 0.5,
      pec_weight: [0.3641, 0.3369, 0.2989],
      expert_weight: [1.0], 
      expert_evaluations: [evaluations],
    };

    console.log("PF-VIKOR API Request:", JSON.stringify(payload, null, 2));

    // Add timeout to fetch
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    let res;
    try {
      res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
    } catch (fetchErr: any) {
      console.error("Fetch failed:", fetchErr);
      return NextResponse.json({ 
        error: `İletişim Hatası: Analiz servisine ulaşılamıyor. (${fetchErr.message})` 
      }, { status: 500 });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!res.ok) {
      const errorText = await res.text();
      console.error("PF-VIKOR External API Error:", errorText);
      
      // Attempt to parse structured error from API if available
      let errorMessage = "Analiz sunucusu bir hata döndürdü.";
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.detail || errorJson.error || errorMessage;
      } catch (e) {
        errorMessage = errorText.substring(0, 100) || errorMessage;
      }

      return NextResponse.json({ 
        error: `Analiz Servisi Hatası (${res.status}): ${errorMessage}` 
      }, { status: 500 });
    }

    let result;
    try {
      result = await res.json();
    } catch (e) {
      console.error("Failed to parse API response as JSON:", e);
      return NextResponse.json({ error: "Analiz servisi geçersiz bir format döndürdü." }, { status: 500 });
    }
    
    // The API returns ranking data in the 'results' array
    const vikorResults = result.results || result.rankings || result.final_ranking;

    if (!vikorResults || !Array.isArray(vikorResults)) {
      console.error("Unexpected API Response format:", result);
      return NextResponse.json({ error: "API'den geçerli sonuç verisi (results) alınamadı." }, { status: 500 });
    }

    const updates = hazards.map(async (h) => {
      // Find this hazard in the VIKOR ranking (Match by id)
      const rankData = vikorResults.find((r: any) => {
        const hId = (r.hazard_id || r.hazard || "").toString().trim();
        return hId === h.id;
      });

      if (rankData) {
        return prisma.riskAnalysis.update({
          where: { id: h.id },
          data: {
            method: "PF_VIKOR",
            resultsJson: JSON.stringify({
              q_score: rankData.q_value ?? rankData.q_score ?? rankData.q ?? 0,
              rank: rankData.rank || 0,
              s_value: rankData.s_value,
              r_value: rankData.r_value,
              full_results: vikorResults,
              method_info: result.method_info
            }),
            computed: true
          }
        });
      }
    });

    await Promise.all(updates);

    return NextResponse.json({ 
      message: "Toplu analiz tamamlandı!",
      results: result
    });

  } catch (error: any) {
    console.error("Batch Compute Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
