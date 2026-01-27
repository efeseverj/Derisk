"use client";
import { useState } from "react";
import { motion } from "framer-motion";

type Props = {
  onDataChange: (data: { s_vs_o: number; s_vs_d: number; o_vs_d: number }) => void;
};

export default function AHPWeightsInput({ onDataChange }: Props) {
  const [sVsO, setSVsO] = useState(1);
  const [sVsD, setSVsD] = useState(1);
  const [oVsD, setOVsD] = useState(1);

  const handleChange = (setter: (v: number) => void, val: number) => {
    setter(val);
    if (setter === setSVsO) onDataChange({ s_vs_o: val, s_vs_d: sVsD, o_vs_d: oVsD });
    if (setter === setSVsD) onDataChange({ s_vs_o: sVsO, s_vs_d: val, o_vs_d: oVsD });
    if (setter === setOVsD) onDataChange({ s_vs_o: sVsO, s_vs_d: sVsD, o_vs_d: val });
  };

  const scaleLabels = [
    "1: Esit onemli",
    "3: Az onemli",
    "5: Onemli",
    "7: Cok onemli",
    "9: Asiri onemli",
  ];

  const getLabel = (val: number) => {
    const rounded = Math.round(val);
    if (rounded === 1) return scaleLabels[0];
    if (rounded <= 3) return scaleLabels[1];
    if (rounded <= 5) return scaleLabels[2];
    if (rounded <= 7) return scaleLabels[3];
    return scaleLabels[4];
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        marginTop: 20,
        padding: "20px 24px",
        background: "rgba(255, 255, 255, 0.03)",
        borderRadius: 16,
        border: "1px solid rgba(255, 255, 255, 0.08)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <span style={{ fontSize: 18 }}>🔶</span>
        <h3 style={{ margin: 0, color: "#fff", fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em" }}>
          AHP Ikili Karsilastirma
        </h3>
      </div>
      
      <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 20, lineHeight: 1.6, fontWeight: 500 }}>
        AHP, kriterlerin goreli onemini ikili karsilastirmalarla belirler.
        <br />
        <span style={{ color: "#f97316", fontWeight: 600 }}>1-9 arasi deger girin: 1=Esit onemli, 9=Asiri onemli</span>
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {/* S vs O */}
        <div>
          <label style={{ fontSize: 11, fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 12 }}>
            Severity vs. Occurrence
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <input
              type="range"
              min="1"
              max="9"
              step="0.01"
              value={sVsO}
              onChange={(e) => handleChange(setSVsO, parseFloat(e.target.value))}
              style={{ flex: 1, accentColor: "#f97316", cursor: "pointer", transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)" }}
            />
            <span
              style={{
                minWidth: 44,
                textAlign: "center",
                fontWeight: 700,
                color: "#f97316",
                fontSize: 15,
                fontFamily: "var(--font-mono), monospace",
                background: "rgba(249, 115, 22, 0.1)",
                padding: "4px 8px",
                borderRadius: 8,
                border: "1px solid rgba(249, 115, 22, 0.2)",
              }}
            >
              {Math.round(sVsO)}
            </span>
          </div>
          <div style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", marginTop: 8, fontStyle: "italic" }}>
             {getLabel(sVsO)}
          </div>
        </div>

        {/* S vs D */}
        <div>
          <label style={{ fontSize: 11, fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 12 }}>
            Severity vs. Detection
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <input
              type="range"
              min="1"
              max="9"
              step="0.01"
              value={sVsD}
              onChange={(e) => handleChange(setSVsD, parseFloat(e.target.value))}
              style={{ flex: 1, accentColor: "#f97316", cursor: "pointer", transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)" }}
            />
            <span
              style={{
                minWidth: 44,
                textAlign: "center",
                fontWeight: 700,
                color: "#f97316",
                fontSize: 15,
                fontFamily: "var(--font-mono), monospace",
                background: "rgba(249, 115, 22, 0.1)",
                padding: "4px 8px",
                borderRadius: 8,
                border: "1px solid rgba(249, 115, 22, 0.2)",
              }}
            >
              {Math.round(sVsD)}
            </span>
          </div>
          <div style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", marginTop: 8, fontStyle: "italic" }}>
             {getLabel(sVsD)}
          </div>
        </div>

        {/* O vs D */}
        <div>
          <label style={{ fontSize: 11, fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 12 }}>
            Occurrence vs. Detection
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <input
              type="range"
              min="1"
              max="9"
              step="0.01"
              value={oVsD}
              onChange={(e) => handleChange(setOVsD, parseFloat(e.target.value))}
              style={{ flex: 1, accentColor: "#f97316", cursor: "pointer", transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)" }}
            />
            <span
              style={{
                minWidth: 44,
                textAlign: "center",
                fontWeight: 700,
                color: "#f97316",
                fontSize: 15,
                fontFamily: "var(--font-mono), monospace",
                background: "rgba(249, 115, 22, 0.1)",
                padding: "4px 8px",
                borderRadius: 8,
                border: "1px solid rgba(249, 115, 22, 0.2)",
              }}
            >
              {Math.round(oVsD)}
            </span>
          </div>
          <div style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", marginTop: 8, fontStyle: "italic" }}>
             {getLabel(oVsD)}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
