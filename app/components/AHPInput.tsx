"use client";

import { useState } from "react";

type Props = {
  onDataChange: (data: { pairwise_matrix_text: string; criteria: string[] }) => void;
};

export function AHPInput({ onDataChange }: Props) {
  const [criteriaText, setCriteriaText] = useState("Cost, Quality, Delivery");
  const [matrixText, setMatrixText] = useState("1, 3, 5\n0.33, 1, 2\n0.2, 0.5, 1");

  const handleUpdate = () => {
    try {
      const criteria = criteriaText.split(",").map(c => c.trim()).filter(Boolean);
      onDataChange({ pairwise_matrix_text: matrixText, criteria });
    } catch (e) {
      console.error("AHP parse error:", e);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, padding: 24, borderRadius: 16, background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(255, 255, 255, 0.08)", marginTop: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
        <span style={{ fontSize: 18 }}>🔶</span>
        <h3 style={{ margin: 0, color: "#fff", fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em" }}>AHP Analiz Parametreleri</h3>
      </div>
      
      <div>
        <label style={{ fontSize: 11, fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 8 }}>
          Kriter Isimleri (virgülle ayrilmis)
        </label>
        <input
          value={criteriaText}
          onChange={(e) => setCriteriaText(e.target.value)}
          placeholder="Cost, Quality, Delivery"
          style={{
            width: "100%",
            padding: "10px 0",
            fontSize: 14,
            border: "none",
            borderBottom: "1px solid rgba(255,255,255,0.1)",
            background: "transparent",
            color: "#f8fafc",
            outline: "none",
            transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          }}
          onFocus={(e) => (e.target.style.borderBottomColor = "#f97316")}
          onBlur={(e) => {
            e.target.style.borderBottomColor = "rgba(255,255,255,0.1)";
            handleUpdate();
          }}
        />
      </div>

      <div>
        <label style={{ fontSize: 11, fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 8 }}>
          Pairwise Comparison Matrix (NxN, virgul/bosluk ayirac)
        </label>
        <textarea
          value={matrixText}
          onChange={(e) => setMatrixText(e.target.value)}
          placeholder="1, 3, 5&#10;0.33, 1, 2&#10;0.2, 0.5, 1"
          rows={5}
          style={{
            width: "100%",
            padding: "12px",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.1)",
            background: "rgba(0,0,0,0.2)",
            color: "#f8fafc",
            fontSize: 13,
            fontFamily: "var(--font-mono), monospace",
            resize: "vertical",
            outline: "none",
            transition: "all 0.3s ease",
          }}
          onFocus={(e) => (e.target.style.borderColor = "#f97316")}
          onBlur={(e) => {
            e.target.style.borderColor = "rgba(255,255,255,0.1)";
            handleUpdate();
          }}
        />
      </div>

      <div style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.6, background: "rgba(249, 115, 22, 0.05)", padding: 12, borderRadius: 8, borderLeft: "4px solid #f97316" }}>
        <strong>Ipucu:</strong> aij = kriter i nin kriter j ye gore onemi (1-9 olcegi).
        <br />
        Reciprocal: aij x aji = 1 (orn: a12=3 ise a21=0.33)
      </div>
    </div>
  );
}
