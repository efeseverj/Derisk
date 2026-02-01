"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useMemo, useEffect } from "react";
import { MethodKey } from "./MethodSelect";
import { Linguistic7 } from "@/app/utils/toLinguistic7";
import { parseResults, getMethodBadgeColor, getRPNColor } from "@/app/utils/parseResults";

export type RiskAnalysis = {
  id: string;
  name: string;
  method: MethodKey;
  occurrence: number;
  severity: number;
  detection: number;
  rpn: number;
  occ_term: Linguistic7;
  sev_term: Linguistic7;
  det_term: Linguistic7;
  resultsJson?: string | null;
  createdAt: string;
};

type Props = {
  items: RiskAnalysis[];
  selectedIds: Set<string>;
  singleSelectedId: string | null;
  onToggleCheck: (id: string) => void;
  onDelete: (id: string) => void;
  isLoading?: boolean;
  hasMultiSelection?: boolean;
};

const cardTransition = { duration: 0.18, ease: "easeOut" };

function formatDate(value: string) {
  return new Date(value).toLocaleString("tr-TR", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function AnalysisList({
  items,
  selectedIds,
  singleSelectedId,
  onToggleCheck,
  onDelete,
  isLoading,
  hasMultiSelection,
}: Props) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expertEvaluations, setExpertEvaluations] = useState<Record<string, any>>({});

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [items, searchQuery]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={cardTransition}
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        fontFamily: "var(--font-inter), sans-serif",
      }}
    >
      {/* Search Bar - Simplified as method filtering moved to parent */}
      <div style={{ 
        marginBottom: 24,
        position: "relative"
      }}>
        <input 
          type="text"
          placeholder="Kayıtlarda ara..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: "100%",
            padding: "14px 16px 14px 44px",
            background: "rgba(0,0,0,0.2)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 14,
            color: "#f8fafc",
            fontSize: 14,
            fontWeight: 500,
            outline: "none",
            transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            boxShadow: "inset 0 2px 4px rgba(0,0,0,0.2)",
          }}
          onFocus={(e) => {
            e.target.style.borderColor = "var(--accent-purple)";
            e.target.style.background = "rgba(0,0,0,0.3)";
          }}
          onBlur={(e) => {
            e.target.style.borderColor = "rgba(255,255,255,0.08)";
            e.target.style.background = "rgba(0,0,0,0.2)";
          }}
        />
        <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", opacity: 0.5, fontSize: 18 }}>🔍</span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 12,
          flex: 1,
          overflowY: "auto",
          overflowX: "hidden",
          paddingRight: 4,
          marginTop: 0,
        }}
      >
        {filteredItems.length === 0 && (
          <div style={{ 
            opacity: 0.4, 
            fontSize: 13, 
            textAlign: "center", 
            padding: "40px 0",
            fontStyle: "italic" 
          }}>
            {items.length === 0 ? "Henüz kayıt yok." : "Kriterlere uygun kayıt bulunamadı."}
          </div>
        )}

        <AnimatePresence>
          {filteredItems.map((item) => {
            const isMultiSelected = selectedIds.has(item.id);
            const isSingleSelected = singleSelectedId === item.id;
            const parsed = parseResults(item.method, item.resultsJson ?? null);
            const riskColor = item.method === "RPN" ? getRPNColor(item.rpn) : getMethodBadgeColor(item.method);
            
            // Active state is either single-selected or multi-selected
            const isActive = isMultiSelected; // Simplified for multi-select primary logic
            const isExpanded = expandedId === item.id;

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, cubicBezier: [0.4, 0, 0.2, 1] }}
                whileHover={{ 
                  backgroundColor: isActive ? "rgba(139, 92, 246, 0.25)" : "rgba(255, 255, 255, 0.05)",
                  transform: "translateY(-4px)",
                  boxShadow: isActive 
                    ? `0 20px 40px -10px rgba(0,0,0,0.6), 0 0 30px ${riskColor}40` 
                    : "0 8px 16px -4px rgba(0,0,0,0.4)",
                }}
                onClick={() => onToggleCheck(item.id)}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  borderRadius: 16,
                  marginBottom: 0,
                  cursor: "pointer",
                  position: "relative",
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                  border: isActive 
                    ? `1px solid ${riskColor}` 
                    : "1px solid rgba(255, 255, 255, 0.08)",
                  background: isActive 
                    ? "rgba(139, 92, 246, 0.2)" 
                    : "rgba(30, 30, 50, 0.6)",
                  backdropFilter: "blur(12px)",
                  WebkitBackdropFilter: "blur(12px)",
                  transform: isActive ? "translateY(-4px)" : "translateY(0)",
                  boxShadow: isActive 
                    ? `0 12px 24px -10px rgba(0,0,0,0.5), 0 0 20px ${riskColor}30` 
                    : "0 4px 12px -2px rgba(0,0,0,0.3)",
                  overflow: "visible",
                  zIndex: isExpanded ? 20 : 1,
                }}
              >
                {/* Dynamic Left Accent Border */}
                <div 
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: 4,
                    backgroundColor: riskColor,
                    transition: "all 0.3s ease",
                    boxShadow: isActive ? `0 0 15px ${riskColor}` : "none",
                  }}
                />

                <div style={{ padding: "16px 20px 16px 20px", display: "flex", flexDirection: "column", gap: 8 }}>
                  {/* Top row: name + badge */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: isActive ? "#fff" : "#e2e8f0",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        letterSpacing: "-0.01em",
                        maxWidth: "60%",
                      }}
                    >
                      {item.name}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          padding: "4px 10px",
                          borderRadius: 8,
                          background: `${riskColor}15`,
                          color: riskColor,
                          border: `1px solid ${riskColor}30`,
                          minWidth: "max-content",
                          fontFamily: "var(--font-jetbrains-mono), monospace",
                          textTransform: "uppercase",
                        }}
                      >
                        {item.method === "RPN" ? (
                          item.rpn
                        ) : parsed.type === "rpn" ? (
                          parsed.value
                        ) : (
                          parsed.display
                        )}
                      </div>

                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          setExpandedId(isExpanded ? null : item.id);
                        }}
                        style={{
                          background: "none",
                          border: "none",
                          color: isExpanded ? "#10b981" : "#64748b",
                          cursor: "pointer",
                          padding: 4,
                          fontSize: 14,
                          opacity: 1,
                          transition: "all 0.2s",
                        }}
                      >
                        {isExpanded ? "📋" : "📄"}
                      </motion.button>

                      <motion.button
                        whileHover={{ scale: 1.1, color: "#ef4444" }}
                        whileTap={{ scale: 0.9 }}
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          if (confirm("Bu kaydi silmek istediginize emin misiniz?")) {
                            onDelete(item.id);
                          }
                        }}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#64748b",
                          cursor: "pointer",
                          padding: 4,
                          fontSize: 14,
                          opacity: 1, // subtle but always there for usability, highlight on hover
                          transition: "all 0.2s",
                        }}
                      >
                        🗑️
                      </motion.button>
                    </div>
                  </div>

                  {/* Bottom row: O/S/D + timestamp */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: 12,
                      color: "#94a3b8",
                      fontFamily: "var(--font-jetbrains-mono), monospace",
                      fontWeight: 500,
                    }}
                  >
                    <span style={{ opacity: 0.8 }}>O:{item.occurrence} · S:{item.severity} · D:{item.detection}</span>
                    <span style={{ fontSize: 10, opacity: 0.5, fontFamily: "var(--font-inter)", fontWeight: 700, letterSpacing: "0.05em" }}>
                      {formatDate(item.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Multiselect Checkmark */}
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.5, x: 10 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.5, x: 10 }}
                      style={{
                        position: "absolute",
                        top: -1,
                        right: -1,
                        width: 24,
                        height: 24,
                        background: "linear-gradient(135deg, transparent 50%, #8b5cf6 50%)",
                        display: "flex",
                        alignItems: "flex-end",
                        justifyContent: "flex-end",
                        padding: "0 2px 2px 0",
                        zIndex: 10,
                      }}
                    >
                      <span style={{ color: "white", fontSize: 10, fontWeight: 900 }}>✓</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Expanded Detail Section */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                      style={{
                        borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                        padding: "16px 20px",
                        background: "rgba(0, 0, 0, 0.2)",
                        position: "relative",
                        zIndex: 21,
                      }}
                    >
                      <ExpertEvaluationDetail riskId={item.id} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// Expert Evaluation Detail Component
function ExpertEvaluationDetail({ riskId }: { riskId: string }) {
  const [experts, setExperts] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!riskId) return;
    
    setLoading(true);
    fetch(`/api/expert-evaluations?riskAnalysisId=${riskId}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.grouped) setExperts(data.grouped);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [riskId]);

  if (loading) return <div style={{ fontSize: 12, color: "#94a3b8" }}>Uzman veriler yükleniyor...</div>;
  if (!experts) return <div style={{ fontSize: 12, color: "#94a3b8" }}>Uzman veriler bulunamadı</div>;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
      {Object.entries(experts).map(([expertIdx, evals]: [string, any]) => (
        <div key={expertIdx} style={{ padding: 12, background: "rgba(139, 92, 246, 0.15)", borderRadius: 8, border: "1px solid rgba(139, 92, 246, 0.3)" }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#c4b5fd", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            👤 Uzman {parseInt(expertIdx) + 1}
          </div>
          <div style={{ fontSize: 11, color: "#e2e8f0", lineHeight: 1.8 }}>
            {(evals as any[]).map((e: any, i: number) => (
              <div key={i} style={{ marginBottom: 6, paddingBottom: 6, borderBottom: i < (evals as any[]).length - 1 ? "1px solid rgba(139, 92, 246, 0.2)" : "none" }}>
                <div style={{ fontWeight: 600, color: "#f0f9ff", fontSize: 10 }}>{e.hazardId || e.hazard_id}</div>
                <div style={{ fontSize: 10, marginTop: 2, opacity: 0.9, fontFamily: "var(--font-jetbrains-mono), monospace" }}>
                  O: <span style={{ color: "#22c55e" }}>{e.occurrence}</span> | S: <span style={{ color: "#ef4444" }}>{e.severity}</span> | D: <span style={{ color: "#3b82f6" }}>{e.detection}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
