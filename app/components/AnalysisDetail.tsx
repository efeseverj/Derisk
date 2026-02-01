"use client";

import { motion } from "framer-motion";
import { methodDescription, MethodKey } from "./MethodSelect";
import { Linguistic7 } from "@/app/utils/toLinguistic7";
import { useState, useEffect } from "react";

export type DetailData = {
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
  data: DetailData | null;
  isLoading?: boolean;
  onClose: () => void;
  onCompute?: (recordId: string, method: MethodKey) => void;
  isComputing?: boolean;
  computeError?: string;
};

const cardTransition = { duration: 0.18, ease: "easeOut" };

function formatDate(value: string) {
  return new Date(value).toLocaleString("tr-TR");
}

export function AnalysisDetail({ data, isLoading, onClose, onCompute, isComputing, computeError }: Props) {
  const [expertEvaluations, setExpertEvaluations] = useState<any>(null);
  const [loadingExperts, setLoadingExperts] = useState(false);

  // Expert evaluations'ı fetch et
  useEffect(() => {
    if (!data?.id) return;
    
    const fetchExpertEvaluations = async () => {
      setLoadingExperts(true);
      try {
        const res = await fetch(`/api/expert-evaluations?riskAnalysisId=${data.id}`);
        if (res.ok) {
          const result = await res.json();
          setExpertEvaluations(result.grouped || null);
        }
      } catch (err) {
        console.error("Expert evaluations fetch error:", err);
      } finally {
        setLoadingExperts(false);
      }
    };

    fetchExpertEvaluations();
  }, [data?.id]);

  if (!data) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={cardTransition}
      style={{
        marginTop: 24,
        padding: "28px",
        borderRadius: 24,
        border: "1px solid rgba(255, 255, 255, 0.08)",
        background: "rgba(30, 30, 50, 0.6)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        boxShadow: "0 20px 40px -15px rgba(0,0,0,0.4)",
        transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap", marginBottom: 24 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "#f8fafc", letterSpacing: "-0.02em" }}>{data.name}</h3>
          <div style={{ fontSize: 13, color: "#94a3b8", fontWeight: 500, marginTop: 4 }}>
            🕒 {formatDate(data.createdAt)}
          </div>
        </div>
        <motion.button
          whileHover={{ scale: 1.05, background: "rgba(255,255,255,0.1)" }}
          whileTap={{ scale: 0.95 }}
          onClick={onClose}
          style={{
            padding: "10px 18px",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.1)",
            background: "rgba(255,255,255,0.05)",
            color: "#f8fafc",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: 13,
            transition: "all 0.2s ease",
          }}
        >
          Kapat
        </motion.button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10, marginTop: 12 }}>
        <InfoChip label="Kayıt Adı" value={data.name} />
        <InfoChip label="Yöntem" value={data.method} />
        <InfoChip label="Occurrence" value={`${data.occurrence} (${data.occ_term})`} />
        <InfoChip label="Severity" value={`${data.severity} (${data.sev_term})`} />
        <InfoChip label="Detection" value={`${data.detection} (${data.det_term})`} />
        <InfoChip label="RPN" value={data.rpn.toString()} highlight />
      </div>

      <div style={{ marginTop: 12, fontSize: 13, color: "#cbd5e1", lineHeight: 1.5 }}>
        {methodDescription[data.method]}
      </div>

      {onCompute && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onCompute(data.id, data.method)}
          disabled={isComputing}
          style={{
            marginTop: 12,
            width: "100%",
            padding: "12px 16px",
            borderRadius: 10,
            border: "1px solid rgba(99,102,241,0.5)",
            background: isComputing ? "rgba(99,102,241,0.08)" : "linear-gradient(90deg, rgba(99,102,241,0.15), rgba(59,130,246,0.12))",
            color: "#bfdbfe",
            fontWeight: 700,
            cursor: isComputing ? "wait" : "pointer",
            opacity: isComputing ? 0.6 : 1,
          }}
        >
          {isComputing ? "Hesaplanıyor..." : `${data.method} Hesapla`}
        </motion.button>
      )}

      {computeError && (
        <div style={{ marginTop: 12, padding: 10, borderRadius: 10, background: "rgba(239,68,68,0.14)", border: "1px solid rgba(239,68,68,0.35)", color: "#fecdd3", fontSize: 13 }}>
          {computeError}
        </div>
      )}

      {/* Uzman Değerlendirmeleri */}
      {data.method === "PF_VIKOR" && expertEvaluations && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            marginTop: 20,
            padding: 16,
            borderRadius: 12,
            background: "rgba(139, 92, 246, 0.15)",
            border: "1px solid rgba(139, 92, 246, 0.4)",
          }}
        >
          <h4 style={{ margin: 0, marginBottom: 12, color: "#e9d5ff", fontSize: 14, fontWeight: 700 }}>
            👥 Kaydedilmiş Uzman Değerlendirmeleri
          </h4>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12 }}>
            {Object.entries(expertEvaluations).map(([expertIdx, evals]: [string, any]) => (
              <div key={expertIdx} style={{ padding: 12, background: "rgba(0,0,0,0.3)", borderRadius: 10, border: "1px solid rgba(139, 92, 246, 0.2)" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#c4b5fd", marginBottom: 8, textTransform: "uppercase" }}>
                  Uzman {parseInt(expertIdx) + 1}
                </div>
                <div style={{ fontSize: 12, color: "#e2e8f0", lineHeight: 1.8 }}>
                  {(evals as any[]).map((e: any, i: number) => (
                    <div key={i} style={{ marginBottom: 8, paddingBottom: 8, borderBottom: i < (evals as any[]).length - 1 ? "1px solid rgba(139, 92, 246, 0.2)" : "none" }}>
                      <div style={{ fontWeight: 600, color: "#f0f9ff" }}>{e.hazardId || e.hazard_id || "Tehlike"}</div>
                      <div style={{ fontSize: 11, marginTop: 4, opacity: 0.8 }}>
                        O: {e.occurrence} | S: {e.severity} | D: {e.detection}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {loadingExperts && (
        <div style={{ marginTop: 12, fontSize: 12, color: "#94a3b8" }}>
          Uzman değerlendirmeleri yükleniyor...
        </div>
      )}

      {isLoading && (
        <div style={{ marginTop: 12, fontSize: 12, color: "#a5b4fc", fontWeight: 600 }}>
          Yükleniyor...
        </div>
      )}

      {data.resultsJson && (
        <ResultsDisplay method={data.method} resultsJson={data.resultsJson} />
      )}
    </motion.div>
  );
}

function ResultsDisplay({ method, resultsJson }: { method: MethodKey; resultsJson: string }) {
  let results: any = null;
  try {
    results = JSON.parse(resultsJson);
  } catch {
    return null;
  }

  if (!results) return null;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      transition={{ duration: 0.3 }}
      style={{
        marginTop: 16,
        padding: 16,
        borderRadius: 12,
        background: "linear-gradient(135deg, rgba(99,102,241,0.15), rgba(59,130,246,0.12))",
        border: "1px solid rgba(99,102,241,0.3)",
      }}
    >
      <h4 style={{ margin: 0, marginBottom: 12, color: "#bfdbfe", fontSize: 16 }}>
        📊 Hesaplama Sonuçları
      </h4>

      {method === "TOPSIS" && results.closeness_coeff !== undefined && (
        <div style={{ fontSize: 14, color: "#e2e8f0" }}>
          <div style={{ marginBottom: 8 }}>
            <strong>Closeness Coefficient:</strong> <span style={{ color: "#22c55e" }}>{results.closeness_coeff.toFixed(4)}</span>
          </div>
          <div style={{ marginBottom: 8 }}>
            <strong>Distance to Ideal:</strong> {results.distance_to_ideal?.toFixed(4) || 'N/A'}
          </div>
          <div>
            <strong>Distance to Anti-Ideal:</strong> {results.distance_to_anti_ideal?.toFixed(4) || 'N/A'}
          </div>
        </div>
      )}

      {method === "AHP" && results.priority_score !== undefined && (
        <div style={{ fontSize: 14, color: "#e2e8f0" }}>
          <div style={{ marginBottom: 8 }}>
            <strong>Priority Score:</strong> <span style={{ color: "#22c55e" }}>{results.priority_score.toFixed(4)}</span>
          </div>
          <div style={{ marginBottom: 8 }}>
            <strong>Weights:</strong>
            <div style={{ marginTop: 4, paddingLeft: 12, fontSize: 13 }}>
              wO: {results.weights?.wO?.toFixed(4) || 'N/A'}, 
              wS: {results.weights?.wS?.toFixed(4) || 'N/A'}, 
              wD: {results.weights?.wD?.toFixed(4) || 'N/A'}
            </div>
          </div>
          <div>
            <strong>Consistency Ratio:</strong> {results.CR?.toFixed(4) || 'N/A'}
          </div>
        </div>
      )}

      {method === "PF_VIKOR" && (results.results || results.all_results || results.full_results) && Array.isArray(results.results || results.all_results || results.full_results) && (
        <div style={{ fontSize: 14, color: "#e2e8f0" }}>
          <div style={{ marginBottom: 12 }}>
            <strong>Yöntem:</strong> {results.method_info?.method || 'Pythagorean Fuzzy VIKOR'}
          </div>
          <div style={{ marginBottom: 8 }}>
            <strong>Hazard Sıralaması:</strong>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {(results.results || results.all_results || results.full_results).map((item: any, idx: number) => (
              <div
                key={idx}
                style={{
                  padding: 10,
                  borderRadius: 8,
                  background: "rgba(15,23,42,0.5)",
                  border: "1px solid rgba(148,163,184,0.2)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>
                    <strong style={{ color: "#fbbf24" }}>#{item.rank}</strong> {item.hazard_id || item.name}
                  </span>
                  <span style={{ color: item.rank === 1 ? "#22c55e" : "#cbd5e1" }}>
                    Q: {(item.q_score ?? item.q_value ?? item.q_index)?.toFixed(4)}
                  </span>
                </div>
              </div>
            ))}
          </div>
          {results.method_info?.v !== undefined && (
            <div style={{ marginTop: 12, fontSize: 13, opacity: 0.8 }}>
              Strategy weight (v): {results.method_info.v}
            </div>
          )}
        </div>
      )}

      {method === "PF_VIKOR" && results.q_score !== undefined && (
        <div style={{ fontSize: 14, color: "#e2e8f0" }}>
          <div style={{ marginBottom: 8 }}>
            <strong>Q Score:</strong> <span style={{ color: "#22c55e" }}>{results.q_score.toFixed(4)}</span>
          </div>
          <div style={{ marginBottom: 8 }}>
            <strong>RPN:</strong> {results.rpn}
          </div>
          <div style={{ marginBottom: 8 }}>
            <strong>Normalized Score:</strong> {results.normalized_score?.toFixed(4)}
          </div>
          <div style={{ fontSize: 13, opacity: 0.8, marginTop: 8 }}>
            💡 Q Score: Düşük değer = Yüksek risk önceliği
          </div>
        </div>
      )}

      {method === "RPN" && (
        <div style={{ fontSize: 14, color: "#e2e8f0" }}>
          <strong>RPN:</strong> <span style={{ color: "#22c55e" }}>{results.rpn}</span>
        </div>
      )}
    </motion.div>
  );
}

function InfoChip({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      style={{
        padding: 12,
        borderRadius: 12,
        border: highlight ? "1px solid #22c55e" : "1px solid rgba(148,163,184,0.22)",
        background: highlight ? "rgba(34,197,94,0.12)" : "rgba(15,23,42,0.65)",
      }}
    >
      <div style={{ fontSize: 12, opacity: 0.8 }}>{label}</div>
      <div style={{ fontWeight: 800, marginTop: 4, color: highlight ? "#22c55e" : "#e2e8f0" }}>{value}</div>
    </motion.div>
  );
}
