import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "ID gerekli" }, { status: 400 });

  try {
    const data = await prisma.riskAnalysis.findUnique({ where: { id } });
    if (!data) return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });
    return NextResponse.json({ data });
  } catch (error: any) {
    const message = error?.message || "Kayıt getirilemedi";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "ID gerekli" }, { status: 400 });

  try {
    const body = await _request.json();
    const updated = await prisma.riskAnalysis.update({
      where: { id },
      data: body,
    });
    return NextResponse.json({ data: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Güncellenemedi" }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "ID gerekli" }, { status: 400 });

  try {
    await prisma.riskAnalysis.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Silinemedi" }, { status: 400 });
  }
}
