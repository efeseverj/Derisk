"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";

type Props = {
  occurrence: number;
  severity: number;
  detection: number;
  onDataChange: (data: any) => void;
};

export default function PFVikorInput({ occurrence, severity, detection, onDataChange }: Props) {
  useEffect(() => {
    // Server fallback'ini kullan - O/S/D değerlerini sunucu linguistic terimlere çevirecek
    // ve hocanın örnek yapısını (2 hazard, 2 uzman) kullanacak
    onDataChange(undefined);
  }, [occurrence, severity, detection, onDataChange]);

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
        <span style={{ fontSize: 18 }}>🟣</span>
        <h3 style={{ margin: 0, color: "#fff", fontSize: 16, fontWeight: 700, letterSpacing: "-0.01em" }}>
          PF-VIKOR Analizi
        </h3>
      </div>
      <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 20, lineHeight: 1.6, fontWeight: 500 }}>
        Pisagor Bulanık (Pythagorean Fuzzy) VIKOR yöntemi ile O-S-D değerleri üzerinden çok kriterli karar verme analizi yapılacak.
      </p>
      <div style={{ 
        padding: 16, 
        background: "rgba(139, 92, 246, 0.05)", 
        borderRadius: 12,
        border: "1px solid rgba(139, 92, 246, 0.1)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#a78bfa", textTransform: "uppercase", letterSpacing: "0.05em" }}>Aktif Parametreler</span>
          <span style={{ fontSize: 10, color: "#7c3aed", fontWeight: 800, background: "rgba(124, 58, 237, 0.1)", padding: "2px 6px", borderRadius: 4 }}>HAZIRA HAZIR</span>
        </div>
        <div style={{ marginTop: 12, display: "flex", gap: 16, fontFamily: "var(--font-mono), monospace", fontSize: 13 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600 }}>OCC</span>
            <span style={{ color: "#fff", fontWeight: 700 }}>{occurrence}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600 }}>SEV</span>
            <span style={{ color: "#fff", fontWeight: 700 }}>{severity}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600 }}>DET</span>
            <span style={{ color: "#fff", fontWeight: 700 }}>{detection}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
