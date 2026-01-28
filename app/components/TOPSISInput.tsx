"use client";

import { useState } from "react";

type Props = {
  onDataChange: (data: { criteria_weights: number[]; decision_matrix: number[][]; alternatives: string[] }) => void;
};

export function TOPSISInput({ onDataChange }: Props) {
  const [weightsText, setWeightsText] = useState("0.4, 0.3, 0.3");
  const [matrixText, setMatrixText] = useState("FM1, 7, 5, 3\nFM2, 8, 6, 4\nFM3, 6, 7, 5");

  const handleUpdate = () => {
    try {
      // Parse weights
      const weights = weightsText.split(",").map(w => parseFloat(w.trim())).filter(n => !isNaN(n));
      
      // Parse matrix
      const lines = matrixText.trim().split("\n");
      const alternatives: string[] = [];
      const matrix: number[][] = [];
      
      for (const line of lines) {
        const parts = line.split(",").map(p => p.trim());
        if (parts.length < 2) continue;
        
        alternatives.push(parts[0]);
        const values = parts.slice(1).map(v => parseFloat(v)).filter(n => !isNaN(n));
        matrix.push(values);
      }

      onDataChange({ criteria_weights: weights, decision_matrix: matrix, alternatives });
    } catch (e) {
      console.error("TOPSIS parse error:", e);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, padding: 24, borderRadius: 16, background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(255, 255, 255, 0.08)", marginTop: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
        <span style={{ fontSize: 18 }}>⚖️</span>
        <h3 style={{ margin: 0, color: "#fff", fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em" }}>TOPSIS Analiz Parametreleri</h3>
      </div>
      
      <div>
        <label style={{ fontSize: 11, fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 8 }}>
          Kriter Ağırlıkları (virgülle ayrılmış)
        </label>
        <input
          value={weightsText}
          onChange={(e) => setWeightsText(e.target.value)}
          placeholder="0.4, 0.3, 0.3"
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
          onFocus={(e) => (e.target.style.borderBottomColor = "#3b82f6")}
          onBlur={(e) => {
            e.target.style.borderBottomColor = "rgba(255,255,255,0.1)";
            handleUpdate();
          }}
        />
      </div>

      <div>
        <label style={{ fontSize: 11, fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 8 }}>
          Karar Matrisi (Alternatif, değer1, değer2, ...)
        </label>
        <textarea
          value={matrixText}
          onChange={(e) => setMatrixText(e.target.value)}
          rows={5}
          placeholder="FM1, 7, 5, 3&#10;FM2, 8, 6, 4&#10;FM3, 6, 7, 5"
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
          onFocus={(e) => (e.target.style.borderColor = "#3b82f6")}
          onBlur={(e) => {
            e.target.style.borderColor = "rgba(255,255,255,0.1)";
            handleUpdate();
          }}
        />
      </div>

      <div style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.6, background: "rgba(59, 130, 246, 0.05)", padding: 12, borderRadius: 8, borderLeft: "4px solid #3b82f6" }}>
        💡 <strong>İpucu:</strong> Her satıra bir alternatif ismi ve ardından kriter değerlerini girin.
      </div>
    </div>
  );
}
