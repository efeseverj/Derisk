"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as Slider from "@radix-ui/react-slider";
import PFVikorExpertPanels from "./PFVikorExpertPanels";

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
  v: number;
  pecWeight: [number, number, number];
  expertWeight: number[];
  onVChange: (v: number) => void;
  onPecWeightChange: (w: [number, number, number]) => void;
  onExpertWeightChange: (w: number[]) => void;
  expertCount: number;
  experts: ExpertEval[][];
  onExpertsChange: (experts: ExpertEval[][]) => void;
  riskNames: string[];
  riskData?: RiskData[];
  hazardIds?: string[];
  onAutoFillExperts: () => void;
  onExpertSubmit?: (experts: ExpertEval[][]) => void | Promise<void>;
  riskAnalysisId?: string; // Mevcut analizin ID'si
  onViewDetail?: (id: string) => void; // Analiz detayını açmak için
};

export default function PFVikorAdvancedSettings({
  v,
  pecWeight,
  expertWeight,
  onVChange,
  onPecWeightChange,
  onExpertWeightChange,
  expertCount,
  experts,
  onExpertsChange,
  riskNames,
  riskData,
  hazardIds,
  onAutoFillExperts,
  onExpertSubmit,
  riskAnalysisId,
  onViewDetail,
}: Props) {
  const [expanded] = useState(true);

  const handlePecWeightChange = (idx: number, val: number) => {
    const newW: [number, number, number] = [...pecWeight] as any;
    newW[idx] = val;
    onPecWeightChange(newW);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ overflow: "hidden", display: "flex", flexDirection: "column", gap: 20 }}
          >
            {/* Grid for weights and V */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
              {/* V Parametresi */}
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 800, marginBottom: 8, color: "var(--accent-purple)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Uzlasma Parametresi (v: {v.toFixed(2)})
                </label>
                <div style={{ padding: "10px 0" }}>
                  <Slider.Root
                    className="SliderRoot"
                    value={[v]}
                    onValueChange={(vals: number[]) => onVChange(vals[0])}
                    max={1}
                    step={0.01}
                    style={{ position: "relative", display: "flex", alignItems: "center", height: 20, width: "100%", cursor: "pointer" }}
                  >
                    <Slider.Track style={{ 
                      background: "rgba(255,255,255,0.05)", 
                      position: "relative", 
                      flexGrow: 1, 
                      borderRadius: 999, 
                      height: 4,
                      transition: "all 0.15s cubic-bezier(0.4, 0, 0.2, 1)" 
                    }}>
                      <Slider.Range style={{ 
                        position: "absolute", 
                        background: "var(--accent-purple)", 
                        borderRadius: "999px", 
                        height: "100%",
                        transition: "all 0.15s cubic-bezier(0.4, 0, 0.2, 1)"
                      }} />
                    </Slider.Track>
                    <Slider.Thumb style={{ 
                      display: "block", 
                      width: 14, 
                      height: 14, 
                      background: "#fff", 
                      borderRadius: 10, 
                      cursor: "pointer", 
                      border: "2px solid var(--accent-purple)",
                      transition: "all 0.15s cubic-bezier(0.4, 0, 0.2, 1)"
                    }} />
                  </Slider.Root>
                </div>
              </div>

              {/* PEC Ağırlıkları */}
              <div style={{ gridColumn: "span 2" }}>
                <label style={{ display: "block", fontSize: 11, fontWeight: 800, marginBottom: 12, color: "var(--accent-purple)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Kriter Agirliklari (O, S, D)
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
                  {["Occurrence", "Severity", "Detection"].map((label, idx) => (
                    <div key={idx} className="glass-card" style={{ padding: "12px 16px", background: "rgba(255,255,255,0.03)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)" }}>
                      <div style={{ fontSize: 10, color: "#94a3b8", marginBottom: 6, fontWeight: 700, textTransform: "uppercase" }}>{label}</div>
                      <input
                        type="number"
                        value={pecWeight[idx] || 0}
                        onChange={(e) => handlePecWeightChange(idx, parseFloat(e.target.value) || 0)}
                        step="0.0001"
                        style={{ 
                          width: "100%", 
                          background: "transparent", 
                          border: "none", 
                          color: "#fff", 
                          fontSize: 15, 
                          fontWeight: 700, 
                          outline: "none",
                          fontFamily: "var(--font-mono), monospace"
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <PFVikorExpertPanels
              experts={experts}
              onExpertsChange={onExpertsChange}
              riskNames={riskNames}
              riskData={riskData}
              hazardIds={hazardIds}
              onSubmit={onExpertSubmit}
              riskAnalysisId={riskAnalysisId}
              onViewDetail={onViewDetail}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}