import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const { riskAnalysisId, comparisons } = await req.json();

    if (!riskAnalysisId || !Array.isArray(comparisons)) {
      return Response.json(
        { error: "riskAnalysisId ve comparisons gerekli" },
        { status: 400 }
      );
    }

    // Tüm karşılaştırmaları sil (temizle)
    await prisma.aHPComparison.deleteMany({
      where: { riskAnalysisId }
    });

    // Yeni karşılaştırmaları ekle
    for (const comp of comparisons) {
      await prisma.aHPComparison.create({
        data: {
          riskAnalysisId,
          criterionI: comp.criterionI,
          criterionJ: comp.criterionJ,
          score: comp.score
        }
      });
    }

    return Response.json(
      { 
        success: true, 
        message: "AHP karşılaştırmaları kaydedildi",
        count: comparisons.length
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("AHP comparisons error:", err);
    return Response.json(
      { error: "AHP karşılaştırmaları kaydedilirken hata oluştu" },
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

    const comparisons = await prisma.aHPComparison.findMany({
      where: { riskAnalysisId },
      orderBy: { createdAt: "asc" }
    });

    return Response.json({ success: true, comparisons }, { status: 200 });
  } catch (err) {
    console.error("Get AHP comparisons error:", err);
    return Response.json(
      { error: "AHP karşılaştırmaları alınırken hata oluştu" },
      { status: 500 }
    );
  }
}
