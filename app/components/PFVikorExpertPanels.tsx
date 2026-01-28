"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

type ExpertEval = {
  hazard_id: string;
  occurrence: "VL" | "L" | "ML" | "M" | "MH" | "H" | "VH";
  severity: "VL" | "L" | "ML" | "M" | "MH" | "H" | "VH";
  detection: "VL" | "L" | "ML" | "M" | "MH" | "H" | "VH";
};

type RiskData = {
  hazard_id: string;
  occ?: number;
  sev?: number;
  det?: number;
};

type Props = {
  experts: ExpertEval[][];
  onExpertsChange: (experts: ExpertEval[][]) => void;
  riskNames: string[];
  riskData?: RiskData[];
};

const LING_OPTIONS = ["VL", "L", "ML", "M", "MH", "H", "VH"] as const;

const LING_LABELS: Record<string, string> = {
  VL: "Cok Dusuk (1-2)",
  L: "Dusuk (3)", 
  ML: "Orta-Dusuk (4)",
  M: "Orta (5)",
  MH: "Orta-Yuksek (6)",
  H: "Yuksek (7-8)",
  VH: "Cok Yuksek (9-10)"
};

const LING_SHORT: Record<string, string> = {
  VL: "Very Low",
  L: "Low", 
  ML: "Medium Low",
  M: "Medium",
  MH: "Medium High",
  H: "High",
  VH: "Very High"
};

const FIELD_COLORS: Record<string, string> = {
  occurrence: "var(--accent-purple)",
  severity: "#f472b6",
  detection: "#38bdf8"
};

const FIELD_LABELS: Record<string, string> = {
  occurrence: "Olasilik (O)",
  severity: "Siddet (S)",
  detection: "Saptanabilirlik (D)"
};

export default function PFVikorExpertPanels({ experts, onExpertsChange, riskNames, riskData }: Props) {
  const [activeExpert, setActiveExpert] = useState(0);

  const updateEval = (expertIdx: number, riskIdx: number, field: keyof Omit<ExpertEval, "hazard_id">, val: string) => {
    const newExperts = [...experts];
    if (!newExperts[expertIdx]) return;
    const newRiskEval = [...newExperts[expertIdx]];
    if (!newRiskEval[riskIdx]) return;
    
    newRiskEval[riskIdx] = { ...newRiskEval[riskIdx], [field]: val };
    newExperts[expertIdx] = newRiskEval;
    onExpertsChange(newExperts);
  };

  if (!experts || experts.length === 0) {
    return (
      <div style={{ padding: 24, textAlign: "center", color: "#94a3b8", fontSize: 13 }}>
        Uzman degerlendirmesi icin veri bulunamadi.
      </div>
    );
  }

  return (
    <div id="expert-panels" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Section Header */}
      <div style={{ 
        display: "flex", 
        alignItems: "center", 
        gap: 12, 
        padding: "16px 20px",
        background: "linear-gradient(135deg, rgba(16, 185, 129, 0.1), transparent)",
        borderRadius: 16,
        border: "1px solid rgba(16, 185, 129, 0.2)"
      }}>
        <div style={{ 
          width: 40, 
          height: 40, 
          borderRadius: 12, 
          background: "#10b981", 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "center",
          fontSize: 18,
          boxShadow: "0 4px 15px rgba(16, 185, 129, 0.4)"
        }}>
          👥
        </div>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#f8fafc" }}>Uzman Degerlendirmeleri</h3>
          <p style={{ margin: "4px 0 0 0", fontSize: 11, color: "#94a3b8" }}>
            Her tehlike icin O, S, D degerlerini 7-nokta dilsel olcekte belirleyin. Varsayilan degerler kayitli verilerden alinmistir.
          </p>
        </div>
        <div style={{ 
          padding: "6px 12px", 
          background: "rgba(16, 185, 129, 0.15)", 
          borderRadius: 8,
          fontSize: 11,
          fontWeight: 700,
          color: "#10b981"
        }}>
          {riskNames.length} Tehlike
        </div>
      </div>

      {/* Expert Tabs */}
      <div style={{ 
        display: "flex", 
        gap: 8, 
        padding: "6px", 
        background: "rgba(255,255,255,0.03)", 
        borderRadius: 14, 
        border: "1px solid rgba(255,255,255,0.06)" 
      }}>
        {experts.map((_, idx) => (
          <motion.button
            key={idx}
            onClick={() => setActiveExpert(idx)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            style={{
              flex: 1,
              padding: "12px 16px",
              borderRadius: 10,
              border: "none",
              background: activeExpert === idx 
                ? "linear-gradient(135deg, #10b981, #059669)" 
                : "transparent",
              color: activeExpert === idx ? "#fff" : "#94a3b8",
              fontSize: 12,
              fontWeight: 800,
              cursor: "pointer",
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
              boxShadow: activeExpert === idx ? "0 4px 15px rgba(16, 185, 129, 0.3)" : "none",
              letterSpacing: "0.05em"
            }}
          >
            UZMAN {idx + 1}
          </motion.button>
        ))}
      </div>

      {/* Hazard Cards with O/S/D Inputs */}
      <AnimatePresence mode="wait">
        <motion.div 
          key={activeExpert}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 10 }}
          transition={{ duration: 0.2 }}
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          {riskNames.map((name, riskIdx) => (
            <motion.div 
              key={riskIdx} 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: riskIdx * 0.05 }}
              className="glass-card" 
              style={{ 
                padding: 20, 
                borderRadius: 20, 
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.08)",
                position: "relative",
                overflow: "hidden"
              }}
            >
              {/* Hazard Name Header */}
              <div style={{ 
                display: "flex", 
                alignItems: "center", 
                gap: 10, 
                marginBottom: 16,
                paddingBottom: 12,
                borderBottom: "1px solid rgba(255,255,255,0.06)"
              }}>
                <div style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: "rgba(16, 185, 129, 0.15)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  fontWeight: 900,
                  color: "#10b981"
                }}>
                  {riskIdx + 1}
                </div>
                <span style={{ 
                  fontSize: 13, 
                  fontWeight: 700, 
                  color: "#f8fafc",
                  flex: 1
                }}>
                  {name}
                </span>
              </div>

              {/* O/S/D Input Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                {(["occurrence", "severity", "detection"] as const).map(field => {
                  const currentValue = experts[activeExpert]?.[riskIdx]?.[field] || "M";
                  const fieldColor = FIELD_COLORS[field];
                  
                  // Get original stored integer value if available
                  const originalInt = riskData?.[riskIdx]?.[
                    field === "occurrence" ? "occ" : field === "severity" ? "sev" : "det"
                  ];
                  
                  return (
                    <div key={field} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <label style={{ 
                        fontSize: 10, 
                        color: fieldColor, 
                        textTransform: "uppercase", 
                        fontWeight: 800,
                        letterSpacing: "0.1em",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between"
                      }}>
                        <span>{FIELD_LABELS[field]}</span>
                        {originalInt !== undefined && (
                          <span style={{ 
                            fontSize: 9, 
                            color: "#64748b", 
                            fontWeight: 600,
                            background: "rgba(255,255,255,0.05)",
                            padding: "2px 6px",
                            borderRadius: 4
                          }}>
                            DB: {originalInt}
                          </span>
                        )}
                      </label>
                      <select
                        value={currentValue}
                        onChange={(e) => updateEval(activeExpert, riskIdx, field, e.target.value)}
                        style={{
                          width: "100%",
                          background: "rgba(0,0,0,0.3)",
                          border: `1px solid ${fieldColor}30`,
                          borderRadius: 10,
                          color: "#fff",
                          fontSize: 13,
                          fontWeight: 700,
                          padding: "10px 12px",
                          cursor: "pointer",
                          outline: "none",
                          transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                          appearance: "none",
                          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
                          backgroundRepeat: "no-repeat",
                          backgroundPosition: "right 10px center"
                        }}
                        onFocus={(e) => {
                          e.target.style.borderColor = fieldColor;
                          e.target.style.boxShadow = `0 0 0 3px ${fieldColor}20`;
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = `${fieldColor}30`;
                          e.target.style.boxShadow = "none";
                        }}
                      >
                        {LING_OPTIONS.map(opt => (
                          <option key={opt} value={opt} style={{ background: "#1e1e3f", color: "#fff" }}>
                            {opt} - {LING_LABELS[opt]}
                          </option>
                        ))}
                      </select>
                      
                      {/* Visual indicator bar */}
                      <div style={{
                        height: 3,
                        borderRadius: 2,
                        background: `linear-gradient(to right, ${fieldColor} ${(LING_OPTIONS.indexOf(currentValue) + 1) / 7 * 100}%, rgba(255,255,255,0.1) 0%)`,
                        transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)"
                      }} />
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>

      {/* Legend */}
      <div style={{ 
        padding: 16, 
        background: "rgba(255,255,255,0.02)", 
        borderRadius: 12,
        border: "1px solid rgba(255,255,255,0.05)"
      }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.1em" }}>
          7-Nokta Dilsel Olcek
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {LING_OPTIONS.map((opt, idx) => (
            <div key={opt} style={{ 
              display: "flex", 
              alignItems: "center", 
              gap: 6,
              padding: "4px 10px",
              background: "rgba(255,255,255,0.03)",
              borderRadius: 6,
              fontSize: 10,
              color: "#cbd5e1"
            }}>
              <span style={{ 
                fontWeight: 800, 
                color: `hsl(${120 - (idx * 17)}, 70%, 50%)` 
              }}>
                {opt}
              </span>
              <span style={{ opacity: 0.7 }}>{LING_LABELS[opt]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}