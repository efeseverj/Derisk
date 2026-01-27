"use client";
import { useState } from "react";
import { motion } from "framer-motion";

type Props = {
  onDataChange: (data: { wO: number; wS: number; wD: number }) => void;
};

export default function TOPSISWeightsInput({ onDataChange }: Props) {
  const [wO, setWO] = useState(0.33);
  const [wS, setWS] = useState(0.33);
  const [wD, setWD] = useState(0.34);

  const handleChange = (setter: (v: number) => void, val: number) => {
    setter(val);
    
    // Normalize to sum = 1
    let newWO = wO;
    let newWS = wS;
    let newWD = wD;
    
    if (setter === setWO) newWO = val;
    if (setter === setWS) newWS = val;
    if (setter === setWD) newWD = val;
    
    const sum = newWO + newWS + newWD;
    if (sum > 0) {
      newWO = newWO / sum;
      newWS = newWS / sum;
      newWD = newWD / sum;
      setWO(newWO);
      setWS(newWS);
      setWD(newWD);
      onDataChange({ wO: newWO, wS: newWS, wD: newWD });
    }
  };

  const sum = wO + wS + wD;
  const isValid = Math.abs(sum - 1) < 0.01;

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
        <span style={{ fontSize: 18 }}>⚖️</span>
        <h3 style={{ margin: 0, color: "#fff", fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em" }}>
          TOPSIS Kriter Agirliklari
        </h3>
      </div>
      
      <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 20, lineHeight: 1.6, fontWeight: 500 }}>
        TOPSIS, ideal cozume yakinlik yaklasimi ile O-S-D degerlerinizi agirliklandirarak bir skor hesaplar.
        <br />
        <span style={{ color: "#6366f1", fontWeight: 600 }}>Agirliklar toplami otomatik olarak 1 e normalize edilir.</span>
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {/* wO */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Occurrence Agirligi (wO)
            </label>
            <span style={{ fontSize: 13, fontFamily: "var(--font-mono), monospace", color: "#6366f1", fontWeight: 700 }}>
              {wO.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={wO}
            onChange={(e) => handleChange(setWO, parseFloat(e.target.value))}
            style={{ 
              width: "100%", 
              accentColor: "#6366f1",
              cursor: "pointer",
              height: 4,
              borderRadius: 2,
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)"
            }}
          />
        </div>

        {/* wS */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Severity Agirligi (wS)
            </label>
            <span style={{ fontSize: 13, fontFamily: "var(--font-mono), monospace", color: "#6366f1", fontWeight: 700 }}>
              {wS.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={wS}
            onChange={(e) => handleChange(setWS, parseFloat(e.target.value))}
            style={{ 
              width: "100%", 
              accentColor: "#6366f1",
              cursor: "pointer",
              height: 4,
              borderRadius: 2,
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)"
            }}
          />
        </div>

        {/* wD */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Detection Agirligi (wD)
            </label>
            <span style={{ fontSize: 13, fontFamily: "var(--font-mono), monospace", color: "#6366f1", fontWeight: 700 }}>
              {wD.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={wD}
            onChange={(e) => handleChange(setWD, parseFloat(e.target.value))}
            style={{ 
              width: "100%", 
              accentColor: "#6366f1",
              cursor: "pointer",
              height: 4,
              borderRadius: 2,
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)"
            }}
          />
        </div>
      </div>

      <div
        style={{
          marginTop: 20,
          padding: 10,
          background: isValid ? "rgba(34, 197, 94, 0.1)" : "rgba(239, 68, 68, 0.1)",
          borderRadius: 12,
          border: isValid ? "1px solid rgba(34, 197, 94, 0.2)" : "1px solid rgba(239, 68, 68, 0.2)",
          color: isValid ? "#4ade80" : "#f87171",
          fontSize: 12,
          fontWeight: 700,
          textAlign: "center",
          fontFamily: "var(--font-mono), monospace",
        }}
      >
        TOPLAM: {sum.toFixed(2)} {isValid ? "✓" : "⚠️"}
      </div>
    </motion.div>
  );
}
