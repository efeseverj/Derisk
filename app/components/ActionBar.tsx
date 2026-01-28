"use client";

import { motion, AnimatePresence } from "framer-motion";

type Props = {
  selectedCount: number;
  onCompare: () => void;
  onComputeBatch?: () => void;
  onClear: () => void;
  isCompareDisabled?: boolean;
  isBatchLoading?: boolean;
};

export function ActionBar({ 
  selectedCount, 
  onCompare, 
  onComputeBatch,
  onClear, 
  isCompareDisabled = false,
  isBatchLoading = false
}: Props) {
  return (
    <AnimatePresence>
      {selectedCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          style={{
            position: "fixed",
            bottom: 32,
            left: "50%",
            transform: "translateX(-50%)",
            padding: "10px 20px",
            background: "rgba(15, 23, 42, 0.8)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            borderRadius: 20,
            border: "1px solid rgba(255,255,255,0.1)",
            boxShadow: "0 24px 60px -12px rgba(0,0,0,0.9), 0 0 20px rgba(99, 102, 241, 0.2)",
            display: "flex",
            alignItems: "center",
            gap: 16,
            zIndex: 1000,
            width: "max-content",
            maxWidth: "calc(100% - 48px)",
            flexWrap: "wrap",
            justifyContent: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0, padding: "4px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 12 }}>
            <div style={{ 
              width: 8, 
              height: 8, 
              borderRadius: "50%", 
              background: "#10b981", 
              boxShadow: "0 0 12px #10b981" 
            }} />
            <span style={{ 
              fontSize: 11, 
              fontWeight: 900, 
              color: "#f8fafc",
              fontFamily: "var(--font-jetbrains-mono), monospace",
              whiteSpace: "nowrap",
              letterSpacing: "0.05em"
            }}>
              {selectedCount} <span style={{ opacity: 0.5 }}>SEÇİLİ</span>
            </span>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            <motion.button
              whileHover={{ 
                scale: 1.02,
                background: "rgba(255,255,255,0.1)",
                borderColor: "rgba(255,255,255,0.2)"
              }}
              whileTap={{ scale: 0.98 }}
              onClick={onCompare}
              style={{
                padding: "8px 16px",
                borderRadius: 12,
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "#e2e8f0",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
                transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span>📊</span> Karşılaştır
            </motion.button>

            {onComputeBatch && selectedCount >= 2 && (
              <motion.button
                whileHover={{ 
                  scale: 1.02,
                  boxShadow: "0 8px 30px -8px rgba(99,102,241,0.7)",
                  background: "linear-gradient(135deg, #4f46e5, #6366f1)",
                }}
                whileTap={{ scale: 0.98 }}
                onClick={onComputeBatch}
                disabled={isBatchLoading}
                style={{
                  padding: "8px 20px",
                  borderRadius: 12,
                  background: "linear-gradient(135deg, #6366f1, #4f46e5)",
                  border: "none",
                  color: "white",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: isBatchLoading ? "wait" : "pointer",
                  boxShadow: "0 10px 25px -10px rgba(99,102,241,0.5)",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                }}
              >
                {isBatchLoading ? (
                  <div style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "white", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
                ) : "🤖"} 
                <span>{isBatchLoading ? "Analiz Ediliyor..." : "Akıllı VIKOR Analizi"}</span>
              </motion.button>
            )}

            <motion.button
              whileHover={{ 
                scale: 1.02,
                background: "rgba(244, 63, 94, 0.1)",
                borderColor: "rgba(244, 63, 94, 0.3)"
              }}
              whileTap={{ scale: 0.98 }}
              onClick={onClear}
              style={{
                padding: "8px 16px",
                borderRadius: 12,
                background: "transparent",
                border: "1px solid rgba(244, 63, 94, 0.2)",
                color: "#fb7185",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
                transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
              }}
            >
              Temizle
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
