import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const { riskAnalysisId, experts } = await req.json();

    if (!riskAnalysisId || !Array.isArray(experts)) {
      return Response.json(
        { error: "riskAnalysisId ve experts gerekli" },
        { status: 400 }
      );
    }

    // Tüm uzman değerlendirmelerini sil (temizle)
    await prisma.expertEvaluation.deleteMany({
      where: { riskAnalysisId }
    });

    // Yeni uzman değerlendirmelerini ekle
    for (let expertIdx = 0; expertIdx < experts.length; expertIdx++) {
      const expertEvals = experts[expertIdx];
      
      for (const evaluation of expertEvals) {
        await prisma.expertEvaluation.create({
          data: {
            riskAnalysisId,
            expertIndex: expertIdx,
            hazardId: evaluation.hazard_id,
            occurrence: evaluation.occurrence,
            severity: evaluation.severity,
            detection: evaluation.detection
          }
        });
      }
    }

    return Response.json(
      { 
        success: true, 
        message: "Uzman degerlendirmeleri kaydedildi",
        count: experts.reduce((sum: number, e: any[]) => sum + e.length, 0)
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Expert evaluations error:", err);
    return Response.json(
      { error: "Uzman degerlendirmeleri kaydedilirken hata oluştu" },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const riskAnalysisId = searchParams.get("riskAnalysisId");

    if (!riskAnalysisId) {
      return Response.json(
        { error: "riskAnalysisId gerekli" },
        { status: 400 }
      );
    }

    const evaluations = await prisma.expertEvaluation.findMany({
      where: { riskAnalysisId },
      orderBy: [{ expertIndex: "asc" }, { createdAt: "asc" }]
    });

    // Uzmanlar tarafından grupla
    const grouped: Record<number, any[]> = {};
    for (const evaluation of evaluations) {
      if (!grouped[evaluation.expertIndex]) {
        grouped[evaluation.expertIndex] = [];
      }
      grouped[evaluation.expertIndex].push(evaluation);
    }

    return Response.json({ success: true, experts: grouped }, { status: 200 });
  } catch (err) {
    console.error("Get expert evaluations error:", err);
    return Response.json(
      { error: "Uzman degerlendirmeleri alınırken hata oluştu" },
      { status: 500 }
    );
  }
}
