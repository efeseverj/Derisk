"use client";

import { motion } from "framer-motion";
import { methodDescription } from "./MethodSelect";
import type { DetailData } from "./AnalysisDetail";
import { parseResults, getMethodBadgeColor } from "@/app/utils/parseResults";

type Props = {
  items: DetailData[];
  onClose: () => void;
};

const cardTransition = { duration: 0.18, ease: "easeOut" };

export function ComparePanel({ items, onClose }: Props) {
  if (items.length === 0) return null;

  const method = items[0].method;
  const badgeColor = getMethodBadgeColor(method);

  // Sort ALL primary items by rank first, so the table columns match the analysis order
  const sortedBaseItems = [...items].sort((a, b) => {
    if (a.method === "PF_VIKOR" && a.resultsJson && b.resultsJson) {
      try {
        const d1 = JSON.parse(a.resultsJson);
        const d2 = JSON.parse(b.resultsJson);
        const r1 = d1.rank ?? 999;
        const r2 = d2.rank ?? 999;
        if (r1 !== r2) return r1 - r2;
        // If ranks same, use Q
        const q1 = d1.q_score ?? d1.q_value ?? 1;
        const q2 = d2.q_score ?? d2.q_value ?? 1;
        return q1 - q2;
      } catch(e) {}
    }
    return b.rpn - a.rpn;
  });

  // Parse results for each item to get Q-scores and ranks
  const parsedItems = sortedBaseItems.map(item => {
    const parsed = parseResults(item.method, item.resultsJson || null);
    let qValue = null;
    let rank = null;

    if (item.method === "PF_VIKOR" && item.resultsJson) {
      try {
        const data = JSON.parse(item.resultsJson);
        qValue = data.q_score ?? data.q_value ?? data.q ?? null;
        rank = data.rank ?? null;
      } catch (e) {}
    }

    return { ...item, parsed, qValue, rank };
  });
  
  // Calculate max values for bar chart scaling
  const maxO = Math.max(...sortedBaseItems.map(i => i.occurrence));
  const maxS = Math.max(...sortedBaseItems.map(i => i.severity));
  const maxD = Math.max(...sortedBaseItems.map(i => i.detection));
  const maxRpn = Math.max(...sortedBaseItems.map(i => i.rpn));
  // Use a fixed max for Q-scaling (0-1 range is typical for raw Q, but we show raw values)
  const maxQ = Math.max(...parsedItems.map(i => i.qValue || 0), 1);

  // Sorting for final ranking (same as table now)
  const rankedItems = [...parsedItems];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={cardTransition}
      style={{
        marginTop: 32,
        padding: "40px",
        borderRadius: 32,
        border: "1px solid rgba(255, 255, 255, 0.08)",
        background: "rgba(30,30,50,0.6)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        boxShadow: "0 40px 100px -20px rgba(0,0,0,0.8)",
        color: "#f8fafc",
        fontFamily: "var(--font-inter), sans-serif",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 40 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <span style={{ fontSize: 24 }}>📊</span>
            <h3 style={{ margin: 0, fontSize: 32, fontWeight: 900, letterSpacing: "-0.04em", background: "linear-gradient(to right, #fff, #94a3b8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Kayıt Analiz Dashboard
            </h3>
          </div>
          <p style={{ margin: 0, color: "#64748b", fontSize: 14, fontWeight: 600 }}>
            {method} kriterleri üzerinden {sortedBaseItems.length} kayıt analiz sırasına göre karşılaştırıldı.
          </p>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ 
            padding: "10px 20px", 
            borderRadius: 14, 
            background: `${badgeColor}15`, 
            border: `1px solid ${badgeColor}30`,
            color: badgeColor,
            fontWeight: 800,
            fontSize: 12,
            letterSpacing: "0.15em",
            textTransform: "uppercase"
          }}>
            {method} ANALİZİ
          </div>
          <motion.button
            whileHover={{ scale: 1.05, background: "rgba(255,255,255,0.05)" }}
            whileTap={{ scale: 0.95 }}
            onClick={onClose}
            style={{
              padding: "10px",
              borderRadius: 14,
              background: "transparent",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            ✕
          </motion.button>
        </div>
      </div>

      <div className="comparison-table-glow" style={{ overflowX: "auto", marginBottom: 40 }}>
        <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: "0 12px" }}>
          <thead>
            <tr style={{ textAlign: "left" }}>
              <th style={tableHeaderStyle}>PARAMETRE</th>
              {sortedBaseItems.map(item => (
                <th key={item.id} style={{ ...tableHeaderStyle, textAlign: "center", minWidth: 140 }}>
                  {item.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <ComparisonRow label="Occurrence (O)" values={sortedBaseItems.map(i => i.occurrence)} maxValue={10} color="#34d399" />
            <ComparisonRow label="Severity (S)" values={sortedBaseItems.map(i => i.severity)} maxValue={10} color="#fbbf24" />
            <ComparisonRow label="Detection (D)" values={sortedBaseItems.map(i => i.detection)} maxValue={10} color="#60a5fa" />
            
            {method === "PF_VIKOR" && (
              <>
                <tr style={{ height: 12 }} />
                <ComparisonRow 
                   label="VIKOR Q-Skoru" 
                   values={parsedItems.map(i => i.qValue ?? 0)} 
                   maxValue={maxQ} 
                   color="#ec4899" 
                />
                <ComparisonRow 
                   label="Analiz Sırası" 
                   values={parsedItems.map(i => i.rank ?? 0)} 
                   maxValue={sortedBaseItems.length} 
                   color="#9C80FF" 
                />
              </>
            )}

            <tr style={{ height: 24 }} />
            <ComparisonRow 
              label={method === "RPN" ? "RPN Skoru" : "Konsolide Risk"} 
              values={sortedBaseItems.map(i => i.rpn)} 
              maxValue={maxRpn} 
              color={badgeColor}
              isMainResult 
            />
          </tbody>
        </table>
      </div>

      {/* Visual Bar Chart Comparison */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", 
        gap: 32,
        padding: "32px",
        background: "rgba(0,0,0,0.2)",
        borderRadius: 24,
        border: "1px solid rgba(255,255,255,0.05)"
      }}>
        {items.map(item => (
          <div key={item.id} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#cbd5e1" }}>{item.name} Profil</h4>
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end", height: 160, padding: "0 20px" }}>
              <Bar value={item.occurrence} maxValue={10} color="#34d399" label="O" />
              <Bar value={item.severity} maxValue={10} color="#fbbf24" label="S" />
              <Bar value={item.detection} maxValue={10} color="#60a5fa" label="D" />
              
              {item.method === "PF_VIKOR" && (
                <Bar 
                  value={parsedItems.find(p => p.id === item.id)?.qValue || 0} 
                  maxValue={maxQ} 
                  color="#ec4899" 
                  label="Q" 
                />
              )}

              <div style={{ width: 1, height: "100%", background: "rgba(255,255,255,0.1)", margin: "0 4px" }} />
              <Bar value={item.rpn} maxValue={maxRpn} color={badgeColor} label="CONS." isWide />
            </div>
            <div style={{ 
              marginTop: 8, 
              padding: "12px", 
              background: "rgba(255,255,255,0.03)", 
              borderRadius: 12, 
              fontSize: 12, 
              color: "#64748b",
              lineHeight: 1.5
            }}>
              {methodDescription[item.method]}
            </div>
          </div>
        ))}
      </div>

      {/* Final Ranking Section at the Bottom */}
      <div style={{ marginTop: 40, padding: "32px", borderRadius: 24, background: "linear-gradient(180deg, rgba(236, 72, 153, 0.05) 0%, rgba(0,0,0,0) 100%)", border: "1px solid rgba(255,255,255,0.05)" }}>
        <h4 style={{ margin: "0 0 24px 0", fontSize: 22, fontWeight: 900, color: "#f8fafc", display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 28 }}>🏅</span> 
          <span style={{ background: "linear-gradient(to right, #fff, #94a3b8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Final Risk Sıralaması
          </span>
        </h4>
        
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {rankedItems.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "16px 24px",
                borderRadius: 16,
                background: index === 0 ? "rgba(236, 72, 153, 0.12)" : "rgba(255,255,255,0.02)",
                border: index === 0 ? "1px solid rgba(236, 72, 153, 0.4)" : "1px solid rgba(255,255,255,0.05)",
                boxShadow: index === 0 ? "0 0 40px -10px rgba(236, 72, 153, 0.3)" : "none"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <span style={{ 
                  fontSize: 18, 
                  fontWeight: 900, 
                  color: index === 0 ? "#ec4899" : "#64748b",
                  minWidth: 24
                }}>
                  #{index + 1}
                </span>
                <div>
                  <div style={{ fontWeight: 800, color: "#fff", fontSize: 15 }}>{item.name}</div>
                  <div style={{ fontSize: 12, color: "#64748b" }}>{method} Metodu Analizi</div>
                </div>
              </div>
              
              <div style={{ textAlign: "right" }}>
                <div style={{ 
                  fontSize: 18, 
                  fontWeight: 900, 
                  color: index === 0 ? "#ec4899" : (index === 1 ? "#fbbf24" : badgeColor),
                  fontFamily: "var(--font-jetbrains-mono), monospace"
                }}>
                  {item.method === "PF_VIKOR" 
                    ? (
                      <span>
                        <span style={{ fontSize: 13, opacity: 0.5, marginRight: 8 }}>Sıra: {index + 1}</span>
                        Q: {item.qValue !== null ? Number(item.qValue).toFixed(3) : "N/A"}
                      </span>
                    )
                    : `RPN: ${item.rpn}`
                  }
                </div>
                {index === 0 && (
                  <div style={{ fontSize: 10, fontWeight: 900, color: "#ec4899", textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 2 }}>
                    KRİTİK RİSK ODAĞI
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

const tableHeaderStyle = {
  fontSize: 11,
  fontWeight: 800,
  color: "#64748b",
  textTransform: "uppercase" as const,
  letterSpacing: "0.1em",
  padding: "0 12px",
};

function ComparisonRow({ label, values, maxValue, color, isMainResult }: { 
  label: string, 
  values: number[], 
  maxValue: number, 
  color: string,
  isMainResult?: boolean 
}) {
  return (
    <tr>
      <td style={{ 
        padding: "16px", 
        background: "rgba(255,255,255,0.03)", 
        borderTopLeftRadius: 12, 
        borderBottomLeftRadius: 12,
        fontSize: 14,
        fontWeight: isMainResult ? 800 : 600,
        color: isMainResult ? "#fff" : "#94a3b8"
      }}>
        {label}
      </td>
      {values.map((v, idx) => (
        <td key={idx} style={{ 
          padding: "16px", 
          background: "rgba(255,255,255,0.03)", 
          textAlign: "center" as const,
          borderTopRightRadius: idx === values.length - 1 ? 12 : 0,
          borderBottomRightRadius: idx === values.length - 1 ? 12 : 0,
        }}>
          <div style={{ 
            fontSize: isMainResult ? 24 : 16, 
            fontWeight: 900, 
            color: color,
            fontFamily: "var(--font-jetbrains-mono), monospace"
          }}>
            {v % 1 === 0 ? v : v.toFixed(3)}
          </div>
          {maxValue > 0 && (
            <div style={{ 
              width: "60px", 
              height: 4, 
              background: "rgba(255,255,255,0.05)", 
              borderRadius: 2, 
              margin: "8px auto 0",
              overflow: "hidden" 
            }}>
              <div style={{ 
                width: `${Math.min((v / maxValue) * 100, 100)}%`, 
                height: "100%", 
                background: color,
                boxShadow: `0 0 8px ${color}80`
              }} />
            </div>
          )}
        </td>
      ))}
    </tr>
  );
}

function Bar({ value, maxValue, color, label, isWide }: { 
  value: number, 
  maxValue: number, 
  color: string, 
  label: string,
  isWide?: boolean 
}) {
  const height = (value / maxValue) * 100;
  return (
    <div style={{ flex: isWide ? 2 : 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, height: "100%" }}>
      <div style={{ flex: 1, width: "100%", display: "flex", alignItems: "flex-end", padding: "0 2px" }}>
        <motion.div
          initial={{ height: 0 }}
          animate={{ height: `${height}%` }}
          style={{
            width: "100%",
            background: `linear-gradient(to top, ${color}20, ${color})`,
            borderRadius: "6px 6px 2px 2px",
            boxShadow: `0 4px 15px ${color}30`,
            position: "relative"
          }}
        >
          <div style={{ 
            position: "absolute", 
            top: -24, 
            left: "50%", 
            transform: "translateX(-50%)", 
            fontSize: 11, 
            fontWeight: 900, 
            color: color,
            fontFamily: "var(--font-jetbrains-mono), monospace"
          }}>
            {value % 1 === 0 ? value : value.toFixed(1)}
          </div>
        </motion.div>
      </div>
      <span style={{ 
        fontSize: 10, 
        fontWeight: 800, 
        color: "#475569", 
        letterSpacing: "0.05em",
        textAlign: "center"
      }}>
        {label}
      </span>
    </div>
  );
}
