"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useRef, useEffect } from "react";

export type MethodKey = "PF_VIKOR" | "TOPSIS" | "AHP" | "RPN";

const METHOD_INFO: Record<MethodKey, string> = {
  PF_VIKOR: "Uzlaşma çözümüyle çok kriterli sıralama; çelişen kriterleri dengeler.",
  TOPSIS: "İdeal çözüme yakınlık; uzaklık tabanlı sıralama.",
  AHP: "İkili karşılaştırmalarla kriter ağırlığı; yapılandırılmış karar verme.",
  RPN: "O*S*D çarpımı; hızlı ve basit önceliklendirme.",
};

const METHOD_LABELS: Record<MethodKey, string> = {
  PF_VIKOR: "Pisagor Bulanık VIKOR",
  TOPSIS: "TOPSIS Analizi",
  AHP: "AHP Karar Verme",
  RPN: "RPN Standart",
};

type Props = {
  value: MethodKey;
  onChange: (method: MethodKey) => void;
};

export function MethodSelect({ value, onChange }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} style={{ display: "flex", flexDirection: "column", gap: 8, position: "relative" }}>
      <label style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.1em" }}>
        Analiz Metodu
      </label>
      
      {/* Custom Dropdown Trigger */}
      <motion.div
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ borderColor: "rgba(99, 102, 241, 0.4)" }}
        style={{
          padding: "12px 16px",
          borderRadius: 16,
          border: "1px solid rgba(255,255,255,0.08)",
          background: "rgba(0,0,0,0.2)",
          color: "#f8fafc",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          cursor: "pointer",
          fontWeight: 600,
          fontSize: 14,
          transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        <span>{METHOD_LABELS[value]}</span>
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          style={{ fontSize: 10, opacity: 0.5 }}
        >
          ▼
        </motion.span>
      </motion.div>

      {/* Popover List */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              right: 0,
              marginTop: 10,
              background: "rgba(30, 30, 50, 0.95)",
              backdropFilter: "blur(20px)",
              borderRadius: 20,
              border: "1px solid rgba(255,255,255,0.1)",
              boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
              zIndex: 1000,
              overflow: "hidden",
            }}
          >
            {(Object.keys(METHOD_LABELS) as MethodKey[]).map((key) => (
              <motion.div
                key={key}
                whileHover={{ backgroundColor: "rgba(255,255,255,0.05)" }}
                onClick={() => {
                  onChange(key);
                  setIsOpen(false);
                }}
                style={{
                  padding: "16px 20px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                  borderBottom: "1px solid rgba(255,255,255,0.05)",
                  background: value === key ? "rgba(99, 102, 241, 0.1)" : "transparent",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 700, color: value === key ? "#818cf8" : "#f8fafc", fontSize: 13 }}>
                    {METHOD_LABELS[key]}
                  </span>
                  {value === key && <span style={{ color: "#818cf8", fontSize: 12 }}>✓</span>}
                </div>
                <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 500 }}>
                  {METHOD_INFO[key]}
                </span>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      
      <div style={{ 
        fontSize: 12, 
        color: "#64748b", 
        lineHeight: 1.5,
        padding: "12px 16px",
        background: "rgba(255,255,255,0.02)",
        borderRadius: 12,
        border: "1px solid rgba(255,255,255,0.05)",
        fontWeight: 500,
        marginTop: 4
      }}>
        {METHOD_INFO[value]}
      </div>
    </div>
  );
}

export const methodDescription = METHOD_INFO;
