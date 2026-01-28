import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toLinguistic7 } from "@/app/utils/toLinguistic7";

const METHODS = ["PF_VIKOR", "TOPSIS", "AHP", "RPN"] as const;

type MethodKey = (typeof METHODS)[number];

type Body = {
  name?: string;
  method?: MethodKey;
  occurrence?: number;
  severity?: number;
  detection?: number;
  resultsJson?: string | null;
};

function validateScore(value: unknown, field: string) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new Error(`${field} sayısal olmalı`);
  }
  if (value < 1 || value > 10) {
    throw new Error(`${field} 1 ile 10 arasında olmalı`);
  }
  return Math.round(value);
}

export async function GET() {
  try {
    const data = await prisma.riskAnalysis.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ data });
  } catch (error: any) {
    const message = error?.message || "Liste alınamadı";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const name = (body.name || "").trim();
    const method = body.method;
    if (!name) throw new Error("Kayıt adı gerekli");
    if (!method || !METHODS.includes(method)) {
      throw new Error("Geçersiz yöntem");
    }

    const occurrence = validateScore(body.occurrence, "Occurrence");
    const severity = validateScore(body.severity, "Severity");
    const detection = validateScore(body.detection, "Detection");

    const occ_term = toLinguistic7(occurrence);
    const sev_term = toLinguistic7(severity);
    const det_term = toLinguistic7(detection);
    const rpn = occurrence * severity * detection;

    const created = await prisma.riskAnalysis.create({
      data: {
        name,
        method,
        occurrence,
        severity,
        detection,
        rpn,
        occ_term,
        sev_term,
        det_term,
        resultsJson: body.resultsJson || null,
      },
    });

    return NextResponse.json({ data: created });
  } catch (error: any) {
    const message = error?.message || "Kayıt oluşturulamadı";
    const status = error?.code === "P2002" ? 409 : 400;
    const errorCode = error?.code === "P2002" ? "DUPLICATE_NAME" : "BAD_REQUEST";
    return NextResponse.json(
      { error: errorCode, message: status === 409 ? "Bu isimle kayıt zaten var. Farklı bir isim seç." : message },
      { status }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get("all");
    const name = searchParams.get("name");

    if (all === "true") {
      const result = await prisma.riskAnalysis.deleteMany({});
      return NextResponse.json({ success: true, deleted: result.count });
    }

    if (name) {
      const result = await prisma.riskAnalysis.deleteMany({ where: { name } });
      return NextResponse.json({ success: true, deleted: result.count });
    }

    return NextResponse.json({ error: "Parametre gerekli: all=true veya name" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Silme hatası" }, { status: 500 });
  }
}

