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
  hazardIds?: string[];
  onSubmit?: (experts: ExpertEval[][]) => void | Promise<void>;
  riskAnalysisId?: string; // Mevcut analizin ID'si varsa direkt API'ye gönder
  onViewDetail?: (id: string) => void; // Analiz detayını açmak için
};

type ExpertProfile = "conservative" | "balanced" | "aggressive";

const LING_OPTIONS = ["VL", "L", "ML", "M", "MH", "H", "VH"] as const;

const PROFILE_LABELS: Record<ExpertProfile, string> = {
  conservative: "🔴 Konservatif (Dikkatli)",
  balanced: "🟡 Dengeli (Objektif)",
  aggressive: "🟢 Agresif (İşletme Odaklı)"
};

const LING_LABELS: Record<string, string> = {
  VL: "Cok Dusuk (1-2)",
  L: "Dusuk (3)", 
  ML: "Orta-Dusuk (4)",
  M: "Orta (5)",
  MH: "Orta-Yuksek (6)",
  H: "Yuksek (7-8)",
  VH: "Cok Yuksek (9-10)"
};

export default function PFVikorExpertPanels({ experts, onExpertsChange, riskNames, riskData, hazardIds, onSubmit, riskAnalysisId, onViewDetail }: Props) {
  const [activeExpert, setActiveExpert] = useState(0);
  const [mode, setMode] = useState<"manual" | "ai">("manual"); // Toggle: Manual vs AI
  const [selectedProfiles, setSelectedProfiles] = useState<ExpertProfile[]>(["conservative", "balanced"]);
  const [loadingAI, setLoadingAI] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [savedData, setSavedData] = useState<any>(null); // Kaydedilen verileri sakla
  const [aiStatus, setAiStatus] = useState<Record<ExpertProfile, "idle" | "loading" | "error" | "success">>({
    conservative: "idle",
    balanced: "idle",
    aggressive: "idle",
  });

  const updateEval = (expertIdx: number, riskIdx: number, field: keyof Omit<ExpertEval, "hazard_id">, val: string) => {
    const newExperts = [...experts];
    if (!newExperts[expertIdx]) return;
    const newRiskEval = [...newExperts[expertIdx]];
    if (!newRiskEval[riskIdx]) return;
    
    newRiskEval[riskIdx] = { ...newRiskEval[riskIdx], [field]: val };
    newExperts[expertIdx] = newRiskEval;
    onExpertsChange(newExperts);
  };

  // Helper: Sleep delay'i
  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const handleGenerateAIEvaluations = async () => {
    setLoadingAI(true);
    setAiStatus({ conservative: "idle", balanced: "idle", aggressive: "idle" });

    try {
      const risks = riskNames.map((name, idx) => ({
        hazard_id: hazardIds?.[idx] || `risk_${idx}`,
        hazard_name: name,
        occurrence: riskData?.[idx]?.occ,
        severity: riskData?.[idx]?.sev,
        detection: riskData?.[idx]?.det,
      }));

      // Sequential execution: Uzman teker teker yapılır
      let accumulatedExperts: typeof experts = [];
      let hasError = false;

      for (let i = 0; i < selectedProfiles.length; i++) {
        const profile = selectedProfiles[i];
        
        // Status güncelle: loading
        setAiStatus(prev => ({ ...prev, [profile]: "loading" }));

        try {
          const response = await fetch("/api/vikor/expert-ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              risks,
              profiles: [profile], // Sadece 1 profil gönder
            }),
          });

          if (!response.ok) {
            // Hata - sessizce işle, alert gösterme
            const errorData = await response.json().catch(() => ({}));
            console.error(`AI Agent error for ${profile}:`, response.status, errorData);
            setAiStatus(prev => ({ ...prev, [profile]: "error" }));
            hasError = true;
            
            // Bu profil için placeholder değerleri kullan (varsayılan M)
            const placeholderEvals = risks.map(r => ({
              hazard_id: r.hazard_id,
              occurrence: "M" as const,
              severity: "M" as const,
              detection: "M" as const,
            }));
            accumulatedExperts.push(placeholderEvals);
          } else {
            const data = await response.json();
            
            // Gelen veri kontrol et - hata flagı varsa state'i koruma
            if (!data.success && data.error) {
              console.error(`Profil ${profile} başarısız:`, data.error);
              setAiStatus(prev => ({ ...prev, [profile]: "error" }));
              hasError = true;
              
              // Placeholder ekle
              const placeholderEvals = risks.map(r => ({
                hazard_id: r.hazard_id,
                occurrence: "M" as const,
                severity: "M" as const,
                detection: "M" as const,
              }));
              accumulatedExperts.push(placeholderEvals);
            } else {
              setAiStatus(prev => ({ ...prev, [profile]: "success" }));
              
              // Gelen verileri ekle (functional update pattern)
              if (Array.isArray(data.experts) && data.experts[0]) {
                accumulatedExperts.push(data.experts[0]);
              } else {
                // Fallback
                const placeholderEvals = risks.map(r => ({
                  hazard_id: r.hazard_id,
                  occurrence: "M" as const,
                  severity: "M" as const,
                  detection: "M" as const,
                }));
                accumulatedExperts.push(placeholderEvals);
              }
            }
          }

          // Sonraki uzman için 2 saniye bekle (kota hatası önleme)
          if (i < selectedProfiles.length - 1) {
            await sleep(2000);
          }
        } catch (err) {
          console.error(`Sequential execution error for ${profile}:`, err);
          setAiStatus(prev => ({ ...prev, [profile]: "error" }));
          hasError = true;
          
          // Placeholder ekle
          const placeholderEvals = risks.map(r => ({
            hazard_id: r.hazard_id,
            occurrence: "M" as const,
            severity: "M" as const,
            detection: "M" as const,
          }));
          accumulatedExperts.push(placeholderEvals);
        }
      }

      // State'i update et - DIRECT value pass (callback function beklemiyor)
      if (accumulatedExperts.length > 0) {
        // Mevcut experts state'ini al
        const updatedExperts = experts.map((expertEvals, idx) => {
          if (idx < accumulatedExperts.length) {
            // Bu uzman için yeni verileri ID bazında eşleştir
            return expertEvals.map(existingEval => {
              const newEval = accumulatedExperts[idx].find(
                e => e.hazard_id === existingEval.hazard_id
              );
              return newEval || existingEval; // ID eşleşmezse eski veriyi koru
            });
          }
          return expertEvals;
        });
        
        // FIXED: onExpertsChange'ye FUNCTION değil, DIRECT VALUE pass et
        onExpertsChange(updatedExperts);
      }

      setMode("manual");
    } catch (err: any) {
      console.error("AI ajanları işlemi başarısız:", err);
      // Alert gösterme, sessiz hata işle
    } finally {
      setLoadingAI(false);
    }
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
      {/* Mode Toggle Section */}
      <div style={{ 
        display: "flex", 
        alignItems: "center", 
        gap: 16, 
        padding: "16px 20px",
        background: "linear-gradient(135deg, rgba(139, 92, 246, 0.1), transparent)",
        borderRadius: 16,
        border: "1px solid rgba(139, 92, 246, 0.2)"
      }}>
        <div style={{ 
          width: 40, 
          height: 40, 
          borderRadius: 12, 
          background: "#8b5cf6", 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "center",
          fontSize: 18,
          boxShadow: "0 4px 15px rgba(139, 92, 246, 0.4)"
        }}>
          ⚙️
        </div>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#f8fafc" }}>
            Uzman Degerlendirme Modu
          </h3>
          <p style={{ margin: "4px 0 0 0", fontSize: 11, color: "#94a3b8" }}>
            Manuel giriş ya da AI ajanlarıyla otomatik değerlendirme seçin
          </p>
        </div>

        {/* Mode Toggle Buttons */}
        <div style={{ display: "flex", gap: 8 }}>
          {(["manual", "ai"] as const).map(m => (
            <motion.button
              key={m}
              onClick={() => setMode(m)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{
                padding: "10px 16px",
                borderRadius: 10,
                border: "none",
                background: mode === m 
                  ? "linear-gradient(135deg, #8b5cf6, #7c3aed)" 
                  : "rgba(255,255,255,0.05)",
                color: mode === m ? "#fff" : "#94a3b8",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                textTransform: "uppercase",
                letterSpacing: "0.05em"
              }}
            >
              {m === "manual" ? "✏️ Manuel" : "🤖 AI Ajanları"}
            </motion.button>
          ))}
        </div>
      </div>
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
        {Array.isArray(experts) && experts.length > 0 ? experts.map((_, idx) => (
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
        )) : null}
      </div>

      {/* AI Mode Section */}
      {mode === "ai" && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          style={{ 
            padding: 20, 
            background: "linear-gradient(135deg, rgba(139, 92, 246, 0.1), transparent)",
            borderRadius: 16,
            border: "1px solid rgba(139, 92, 246, 0.2)",
            display: "flex",
            flexDirection: "column",
            gap: 16
          }}
        >
          <div>
            <label style={{ 
              fontSize: 11, 
              color: "#8b5cf6", 
              textTransform: "uppercase", 
              fontWeight: 800,
              letterSpacing: "0.1em",
              marginBottom: 8,
              display: "block"
            }}>
              🤖 Uzman Profilleri Seçin
            </label>
            <p style={{ fontSize: 11, color: "#cbd5e1", margin: "0 0 12px 0", lineHeight: "1.5" }}>
              Hangi kişilikteki uzmanların değerlendirmesini istediğinizi seçin. Her profil farklı bir perspektif sunar.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(["conservative", "balanced", "aggressive"] as const).map(profile => {
                const status = aiStatus[profile];
                const isDisabledByLoading = loadingAI;
                
                return (
                  <div key={profile} style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    gap: 10,
                    padding: "10px 12px",
                    background: "rgba(255,255,255,0.02)",
                    borderRadius: 10,
                    cursor: isDisabledByLoading ? "not-allowed" : "pointer",
                    transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                    border: "1px solid rgba(255,255,255,0.04)",
                    opacity: isDisabledByLoading ? 0.6 : 1,
                    pointerEvents: isDisabledByLoading ? "none" : "auto"
                  }}>
                    <input
                      type="checkbox"
                      checked={selectedProfiles.includes(profile)}
                      onChange={(e) => {
                        if (!isDisabledByLoading) {
                          if (e.target.checked) {
                            setSelectedProfiles([...selectedProfiles, profile]);
                          } else {
                            setSelectedProfiles(selectedProfiles.filter(p => p !== profile));
                          }
                        }
                      }}
                      disabled={isDisabledByLoading}
                      style={{ width: 18, height: 18, cursor: isDisabledByLoading ? "not-allowed" : "pointer", accentColor: "#8b5cf6" }}
                    />
                    <span style={{ fontSize: 12, fontWeight: 600, color: "#f8fafc", flex: 1 }}>
                      {PROFILE_LABELS[profile]}
                    </span>
                    
                    {/* Status Göstergesi */}
                    {status === "loading" && (
                      <motion.div 
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1 }}
                        style={{ fontSize: 14 }}
                      >
                        ⏳
                      </motion.div>
                    )}
                    {status === "success" && (
                      <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        style={{ fontSize: 14 }}
                      >
                        ✅
                      </motion.div>
                    )}
                    {status === "error" && (
                      <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        style={{ fontSize: 14 }}
                        title="Şu an meşgul, sonra tekrar dene"
                      >
                        ⏸️
                      </motion.div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <motion.button
            onClick={handleGenerateAIEvaluations}
            disabled={loadingAI || selectedProfiles.length === 0}
            whileHover={!loadingAI && selectedProfiles.length > 0 ? { scale: 1.02 } : {}}
            whileTap={!loadingAI && selectedProfiles.length > 0 ? { scale: 0.98 } : {}}
            style={{
              padding: "12px 20px",
              borderRadius: 12,
              border: "none",
              background: loadingAI || selectedProfiles.length === 0
                ? "rgba(139, 92, 246, 0.3)" 
                : "linear-gradient(135deg, #8b5cf6, #7c3aed)",
              color: "#fff",
              fontSize: 12,
              fontWeight: 800,
              cursor: loadingAI || selectedProfiles.length === 0 ? "not-allowed" : "pointer",
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
              boxShadow: loadingAI || selectedProfiles.length === 0
                ? "none" 
                : "0 4px 15px rgba(139, 92, 246, 0.3)",
              opacity: loadingAI || selectedProfiles.length === 0 ? 0.6 : 1,
              textTransform: "uppercase",
              letterSpacing: "0.05em"
            }}
          >
            {loadingAI ? (
              <>
                ⏳ AI Ajanları Çalışıyor... (Sessiz Mod - Hata Yok)
              </>
            ) : (
              <>
                🚀 AI Ajanlarını Çalıştır ({selectedProfiles.length} Uzman)
              </>
            )}
          </motion.button>
        </motion.div>
      )}

      {/* Hazard Cards with O/S/D Inputs */}
      {mode === "manual" && (
      <AnimatePresence mode="wait">
        <motion.div 
          key={activeExpert}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 10 }}
          transition={{ duration: 0.2 }}
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          {Array.isArray(riskNames) ? riskNames.map((name, riskIdx) => {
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

            return (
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
            );
          }) : null}
        </motion.div>
      </AnimatePresence>
      )}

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

      {/* Submit Button */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        style={{
          marginTop: 24,
          display: "flex",
          gap: 12,
          padding: "20px",
          background: "linear-gradient(135deg, rgba(16, 185, 129, 0.1), transparent)",
          borderRadius: 16,
          border: "1px solid rgba(16, 185, 129, 0.2)"
        }}
      >
        <motion.button
          whileHover={{ scale: 1.02, boxShadow: "0 0 30px rgba(16, 185, 129, 0.4)" }}
          whileTap={{ scale: 0.98 }}
          disabled={isSubmitting}
          onClick={async () => {
            // Validation: Tüm uzmanların değerlendirilmesi kontrol edilir
            const isComplete = experts.every(expert => 
              expert.every(evaluation => evaluation.occurrence && evaluation.severity && evaluation.detection)
            );
            if (!isComplete) {
              alert("Lütfen tüm uzmanların tüm tehlikeler için O, S, D değerlerini belirleyiniz.");
              return;
            }

            setIsSubmitting(true);
            try {
              // Eğer riskAnalysisId varsa direkt API'ye gönder
              if (riskAnalysisId) {
                const response = await fetch("/api/expert-evaluations", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    riskAnalysisId,
                    experts,
                  }),
                });
                if (!response.ok) {
                  throw new Error("API hatası: " + response.statusText);
                }
                const result = await response.json();
                console.log("✓ Uzman görüşleri veritabanına kaydedildi:", result);
                // Kaydedilen verileri göster
                setSavedData({
                  timestamp: new Date().toLocaleString("tr-TR"),
                  count: experts.length,
                  result: result,
                });
              } else {
                // Henüz analiz kaydedilmediğse onSubmit callback'ini çağır
                if (onSubmit) {
                  await onSubmit(experts);
                }
              }
              // Success - buton yazısı değişti, işlem tamamlandı
              setSubmitSuccess(true);
              setTimeout(() => setSubmitSuccess(false), 3000); // 3 saniye sonra reset et
            } catch (err) {
              console.error("Submit error:", err);
              alert("Uzman görüşleri gönderilirken hata oluştu: " + (err instanceof Error ? err.message : String(err)));
            } finally {
              setIsSubmitting(false);
            }
          }}
          style={{
            flex: 1,
            padding: "16px 24px",
            background: isSubmitting ? "rgba(16, 185, 129, 0.5)" : submitSuccess ? "rgba(34, 197, 94, 0.8)" : "linear-gradient(135deg, #10b981, #059669)",
            border: "none",
            borderRadius: 12,
            color: "#fff",
            fontWeight: 800,
            fontSize: 14,
            cursor: isSubmitting ? "not-allowed" : "pointer",
            letterSpacing: "0.05em",
            boxShadow: "0 8px 20px rgba(16, 185, 129, 0.3)",
            textTransform: "uppercase"
          }}
        >
          {isSubmitting ? "GÖNDERILIYOR..." : submitSuccess ? "✓ KAYDEDILDI" : "✓ Uzman Görüslerini Gönder"}
        </motion.button>
      </motion.div>

      {/* Kaydedilmiş Verileri Göster */}
      {savedData && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            marginTop: 20,
            padding: 16,
            background: "rgba(16, 185, 129, 0.15)",
            border: "1px solid rgba(16, 185, 129, 0.4)",
            borderRadius: 12,
          }}
        >
          <div style={{ fontSize: 12, color: "#10b981", fontWeight: 700, marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            ✓ VERİTABANINA KAYDEDILDI
          </div>
          <div style={{ fontSize: 11, color: "#cbd5e1", lineHeight: 1.6 }}>
            <div><strong>Saat:</strong> {savedData.timestamp}</div>
            <div><strong>Uzman Sayısı:</strong> {savedData.count}</div>
            <div><strong>API Sonucu:</strong> {savedData.result?.message || "Başarılı"}</div>
            <div style={{ marginTop: 8, fontSize: 10, color: "#94a3b8" }}>
              Verileri şimdi daha sonra erişebilirsiniz. Analiz detay sayfasında gösterilecektir.
            </div>
          </div>
          {riskAnalysisId && onViewDetail && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onViewDetail(riskAnalysisId)}
              style={{
                marginTop: 12,
                width: "100%",
                padding: "10px 16px",
                borderRadius: 8,
                border: "none",
                background: "rgba(16, 185, 129, 0.3)",
                color: "#10b981",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              📋 Detayını Görüntüle
            </motion.button>
          )}
        </motion.div>
      )}
    </div>
  );
}