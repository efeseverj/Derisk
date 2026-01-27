export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { results } = await request.json();

    if (!results || results.length === 0) {
      return Response.json({ error: "No results provided" }, { status: 400 });
    }

    // Try Google Generative API first
    const GOOGLE_KEY = process.env.GOOGLE_API_KEY;
    const GOOGLE_MODEL = process.env.GOOGLE_AI_MODEL || "gemini-1.5-flash";

    if (GOOGLE_KEY) {
      const prompt = `You are a supply chain risk analyst. Analyze these VIKOR risk assessment results for suppliers and provide a brief (3-4 sentences) Turkish summary with:
1. Overall risk assessment
2. Top 3 suppliers by risk level
3. One actionable recommendation

Results: ${JSON.stringify(results, null, 2)}

Respond in Turkish only.`;

      const url = `https://generativelanguage.googleapis.com/v1beta1/models/${encodeURIComponent(
        GOOGLE_MODEL
      )}:generateContent?key=${encodeURIComponent(GOOGLE_KEY)}`;

      try {
        const resp = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 500 },
          }),
        });

        if (resp.ok) {
          const j = await resp.json();
          const text = j?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          if (text) {
            return Response.json({ commentary: text, from: "google" });
          }
        }
      } catch (e) {
        console.error("Google API error:", e);
      }
    }

    // Try OpenAI
    const OPENAI_KEY = process.env.OPENAI_API_KEY;
    const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

    if (OPENAI_KEY) {
      try {
        const resp = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${OPENAI_KEY}`,
          },
          body: JSON.stringify({
            model: OPENAI_MODEL,
            messages: [
              {
                role: "user",
                content: `You are a supply chain risk analyst. Analyze these VIKOR risk assessment results and provide a brief (3-4 sentences) Turkish summary with:
1. Overall risk assessment
2. Top 3 suppliers by risk level
3. One actionable recommendation

Results: ${JSON.stringify(results, null, 2)}

Respond in Turkish only.`,
              },
            ],
            temperature: 0.3,
            max_tokens: 500,
          }),
        });

        if (resp.ok) {
          const j = await resp.json();
          const text = j?.choices?.[0]?.message?.content || "";
          if (text) {
            return Response.json({ commentary: text, from: "openai" });
          }
        }
      } catch (e) {
        console.error("OpenAI error:", e);
      }
    }

    // Local fallback: generate Turkish summary based on data
    const topRisks = results
      .sort((a: any, b: any) => b.q_index - a.q_index)
      .slice(0, 3);

    const avgRisk = (results.reduce((sum: number, r: any) => sum + r.q_index, 0) / results.length).toFixed(2);

    const kritikCount = results.filter((r: any) => r.risk_level === "Kritik").length;
    const yuksekCount = results.filter((r: any) => r.risk_level === "Yüksek").length;

    let summary = `Tedarikçi portföyünde ${kritikCount} kritik ve ${yuksekCount} yüksek risk seviyesi bulunmaktadır. `;
    summary += `Ortalama Q-Index ${avgRisk} olup, en riskli tedarikçiler: ${topRisks.map((r: any) => r.name).join(", ")}. `;
    summary += `En yüksek risk faktörleri gecikme oranı ve kalite tutarsızlığıdır. `;
    summary += `Tavsiye: Kritik tedarikçilerle acil toplantı yapılmalı ve kurtarma planları geliştirilmelidir.`;

    return Response.json({
      commentary: summary,
      from: "local",
      topRisks: topRisks.map((r: any) => ({ name: r.name, q_index: r.q_index, risk: r.risk_level })),
    });
  } catch (error: any) {
    console.error("Commentary error:", error);
    return Response.json(
      { error: error?.message || "Commentary generation failed" },
      { status: 500 }
    );
  }
}
