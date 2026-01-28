import { GoogleGenerativeAI } from "@google/generative-ai";

export const runtime = "nodejs";

type ExpertProfile = "conservative" | "balanced" | "aggressive";

type RiskItem = {
  hazard_id: string;
  hazard_name?: string;
  occurrence?: number;
  severity?: number;
  detection?: number;
  delay_percent?: number;
  quality_percent?: number;
  notes?: string;
};

type ExpertEval = {
  hazard_id: string;
  occurrence: "VL" | "L" | "ML" | "M" | "MH" | "H" | "VH";
  severity: "VL" | "L" | "ML" | "M" | "MH" | "H" | "VH";
  detection: "VL" | "L" | "ML" | "M" | "MH" | "H" | "VH";
};

const PROFILE_DESCRIPTIONS: Record<ExpertProfile, string> = {
  conservative:
    "Çok dikkatli ve riskleri abartma eğilimi olan bir uzman. Belirsizlik karşısında daha yüksek değerlendirmeler yapar.",
  balanced:
    "Dengeli ve objektif değerlendirmeler yapan deneyimli bir risk analisti. Veriye dayalı kararlar alır.",
  aggressive:
    "İşletme odaklı, pratik çözümler bulan ve riski minimalde tutmaya çalışan bir uzman. Kontrol sistemlerine güven duyar.",
};

async function getExpertEvaluations(
  risks: RiskItem[],
  profile: ExpertProfile
): Promise<ExpertEval[]> {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_API_KEY environment variable is not set");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ 
    model: "gemini-2.0-flash",
    apiVersion: "v1"
  });

  const riskSummary = risks
    .map(
      (r) =>
        `- Hazard: ${r.hazard_name || r.hazard_id}
      Mevcut O: ${r.occurrence || "?"}, S: ${r.severity || "?"}, D: ${r.detection || "?"}
      Gecikme: %${r.delay_percent || 0}, Kalite: %${r.quality_percent || 50}
      Notlar: ${r.notes || "Yok"}`
    )
    .join("\n");

  const prompt = `Sen bir ${profile} risk değerlendirme uzmanısın.

UZMAN PROFİLİ: ${PROFILE_DESCRIPTIONS[profile]}

Aşağıdaki riskleri değerlendir. Her risk için Olaşılık (O), Şiddet (S) ve Saptanabilirlik (D) için 
7-nokta ölçekte değerlendirme ver:
- VL (Very Low)
- L (Low)
- ML (Medium Low)
- M (Medium)
- MH (Medium High)
- H (High)
- VH (Very High)

RİSKLER:
${riskSummary}

JSON formatında cevap ver. Örnek:
{
  "evaluations": [
    {
      "hazard_id": "risk_1",
      "occurrence": "H",
      "severity": "VH",
      "detection": "ML"
    }
  ],
  "reasoning": "Açıklamaları burada ver..."
}

Her riski analitik ve bilimsel olarak değerlendir. Kendi profilindeki karakteristiğini yansıt.`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();

  // JSON çıkar
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("AI cevabından JSON çıkarılamadı");
  }

  const parsedResult = JSON.parse(jsonMatch[0]);
  return parsedResult.evaluations || [];
}

export async function POST(request: Request) {
  try {
    const { risks, profiles } = await request.json();

    if (!risks || risks.length === 0) {
      return Response.json(
        { error: "Risk verisi gerekli" },
        { status: 400 }
      );
    }

    // profiles: ["conservative"] veya ["balanced"] vb - tek profil bekliyoruz
    const selectedProfiles: ExpertProfile[] = profiles || ["balanced"];

    if (selectedProfiles.length !== 1) {
      return Response.json(
        { error: "Lütfen bir profil seçin" },
        { status: 400 }
      );
    }

    const profile = selectedProfiles[0];

    try {
      const evaluations = await getExpertEvaluations(risks, profile);
      
      return Response.json({
        success: true,
        experts: [evaluations], // Array of arrays
        profiles: [profile],
      });
    } catch (err: any) {
      // Kota hatası veya API hatası - sessizce döndür
      console.error(`Profil ${profile} değerlendirmesi başarısız:`, err.message);
      
      // Placeholder değerlerle dön - M (Medium) defaults
      const placeholders = risks.map(r => ({
        hazard_id: r.hazard_id,
        occurrence: "M" as const,
        severity: "M" as const,
        detection: "M" as const,
      }));

      return Response.json({
        success: false,
        experts: [placeholders],
        profiles: [profile],
        error: "Değerlendirme başarısız, varsayılan değerler kullanılıyor",
      });
    }
  } catch (err: any) {
    console.error("Expert AI route error:", err);
    return Response.json(
      { error: err.message || "Expert AI işlemi başarısız" },
      { status: 500 }
    );
  }
}
