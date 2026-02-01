"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SliderField } from "./components/SliderField";
import { MethodSelect, MethodKey, methodDescription } from "./components/MethodSelect";
import { AnalysisList } from "./components/AnalysisList";
import { AnalysisDetail, DetailData } from "./components/AnalysisDetail";
import { ComparePanel } from "./components/ComparePanel";
import { ActionBar } from "./components/ActionBar";
import HeroAnimation from "./components/HeroAnimation";
import TOPSISWeightsInput from "./components/TOPSISWeightsInput";
import AHPWeightsInput from "./components/AHPWeightsInput";
import PFVikorInput from "./components/PFVikorInput";
import PFVikorAdvancedSettings from "./components/PFVikorAdvancedSettings";
import PFVikorExpertPanels from "./components/PFVikorExpertPanels";
import { toLinguistic7, Linguistic7 } from "./utils/toLinguistic7";

type RiskAnalysis = {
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
  methodConfigJson?: string | null;
  resultsJson?: string | null;
  computed: boolean;
  createdAt: string;
};

const cardTransition = { duration: 0.18, ease: "easeOut" };

function getRPNColor(rpn: number) {
  if (rpn <= 1) return "#00FF00";
  if (rpn <= 250) {
    const t = (rpn - 1) / 249;
    const r = Math.round(0 + (255 - 0) * t);
    const g = Math.round(255 + (69 - 255) * t);
    const b = 0;
    return `rgb(${r}, ${g}, ${b})`;
  } else {
    const t = Math.min((rpn - 250) / 750, 1);
    const r = 255;
    const g = Math.round(69 + (0 - 69) * t);
    const b = 0;
    return `rgb(${r}, ${g}, ${b})`;
  }
}

export default function Home() {
  // ============ CRITICAL: Animation & View State ============
  // showAnimation: ALWAYS true on initial load - no localStorage persistence
  // showHero: Becomes true after animation completes
  // The landing page (animation + hero) is ALWAYS the entry point
  const [showAnimation, setShowAnimation] = useState(true);
  const [showHero, setShowHero] = useState(false);
  
  const handleAnimationComplete = () => {
    setShowAnimation(false);
    setShowHero(true);
  };
  
  // ============ Form State ============
  const [name, setName] = useState("");
  const [method, setMethod] = useState<MethodKey>("RPN");
  const [occurrence, setOccurrence] = useState(5);
  const [severity, setSeverity] = useState(5);
  const [detection, setDetection] = useState(5);

  // Method-specific inputs
  const [topsisWeights, setTopsisWeights] = useState<{ wO: number; wS: number; wD: number } | null>(
    null
  );
  const [ahpPairwise, setAHPPairwise] = useState<{
    s_vs_o: number;
    s_vs_d: number;
    o_vs_d: number;
  } | null>(null);
  const [vikorConfig, setVikorConfig] = useState<any>(null);

  // Current analysis ID (for expert evaluations)
  const [currentAnalysisId, setCurrentAnalysisId] = useState<string>("");

  // PF-VIKOR advanced settings
  const [advancedPFVIKOR, setAdvancedPFVIKOR] = useState({
    useAdvanced: false,
    v: 0.5,
    pec_weight: [0.3641, 0.3369, 0.2989] as [number, number, number],
    expert_weight: [0.66, 0.34],
    expert_evaluations: [] as any[][],
  });

  // Debug: Log vikorConfig changes
  useEffect(() => {
    console.log("vikorConfig updated:", vikorConfig);
  }, [vikorConfig]);

  // UI state
  const [isSaving, setIsSaving] = useState(false);
  const [isBatchLoading, setIsBatchLoading] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [list, setList] = useState<RiskAnalysis[]>([]);
  const [isListLoading, setIsListLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Selection state
  const [singleSelectedId, setSingleSelectedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showCompare, setShowCompare] = useState(false);
  const [detailData, setDetailData] = useState<DetailData | null>(null);
  const [compareItems, setCompareItems] = useState<DetailData[]>([]);

  const occTerm = useMemo(() => toLinguistic7(Math.round(occurrence)), [occurrence]);
  const sevTerm = useMemo(() => toLinguistic7(Math.round(severity)), [severity]);
  const detTerm = useMemo(() => toLinguistic7(Math.round(detection)), [detection]);
  const rpn = useMemo(() => Math.round(occurrence) * Math.round(severity) * Math.round(detection), [occurrence, severity, detection]);

  const filteredList = useMemo(() => {
    return list.filter((item) => {
      const matchesMethod = item.method === method;
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesMethod && matchesSearch;
    });
  }, [list, method, searchQuery]);

  // Initialize expert_evaluations when selectedIds changes (PF-VIKOR comparison mode)
  // Uses stored integer values from selected records and converts to linguistic terms
  useEffect(() => {
    const expertCount = advancedPFVIKOR.expert_weight.length;
    if (expertCount === 0) return;
    if (selectedIds.size < 2) {
      // Reset expert evaluations when less than 2 selected
      if (advancedPFVIKOR.expert_evaluations.length > 0) {
        setAdvancedPFVIKOR({ ...advancedPFVIKOR, expert_evaluations: [] });
      }
      return;
    }

    // Get selected risks with their stored O/S/D values (ONLY selected, no new record)
    const selectedRisks = list.filter(r => selectedIds.has(r.id));
    if (selectedRisks.length < 2) return;
    
    const riskData = selectedRisks.map(r => ({
      hazard_id: r.name,
      occ: r.occurrence,
      sev: r.severity,
      det: r.detection
    }));

    // Check if already populated with same hazards
    const existingIds = advancedPFVIKOR.expert_evaluations[0]?.map(e => e.hazard_id) || [];
    const newIds = riskData.map(r => r.hazard_id);
    const isSame = newIds.length === existingIds.length && newIds.every(id => existingIds.includes(id));
    if (isSame && advancedPFVIKOR.expert_evaluations.length === expertCount) return;

    // Create expert evaluations with linguistic defaults from stored integers
    const newExperts = Array.from({ length: expertCount }, () =>
      riskData.map((risk) => ({
        hazard_id: risk.hazard_id,
        occurrence: toLinguistic7(risk.occ),
        severity: toLinguistic7(risk.sev),
        detection: toLinguistic7(risk.det),
      }))
    );
    setAdvancedPFVIKOR({ ...advancedPFVIKOR, expert_evaluations: newExperts });
  }, [advancedPFVIKOR.expert_weight.length, selectedIds.size, list]);

  const loadList = async () => {
    setIsListLoading(true);
    try {
      const res = await fetch("/api/analyses");
      if (!res.ok) throw new Error("Liste alınamadı");
      const data = await res.json();
      setList(data.data || []);
    } catch (e: any) {
      setSaveError(e?.message || "Liste alınamadı");
    } finally {
      setIsListLoading(false);
    }
  };

  const loadDetail = async (id: string) => {
    if (!id) return;
    try {
      const res = await fetch(`/api/analyses/${id}`);
      if (!res.ok) throw new Error("Kayıt getirilemedi");
      const data = await res.json();
      const record = data.data;
      setDetailData({
        id: record.id,
        name: record.name,
        method: record.method,
        occurrence: record.occurrence,
        severity: record.severity,
        detection: record.detection,
        rpn: record.rpn,
        occ_term: record.occ_term,
        sev_term: record.sev_term,
        det_term: record.det_term,
        resultsJson: record.resultsJson,
        createdAt: record.createdAt,
      });
    } catch (e: any) {
      setSaveError(e?.message || "Kayıt getirilemedi");
    }
  };

  const handleSaveAndCompute = async () => {
    setSaveError("");
    setSaveMessage("");

    if (!name.trim()) {
      setSaveError("Kayıt adı gerekli");
      return;
    }

    // Method-specific validation
    if (method === "TOPSIS" && !topsisWeights) {
      setSaveError("TOPSIS için kriter ağırlıkları gerekli");
      return;
    }

    if (method === "AHP" && !ahpPairwise) {
      setSaveError("AHP için pairwise comparison gerekli");
      return;
    }

    setIsSaving(true);

    try {
      // Build methodConfig
      let methodConfig: any = null;
      if (method === "TOPSIS") {
        methodConfig = topsisWeights;
      } else if (method === "AHP") {
        methodConfig = ahpPairwise;
      } else if (method === "PF_VIKOR") {
        if (advancedPFVIKOR.expert_evaluations.length > 0) {
          methodConfig = {
            v: advancedPFVIKOR.v,
            pec_weight: advancedPFVIKOR.pec_weight,
            expert_weight: advancedPFVIKOR.expert_weight,
            expert_evaluations: advancedPFVIKOR.expert_evaluations,
          };
        } else {
          methodConfig = undefined;
        }
      }

      const payload = {
        name: name.trim(),
        method,
        occurrence: Math.round(occurrence),
        severity: Math.round(severity),
        detection: Math.round(detection),
        methodConfig,
      };

      const res = await fetch("/api/risk/save-and-compute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          throw new Error("Bu isimde bir kayıt zaten mevcut. Lütfen farklı bir isim kullanın.");
        }
        throw new Error(data.error || "Kayıt başarısız");
      }

      setSaveMessage(data.message || "Kayıt başarıyla kaydedildi ve hesaplandı!");

      // Get the ID of the saved analysis
      const savedId = data.analysisId || data.id;
      
      // Set currentAnalysisId for future expert evaluations
      if (savedId) {
        setCurrentAnalysisId(savedId);
      }

      // Save expert evaluations if PF_VIKOR
      if (method === "PF_VIKOR" && advancedPFVIKOR.expert_evaluations.length > 0 && savedId) {
        try {
          await fetch("/api/expert-evaluations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              riskAnalysisId: savedId,
              experts: advancedPFVIKOR.expert_evaluations,
            }),
          });
        } catch (err) {
          console.error("Failed to save expert evaluations:", err);
        }
      }

      // Save AHP comparisons if AHP
      if (method === "AHP" && ahpPairwise && savedId) {
        try {
          // Convert ahpPairwise object to comparisons array
          const comparisons = [
            {
              criterionI: "O",
              criterionJ: "S",
              score: (ahpPairwise as any)?.s_vs_o || 1
            },
            {
              criterionI: "O",
              criterionJ: "D",
              score: (ahpPairwise as any)?.o_vs_d || 1
            },
            {
              criterionI: "S",
              criterionJ: "D",
              score: (ahpPairwise as any)?.s_vs_d || 1
            }
          ];
          
          await fetch("/api/ahp-comparisons", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              riskAnalysisId: savedId,
              comparisons,
            }),
          });
        } catch (err) {
          console.error("Failed to save AHP comparisons:", err);
        }
      }

      // Save scroll position
      const currentScrollY = window.scrollY;
      
      // Disable scrolling
      document.body.style.overflow = "hidden";

      // Reset form inputs ONLY (keep UI state)
      setName("");
      setOccurrence(5);
      setSeverity(5);
      setDetection(5);
      setTopsisWeights(null);
      setAHPPairwise(null);
      setVikorConfig(null);

      // Fetch fresh data from server
      await loadList();

      // Restore scroll position
      window.scrollTo(0, currentScrollY);
      setTimeout(() => {
        document.body.style.overflow = "auto";
        window.scrollTo(0, currentScrollY);
      }, 50);
      
      setTimeout(() => {
        window.scrollTo(0, currentScrollY);
      }, 200);
    } catch (e: any) {
      document.body.style.overflow = "auto";
      setSaveError(e?.message || "Kayıt başarısız");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setName("");
    setOccurrence(5);
    setSeverity(5);
    setDetection(5);
    setMethod("RPN");
    setTopsisWeights(null);
    setAHPPairwise(null);
    setVikorConfig(null);
    setSaveMessage("");
    setSaveError("");
  };

  useEffect(() => {
    loadList();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/analyses/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Silme işlemi başarısız");
      if (singleSelectedId === id) {
        setSingleSelectedId(null);
        setDetailData(null);
      }
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      await loadList();
    } catch (e: any) {
      setSaveError(e.message);
    }
  };

  // Multi-select handlers
  const handleCardClick = (id: string) => {
    if (showCompare) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
    }
    // Don't automatically open detail panel - let user click to view
  };

  const handleCompare = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length < 2) {
      setSaveError("En az 2 kayıt seçmelisiniz");
      return;
    }

    const fetchItems = ids.map(async (id) => {
      const res = await fetch(`/api/analyses/${id}`);
      if (!res.ok) return null;
      const data = await res.json();
      const record = data.data;
      return {
        id: record.id,
        name: record.name,
        method: record.method,
        occurrence: record.occurrence,
        severity: record.severity,
        detection: record.detection,
        rpn: record.rpn,
        occ_term: record.occ_term,
        sev_term: record.sev_term,
        det_term: record.det_term,
        resultsJson: record.resultsJson,
        createdAt: record.createdAt,
      } as DetailData;
    });

    const items = (await Promise.all(fetchItems)).filter((i): i is DetailData => i !== null);

    const methods = new Set(items.map(i => i.method));
    if (methods.size > 1) {
      setSaveError("Farklı metodlu kayıtları karşılaştıramazsınız.");
      return;
    }

    setCompareItems(items);
    setShowCompare(true);
  };

  const handleComputeBatch = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length < 2) {
      setSaveError("En az 2 kayıt seçmelisiniz");
      return;
    }

    setIsBatchLoading(true);
    setSaveError("");
    setSaveMessage("");

    try {
      const res = await fetch("/api/risk/batch-compute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Batch hesaplama hatası");

      setSaveMessage("Tüm seçili kayıtlar PF-VIKOR ile analiz edildi!");
      await loadList(); // Listeyi yenile (badge'ler güncellensin)
      
      // Otomatik olarak karşılaştırma panelini aç/güncelle
      await handleCompare();
    } catch (e: any) {
      setSaveError(e.message);
    } finally {
      setIsBatchLoading(false);
    }
  };

  const methodInfo: Record<MethodKey, { title: string; desc: string; howTo: string; steps: string[]; accent: string }> = {
    RPN: {
      title: "Risk Priority Number (RPN)",
      desc: "Hata Turu ve Etkileri Analizi'nde (FMEA) kullanilan hizli ve sayisal bir onceliklendirme yontemidir. Ilk tarama ve acil risk tespiti icin idealdir.",
      howTo: "Olasilik, Siddet ve Tespit Edilebilirlik degerlerini (1-10) carparak anlik risk skorunuzu gorun.",
      steps: ["Kayit adini tanimlayin", "O, S, D sliderlarini kullanarak verileri girin", "Hesaplanan RPN skorunu aninda goruntuleyin"],
      accent: "var(--accent-purple)"
    },
    PF_VIKOR: {
      title: "PF-VIKOR (Bulanik Uzlasik Karar Verme)",
      desc: "Belirsizligin yuksek oldugu durumlarda birden fazla uzmanin goruslerini birlestirerek, celisen kriterler arasinda en 'ideal uzlasik cozumu' bulur.",
      howTo: "En az 2 kayit secin, uzman agirliklarini belirleyin ve her risk icin uzmanlarin dilsel degerlerini girin. Sistem, ideal cozume en yakin olani belirler.",
      steps: ["Listeden en az 2 kayit secin", "Uzman degerlendirme panelini doldurun", "Q degerine gore ideal cozume yakinligi analiz edin"],
      accent: "#10b981"
    },
    TOPSIS: {
      title: "TOPSIS Analizi",
      desc: "Ideal ve anti-ideal cozume olan bagil mesafeye dayanan siralama yontemi. Cok kriterli karar vermede alternatifleri siralar.",
      howTo: "Kriter agirliklarini belirleyin, sistem ideal cozume yakinligi (Ci) hesaplayarak en iyi alternatifi belirler.",
      steps: ["Kriter agirliklarini belirleyin", "Risk parametrelerini girin", "Tercih degerine (Ci) gore siralamayi inceleyin"],
      accent: "#3b82f6"
    },
    AHP: {
      title: "Analitik Hiyerarsi Sureci (AHP)",
      desc: "Ikili karsilastirmalar yoluyla kriterlerin onem derecelerini belirleyen matematiksel yontem. Tutarlilik kontrolu ile guvenilir agirliklar uretir.",
      howTo: "Kriterleri ikili olarak karsilastirin (1-9 olcegi). Sistem tutarlilik oranini (CR) hesaplar ve uygun agirliklari belirler.",
      steps: ["Kriterleri ikili setler halinde karsilastirin", "Tutarlilik oranini (CR < 0.10) kontrol edin", "Hesaplanan agirliklari risk analizine uygulayin"],
      accent: "#f59e0b"
    }
  };

  return (
    <div style={{ 
      minHeight: "100vh", 
      fontFamily: "var(--font-inter), sans-serif",
      position: "relative"
    }}>
      {/* ANIMATION WRAPPER - Completely isolates animation from background */}
      {showAnimation && (
        <div style={{
          position: "fixed",
          inset: 0,
          zIndex: 99999,
          background: "linear-gradient(135deg, #1e0b36 0%, #0d061a 100%)",
          overflow: "hidden"
        }}>
          <HeroAnimation onComplete={handleAnimationComplete} />
        </div>
      )}

      {/* NAV BAR - Only show when animation/hero are not active */}
      {!showAnimation && !showHero && (
        <nav style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          background: "var(--nav-bg)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
          padding: "16px 40px",
          zIndex: 1000,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16
        }}>
        <button
          onClick={() => setShowHero(true)}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: 0,
            display: "flex",
            alignItems: "center",
            gap: 12,
            transition: "opacity 0.2s ease"
          }}
          onMouseOver={(e) => (e.currentTarget.style.opacity = "0.7")}
          onMouseOut={(e) => (e.currentTarget.style.opacity = "1")}
          title="Anasayfaya dön"
        >
          <div style={{
            width: 40,
            height: 40,
            background: "linear-gradient(135deg, var(--accent-purple), var(--accent-pink))",
            borderRadius: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
            fontWeight: 900
          }}>R</div>
          <span style={{ fontSize: 18, fontWeight: 800, color: "#f8fafc" }}>DeRisk</span>
        </button>

        <div className="glass-card" style={{ padding: "6px", display: "flex", gap: 4, borderRadius: 16, background: "rgba(255,255,255,0.03)" }}>
          {(["RPN", "PF_VIKOR", "TOPSIS", "AHP"] as MethodKey[]).map((m) => (
            <button
              key={m}
              onClick={() => setMethod(m)}
              style={{
                padding: "10px 24px",
                borderRadius: 12,
                border: "none",
                background: method === m ? "linear-gradient(135deg, var(--accent-purple), #4f46e5)" : "transparent",
                color: method === m ? "#fff" : "#94a3b8",
                fontSize: 12,
                fontWeight: 800,
                cursor: "pointer",
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                boxShadow: method === m ? "0 4px 15px rgba(139, 92, 246, 0.3)" : "none",
                position: "relative",
                overflow: "hidden"
              }}
            >
              {method === m && (
                 <motion.div
                   layoutId="liquid-glow"
                   style={{
                     position: "absolute",
                     inset: 0,
                     background: "linear-gradient(135deg, rgba(255,255,255,0.2), transparent)",
                     zIndex: 0
                   }}
                 />
              )}
              <span style={{ position: "relative", zIndex: 1 }}>{m.replace("_", "-")}</span>
            </button>
          ))}
        </div>
        </nav>
      )}

      {/* HERO SECTION - Static landing page after animation */}
      {showHero && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: "fixed",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(236, 72, 153, 0.1) 100%)",
            zIndex: 50,
            overflow: "hidden"
          }}
        >
            <div style={{
              position: "absolute",
              inset: 0,
              background: "url('data:image/svg+xml,%3Csvg width=\"60\" height=\"60\" viewBox=\"0 0 60 60\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cg fill=\"none\" fill-rule=\"evenodd\"%3E%3Cg fill=\"%23ffffff\" fill-opacity=\"0.03\"%3E%3Cpath d=\"M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\"%3E%3C/path%3E%3C/g%3E%3C/g%3E%3C/svg%3E')",
              opacity: 0.3
            }}></div>

            <div style={{ position: "relative", zIndex: 1, textAlign: "center", maxWidth: 800, padding: "0 40px" }}>
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <h1 style={{
                  fontSize: "clamp(60px, 12vw, 120px)",
                  fontWeight: 900,
                  margin: "0 0 30px 0",
                  lineHeight: 1.1,
                  letterSpacing: "-0.02em"
                }}>
                  <span style={{ color: "#f8fafc" }}>DE</span>
                  <span
                    style={{
                      background: "linear-gradient(135deg, var(--accent-purple), var(--accent-pink))",
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      backgroundClip: "text"
                    }}
                  >
                    RİSK
                  </span>
                </h1>
                <p style={{
                  fontSize: 18,
                  color: "#94a3b8",
                  marginBottom: 40,
                  lineHeight: 1.6,
                  letterSpacing: "0.5px"
                }}>
                  Çok Kriterli Karar Verme Yöntemleri ile Risk Analizi
                </p>
                <div style={{ display: "flex", gap: 16, justifyContent: "center" }}>
                  <button
                    onClick={() => {
                      setShowHero(false);
                    }}
                    style={{
                      padding: "16px 40px",
                      fontSize: 16,
                      fontWeight: 800,
                      background: "linear-gradient(135deg, var(--accent-purple), #4f46e5)",
                      color: "#fff",
                      border: "none",
                      borderRadius: 12,
                      cursor: "pointer",
                      boxShadow: "0 8px 30px rgba(139, 92, 246, 0.4)",
                      transition: "all 0.3s ease",
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.transform = "translateY(-2px)")}
                    onMouseOut={(e) => (e.currentTarget.style.transform = "translateY(0)")}
                  >
                    Analiz Başlat
                  </button>
                </div>
              </motion.div>
            </div>
          </motion.div>
      )}

      {/* MAIN ANALYSIS CONTENT - Only show after user clicks "Analyze" button (when neither animation nor hero active) */}
      {!showAnimation && !showHero && (
      <div style={{ 
        padding: "60px 40px",
        maxWidth: 1600, 
        margin: "0 auto"
      }}>

        {/* Global Search */}
        <div style={{ marginBottom: 32 }}>
           <div style={{ position: "relative" }}>
             <span style={{ position: "absolute", left: 18, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}>🔍</span>
             <input 
               type="text"
               placeholder={`${method.replace("_", "-")} kayıtlarında ara...`}
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
               className="glass-pane"
               style={{ 
                 width: "100%", 
                 fontSize: 14, 
                 padding: "18px 18px 18px 50px",
                 border: "1px solid rgba(255,255,255,0.1)",
                 background: "var(--glass-bg)",
                 borderRadius: "20px",
                 color: "#fff",
                 backdropFilter: "blur(24px)",
                 outline: "none",
                 transition: "all 0.3s"
               }}
             />
           </div>
        </div>

        <div style={{ display: "flex", gap: 32, flexWrap: "wrap", alignItems: "flex-start" }}>
          {/* LEFT: Workspace */}
          <div style={{ flex: "1 1 600px" }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={method}
                initial={{ opacity: 0, x: -20, filter: "blur(10px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, x: 20, filter: "blur(10px)" }}
                transition={{ duration: 0.3, ease: "circOut" }}
                className="glass-pane"
                style={{
                  padding: "40px",
                  borderRadius: 32,
                  background: "var(--glass-bg)",
                  border: "1px solid var(--glass-border)",
                  backdropFilter: "blur(20px)"
                }}
              >
                {/* Method Education Block */}
                <div style={{ 
                  background: `linear-gradient(135deg, ${methodInfo[method].accent}15, transparent)`, 
                  border: `1px solid ${methodInfo[method].accent}30`,
                  padding: "24px",
                  borderRadius: 20,
                  marginBottom: 40,
                  position: "relative",
                  overflow: "hidden"
                }}>
                  <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                    <div style={{ 
                      width: 48, 
                      height: 48, 
                      borderRadius: 14, 
                      background: methodInfo[method].accent, 
                      display: "flex", 
                      alignItems: "center", 
                      justifyContent: "center",
                      color: "#fff",
                      fontSize: 20,
                      boxShadow: `0 8px 20px ${methodInfo[method].accent}40`
                    }}>
                      {method === "RPN" ? "📉" : method === "PF_VIKOR" ? "🧠" : method === "TOPSIS" ? "⚖️" : "🕸️"}
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ margin: 0, fontSize: 18, color: "#f8fafc", fontWeight: 800 }}>{methodInfo[method].title}</h3>
                      <p style={{ margin: "8px 0 0 0", fontSize: 12, color: "#94a3b8", lineHeight: 1.6 }}>{methodInfo[method].desc}</p>
                      <div style={{ 
                        marginTop: 12, 
                        padding: "10px 14px", 
                        background: "rgba(255,255,255,0.03)", 
                        borderRadius: 10,
                        borderLeft: `3px solid ${methodInfo[method].accent}`
                      }}>
                        <div style={{ fontSize: 10, fontWeight: 800, color: methodInfo[method].accent, marginBottom: 4 }}>NASIL KULLANILIR?</div>
                        <div style={{ fontSize: 11, color: "#cbd5e1", lineHeight: 1.5 }}>{methodInfo[method].howTo}</div>
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: 20, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
                    {methodInfo[method].steps.map((step, idx) => (
                      <div key={idx} style={{ 
                        padding: "12px", 
                        background: "rgba(255,255,255,0.02)", 
                        borderRadius: 10,
                        border: "1px solid rgba(255,255,255,0.05)"
                      }}>
                        <div style={{ 
                          fontSize: 10, 
                          fontWeight: 800, 
                          color: methodInfo[method].accent, 
                          textTransform: "uppercase", 
                          marginBottom: 6,
                          display: "flex",
                          alignItems: "center",
                          gap: 6
                        }}>
                          <span style={{ 
                            width: 18, 
                            height: 18, 
                            borderRadius: 6, 
                            background: `${methodInfo[method].accent}20`, 
                            display: "flex", 
                            alignItems: "center", 
                            justifyContent: "center",
                            fontSize: 10
                          }}>{idx + 1}</span>
                          Adim {idx + 1}
                        </div>
                        <div style={{ fontSize: 11, color: "#cbd5e1", lineHeight: 1.4 }}>{step}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div id="analysis-form" style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
                  <span style={{ fontSize: 24, filter: "drop-shadow(0 0 10px rgba(139, 92, 246, 0.5))" }}>🚀</span>
                  <h2 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: "#f8fafc", letterSpacing: "-0.02em" }}>Analizi Yapılandır</h2>
                </div>
                
                {/* Kayıt Adı */}
                <div style={{ marginBottom: 32 }}>
                  <label style={{ display: "block", fontSize: 10, fontWeight: 800, marginBottom: 12, color: "var(--accent-purple)", textTransform: "uppercase", letterSpacing: "0.15em" }}>Kayıt Referans Adı</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Örn: Kritik Sunucu Kesintisi"
                    style={{ 
                      width: "100%", 
                      background: "rgba(255,255,255,0.03)", 
                      borderRadius: "14px", 
                      border: "1px solid rgba(255,255,255,0.08)", 
                      padding: "16px 20px", 
                      color: "#fff",
                      fontSize: 14,
                      outline: "none",
                      transition: "all 0.3s"
                    }}
                    onFocus={(e) => e.target.style.borderColor = "var(--accent-purple)"}
                    onBlur={(e) => e.target.style.borderColor = "rgba(255,255,255,0.08)"}
                  />
                </div>

                {/* Common Inputs for all methods */}
                <div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
                    <SliderField
                      label="Olasılık (O)"
                      value={occurrence}
                      onValueChange={setOccurrence}
                      term={occTerm}
                      color="var(--accent-purple)"
                    />
                    <SliderField
                      label="Şiddet (S)"
                      value={severity}
                      onValueChange={setSeverity}
                      term={sevTerm}
                      color="var(--accent-pink)"
                    />
                    <SliderField
                      label="Saptanabilirlik (D)"
                      value={detection}
                      onValueChange={setDetection}
                      term={detTerm}
                      color="#38bdf8"
                    />
                  </div>

                  {/* RPN Display specific to RPN tab or as summary */}
                  {(method === "RPN" || method === "PF_VIKOR") && (
                    <div
                      className="glass-card"
                      style={{
                        marginTop: 32,
                        padding: "32px",
                        borderRadius: 24,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 16,
                        position: "relative",
                        overflow: "hidden",
                        background: "rgba(139, 92, 246, 0.03)",
                        border: "1px solid rgba(139, 92, 246, 0.1)"
                      }}
                    >
                      <div style={{ fontSize: 10, fontWeight: 900, color: getRPNColor(rpn), textTransform: "uppercase", letterSpacing: "0.3em", opacity: 0.8 }}>
                        Risk Öncelik Sayısı (RPN)
                      </div>
                      
                      <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
                        <span style={{ 
                          fontSize: 14, 
                          color: "#94a3b8", 
                          opacity: 0.6, 
                          fontFamily: "monospace",
                          letterSpacing: "0.1em"
                        }}>
                          {Math.round(occurrence)} × {Math.round(severity)} × {Math.round(detection)} =
                        </span>
                        <span style={{ 
                          fontSize: 64, 
                          fontWeight: 900, 
                          color: getRPNColor(rpn), 
                          fontFamily: "monospace", 
                          letterSpacing: "-0.05em",
                          textShadow: `0 0 30px ${getRPNColor(rpn)}40`
                        }}>
                          {rpn}
                        </span>
                      </div>

                      {rpn >= 250 && (
                        <motion.div 
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ repeat: Infinity, duration: 2 }}
                          style={{ 
                            fontSize: 11, 
                            fontWeight: 900, 
                            background: getRPNColor(rpn), 
                            color: "#fff", 
                            padding: "8px 20px", 
                            borderRadius: 10,
                            letterSpacing: "0.2em",
                            boxShadow: `0 4px 20px ${getRPNColor(rpn)}60`
                          }}
                        >
                          YÜKSEK RİSK SEVİYESİ
                        </motion.div>
                      )}
                    </div>
                  )}
                </div>

                {/* Method Specific Content */}
                {method === "TOPSIS" && <TOPSISWeightsInput onDataChange={setTopsisWeights} />}
                {method === "AHP" && <AHPWeightsInput onDataChange={setAHPPairwise} />}
                
                {/* Save Button - Always visible */}
                <div style={{ marginTop: 48, display: "flex", gap: 16 }}>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02, boxShadow: "0 0 30px rgba(139, 92, 246, 0.4)" }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleSaveAndCompute}
                    disabled={isSaving}
                    style={{
                      flex: 1,
                      padding: "20px",
                      background: isSaving ? "rgba(139, 92, 246, 0.5)" : "linear-gradient(135deg, var(--accent-purple), #4f46e5)",
                      border: "none",
                      borderRadius: 18,
                      color: "#fff",
                      fontWeight: 800,
                      fontSize: 15,
                      cursor: isSaving ? "not-allowed" : "pointer",
                      letterSpacing: "0.05em",
                      boxShadow: "0 10px 25px rgba(79, 70, 229, 0.3)",
                      opacity: isSaving ? 0.6 : 1
                    }}
                  >
                    {isSaving ? "HESAPLANIYOR..." : method === "PF_VIKOR" ? "RİSKİ KAYDET" : "ANALİZİ KAYDET VE ÇALIŞTIR"}
                  </motion.button>
                  
                  <button
                    onClick={handleReset}
                    className="glass-card"
                    style={{
                      padding: "20px 28px",
                      borderRadius: 18,
                      color: "#fff",
                      cursor: "pointer",
                      border: "1px solid rgba(255,255,255,0.1)",
                      background: "rgba(255,255,255,0.03)",
                      fontSize: 18
                    }}
                  >
                    🗑️
                  </button>
                </div>

                {/* PF-VIKOR Comparative Analysis Section */}
                {method === "PF_VIKOR" && (
                  <div 
                    style={{ 
                      marginTop: 32,
                      padding: "32px",
                      background: "rgba(16, 185, 129, 0.05)",
                      borderRadius: 24,
                      border: "1px solid rgba(16, 185, 129, 0.2)"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                      <span style={{ fontSize: 24 }}>📊</span>
                      <h3 style={{ fontSize: 18, fontWeight: 800, color: "#10b981", margin: 0 }}>
                        Karşılaştırmalı PF-VIKOR Analizi
                      </h3>
                    </div>
                    
                    {selectedIds.size < 2 ? (
                      <div style={{ 
                        padding: "32px", 
                        textAlign: "center", 
                        fontSize: 14, 
                        color: "#94a3b8", 
                        background: "rgba(255,255,255,0.02)", 
                        borderRadius: 20,
                        border: "1px dashed rgba(255,255,255,0.1)",
                        lineHeight: 1.8
                      }}>
                        <div style={{ fontSize: 32, marginBottom: 16 }}>🔍</div>
                        Karşılaştırmalı analiz için sağdaki liste üzerinden <br/>
                        <strong style={{ color: "#10b981", fontSize: 16 }}>en az 2 kayıt</strong> seçmelisiniz.
                      </div>
                    ) : (
                      <PFVikorAdvancedSettings
                        v={advancedPFVIKOR.v}
                        pecWeight={advancedPFVIKOR.pec_weight}
                        expertWeight={advancedPFVIKOR.expert_weight}
                        onVChange={(v: number) => setAdvancedPFVIKOR({ ...advancedPFVIKOR, v })}
                        onPecWeightChange={(pec_weight) => setAdvancedPFVIKOR({ ...advancedPFVIKOR, pec_weight })}
                        onExpertWeightChange={(expert_weight) => setAdvancedPFVIKOR({ ...advancedPFVIKOR, expert_weight })}
                        expertCount={advancedPFVIKOR.expert_weight.length}
                        experts={advancedPFVIKOR.expert_evaluations}
                        onExpertsChange={(expert_evaluations) => setAdvancedPFVIKOR({ ...advancedPFVIKOR, expert_evaluations })}
                        riskNames={list.filter(r => selectedIds.has(r.id)).map(r => r.name)}
                        hazardIds={list.filter(r => selectedIds.has(r.id)).map(r => r.id)}
                        riskData={list.filter(r => selectedIds.has(r.id)).map(r => ({
                          hazard_id: r.id.toString(),
                          occ: r.occurrence,
                          sev: r.severity,
                          det: r.detection
                        }))}
                        onAutoFillExperts={() => {
                          const newExp = advancedPFVIKOR.expert_evaluations.map(expList => 
                            expList.map(item => ({
                              ...item,
                              occurrence: "M",
                              severity: "M",
                              detection: "M"
                            }))
                          );
                          setAdvancedPFVIKOR({ ...advancedPFVIKOR, expert_evaluations: newExp });
                        }}
                        riskAnalysisId={currentAnalysisId}
                        onViewDetail={(id) => {
                          // Detay açılacak analiz'i set et
                          loadDetail(id);
                          setSingleSelectedId(id);
                        }}
                        onExpertSubmit={async (experts) => {
                          // Eğer daha önce bir analiz kaydetmişse, verileri direkt gönder
                          // Ancak henüz kaydetmediyse hata ver
                          if (
                            method === "PF_VIKOR" &&
                            advancedPFVIKOR.expert_evaluations.length > 0
                          ) {
                            try {
                              // Henüz bir analiz yoksa, verileri anında gönderemeyiz
                              // Kullanıcı önce "ANALİZİ KAYDET VE ÇALIŞTIR"a basmalı
                              // Ama şu an state'e kaydettik
                              setAdvancedPFVIKOR({
                                ...advancedPFVIKOR,
                                expert_evaluations: experts,
                              });
                              console.log("✓ Uzman görüşleri başarıyla kaydedildi:", experts);
                            } catch (err) {
                              console.error("Expert submit error:", err);
                              throw err;
                            }
                          }
                          return Promise.resolve();
                        }}
                      />
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* RIGHT: List */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-pane"
            style={{ 
              flex: "1 1 500px",
              padding: "40px",
              borderRadius: 32,
              background: "var(--glass-bg)",
              border: "1px solid var(--glass-border)",
              backdropFilter: "blur(20px)"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 24 }}>📊</span>
                <h2 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: "#f8fafc" }}>
                  Kayıtlar <span style={{ opacity: 0.4, fontSize: 18 }}>({filteredList.length})</span>
                </h2>
              </div>
            </div>
            
            <div id="analysis-list">
              <AnalysisList
                items={filteredList}
                isLoading={isListLoading}
                selectedIds={selectedIds}
                singleSelectedId={singleSelectedId}
                onToggleCheck={(id) => {
                  setSelectedIds((prev) => {
                    const next = new Set(prev);
                    if (next.has(id)) {
                      next.delete(id);
                    } else {
                      next.add(id);
                    }
                    
                    if (next.size !== 1) {
                      setDetailData(null);
                      setSingleSelectedId(null);
                    } else if (next.size === 1) {
                      const onlyId = Array.from(next)[0];
                      setSingleSelectedId(onlyId);
                      loadDetail(onlyId);
                    }
                    return next;
                  });
                }}
                onDelete={handleDelete}
                hasMultiSelection={true}
              />
            </div>
          </motion.div>
        </div>

        {/* Detail & Compare Panels */}
        <AnimatePresence>
          {detailData && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              style={{ marginTop: 40 }}
            >
              <AnalysisDetail data={detailData} onClose={() => setDetailData(null)} />
            </motion.div>
          )}

          {compareItems.length > 0 && showCompare && (
            <motion.div
              id="comparison-section"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              style={{ marginTop: 40 }}
            >
              <ComparePanel items={compareItems} onClose={() => {
                setShowCompare(false);
                setCompareItems([]);
              }} />
            </motion.div>
          )}
        </AnimatePresence>

        {selectedIds.size > 0 && (
          <ActionBar
            selectedCount={selectedIds.size}
            onCompare={handleCompare}
            onComputeBatch={handleComputeBatch}
            onClear={() => {
              setSelectedIds(new Set());
              setShowCompare(false);
              setCompareItems([]);
            }}
            isBatchLoading={isBatchLoading}
          />
        )}
      </div>
      )}
    </div>
  );
}
