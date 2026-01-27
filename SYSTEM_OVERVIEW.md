# DeRisk - Tedarikçi Risk Analiz Sistemi
## Kapsamlı Sistem Özeti

---

## 1. GENEL BAKIŞ

**DeRisk** = Pythagorean Fuzzy VIKOR metodolojisi kullanan **tedarikçi risk değerlendirme ve karşılaştırma platformu**

**Ana Amaç**: Şirketlerin tedarikçilerini VIKOR algoritması ile analiz ederek:
- Tüm tedarikçileri VIKOR skoruna göre sıralamak (Genel Analiz)
- Aynı sektördeki tedarikçiler arasında en optimali bulmak (Sektör Analizi)
- Kullanıcının ihtiyacına göre kişiselleştirilmiş tavsiyeleri sunmak

---

## 2. KULLANILAN TEKNOLOJİLER & ARAÇLAR

### Backend Stack
- **Framework**: Next.js 16.1.1 (Turbopack) + Node.js
- **Language**: TypeScript
- **API Routes**: `/api/vikor`, `/api/vikor/commentary`

### Frontend Stack
- **Framework**: React 18 + Next.js
- **Styling**: Tailwind CSS + Custom CSS (globals.css)
- **State Management**: React Hooks (useState)
- **UI Components**: Native HTML + Custom SVG Icons

### Algoritma & Matematiksel Yöntemler
- **VIKOR** (Vise Kriterijumska Optimizacija I Kompromisno Resenje)
- **Pythagorean Fuzzy Logic** (Bulanık Mantık)
- **Fuzzy Membership Values** (0-1 aralığında üyelik değerleri)

### AI Integration (Opsiyonel)
- Google Generative API (Gemini 1.5 Flash)
- OpenAI (GPT-4o Mini) - fallback

### Data Format
- **Input**: CSV (Comma-Separated Values)
- **Processing**: JSON
- **Output**: Türkçe tabloları + AI yorumları

---

## 3. KÖK KAVRAMLAR

### 3.1 VIKOR Algoritması
**Tanım**: Multi-criteria decision-making (MCDM) yöntemi, çeşitli kriterleri dengeli şekilde değerlendirip sırala

**DeRisk'te 3 Kriter**:
1. **O (Occurrence)** = Olasılık
   - Kaynağı: Gecikme Oranı (%)
   - Formula: Gecikme % → Linguistic term (VL/L/ML/M/MH/H/VH) → Score (0.1-0.9)
   
2. **S (Severity)** = Şiddet
   - Kaynağı: Kalite Onay Oranı (%) - inverted
   - Formula: (100 - Kalite%) → Linguistic term → Score
   
3. **D (Detection)** = Tespit Zorluğu
   - Kaynağı: Risk Notları + Gecikme+Kalite kombinasyonu
   - Formula: Keywords ("gizli", "kırık") + (Delay×0.6 + InverseQuality×0.4) → Score

### 3.2 Pythagorean Fuzzy Logic
**Tanım**: Her değeri "üyelik" (membership) ve "üyelik olmama" (non-membership) değerleri ile temsil eder

**Örnek**:
```
"L" (Low) = { membership: 0.25, non_membership: 0.75 }
```

**2 Expert Simulasyonu**:
- Expert 1: Standard değerler
- Expert 2: Slightly perturbed (±5-10%)
- Aggregate: Pythagorean mean

### 3.3 Q-Index (Risk Puanı)
**Formula**: Q = (O × 0.4) + (S × 0.35) + (D × 0.25)

**Aralık**: 0-1 (0=risk yok, 1=maksimum risk)

**Risk Seviyeleri**:
- **Kritik**: Q ≥ 0.65 (Red 🔴)
- **Yüksek**: Q ≥ 0.50 (Orange 🟠)
- **Orta**: Q ≥ 0.35 (Yellow 🟡)
- **Düşük**: Q ≥ 0.20 (Light Green 🟢)
- **Çok Düşük**: Q < 0.20 (Dark Green 🟢🟢)

---

## 4. SİSTEM AKIŞI

### 4.1 Veri İngestion (CSV Yükleme)

```
User seçer: CSV dosyası
    ↓
handleFile() çağrılır
    ↓
FileReader → Metin okuma
    ↓
parseCSV() → Satırlar 2D diziye dönüştürülür
    ↓
Auto-detect Kategori (ID'den):
  - "GEN" → "Yenilenebilir Enerji Üretimi"
  - "STO" → "Enerji Depolama Sistemleri"
  - "GRD" → "Akıllı Şebeke & İletim (GRID)"
    ↓
suppliers state set edilir ✓
```

### 4.2 VIKOR Analiz (Backend)

```
POST /api/vikor
Request: { suppliers: [...] }
    ↓
For each supplier:
  1. Parse Gecikme (%) → occurrenceTerm (VL-VH)
  2. Parse Kalite (%) → severityTerm (VL-VH)  
  3. Parse Risk Notları → detectionTerm (VL-VH)
    ↓
  4. Map terms to Fuzzy values:
     VL=0.1, L=0.25, ML=0.4, M=0.5, MH=0.6, H=0.75, VH=0.9
    ↓
  5. Simulate 2 experts + Pythagorean aggregation
    ↓
  6. Calculate Q-Index:
     Q = (O×0.4) + (S×0.35) + (D×0.25)
    ↓
  7. Determine riskLevel (Kritik/Yüksek/Orta/Düşük/ÇokDüşük)
    ↓
Results sorted by Q-Index (descending)
    ↓
Response: JSON { results: [...], markdown: "...", from: "vikor" }
```

### 4.3 AI Commentary (Opsiyonel)

```
POST /api/vikor/commentary
Request: { results: [...] }
    ↓
Try Google Generative API:
  - Prompt: "Supply chain analyst perspective..."
  - Generate Turkish summary
    ↓
If Google fails:
  Try OpenAI ChatGPT
    ↓
If OpenAI fails:
  Local fallback:
    - Count kritik/yüksek suppliers
    - Calc average Q-Index
    - Generate Turkish template
    ↓
Response: { commentary: "...", from: "google|openai|local" }
```

### 4.4 UI Rendering

#### Mode 1: Genel Analiz
```
State: analysisMode === "general"
    ↓
Tüm tedarikçiler Q-Index'e göre sıralı tablo:
  | Tedarikçi | Q-Index | Risk | O | S | D |
  |-----------|---------|------|---|---|---|
    ↓
AI Yorumu (commentary card) göster
```

#### Mode 2: Sektör Analizi
```
State: analysisMode === "sector"
User need: textarea'dan oku
    ↓
Group suppliers by Kategori
    ↓
For each sector:
  - Find best (min Q-Index)
  - Find worst (max Q-Index)
  - Calculate avg Q-Index
  - Display sector table
    ↓
Smart recommendation:
  If userNeed includes "teslimat" → Focus on delay rate
  If userNeed includes "kalite" → Focus on quality
  If userNeed includes "uzun" → Focus on stability
  ...etc
    ↓
💡 Recommendation card with user-specific advice
```

---

## 5. VERI AKIŞI (End-to-End)

```
┌─────────────────────────────────────────────────────────────┐
│                   USER INTERACTION                          │
└─────────────────────────────────────────────────────────────┘
                           ↓
                    CSV Yükle (Browse)
                           ↓
                 CSV Parse (parseCSV)
                           ↓
         ┌──────────────────┴──────────────────┐
         ↓                                      ↓
    Genel Analiz                         Sektör Analizi
    ("Analiz Et")                        (User Need input)
         ↓                                      ↓
   /api/vikor                          Auto-group by Kategori
   (VIKOR Calc)                                ↓
         ↓                            Find best per sector
   Q-Index results                    (Lowest Q-Index)
         ↓                                      ↓
   Display table                       Smart Recommendation
         ↓                                      ↓
   /api/vikor/commentary              💡 "Tavsiye: ..."
   (AI Optional)                               ↓
         ↓                            Risk metric breakdown
   Commentary Card
         ↓
   ✅ Complete Analysis
```

---

## 6. KÖŞELİ DOSYALAR & YAPISI

```
c:\risk-ui\
├── app/
│   ├── page.tsx (127 satır)
│   │   ├── CSV upload section
│   │   ├── Mode toggle (Genel/Sektör)
│   │   ├── SectorAnalysis component
│   │   ├── State management
│   │   └── API calls
│   ├── layout.tsx (Metadata: "DeRisk")
│   ├── globals.css (Styling + animations)
│   │   ├── .rounded-btn (gradient blue)
│   │   ├── .icon-btn (scale hover)
│   │   ├── .commentary-card (indigo)
│   │   ├── .supplier-markdown (purple)
│   │   ├── Animations (modal-fade-in, modal-slide-in, btn-pop)
│   │   └── .results-table (striped rows)
│   └── api/
│       └── vikor/
│           ├── route.ts (VIKOR calculation)
│           └── commentary/
│               └── route.ts (AI commentary)
├── ENERGY_SUPPLIERS.csv (9 suppliers, 3 categories)
├── SYSTEM_ANALYSIS.md (This file)
├── package.json
├── tsconfig.json
└── .env.local (empty - no API keys needed)
```

---

## 7. COMPONENT ARCHITECTURE

### Main Component: `Home()`
```tsx
State:
  - suppliers: Parsed CSV data
  - supplierAnalysis: VIKOR results
  - commentary: AI summary
  - analysisMode: "general" | "sector"
  - userNeed: Sector analysis purpose

Functions:
  - parseCSV(): String → Object[]
  - handleFile(): File → suppliers
  - analyzeSuppliers(): Trigger /api/vikor + commentary
  
Render:
  - CSV upload button
  - Mode toggle (📊 / 🏭)
  - Conditional: General or Sector view
```

### Sub-Component: `SectorAnalysis()`
```tsx
Props:
  - results: VIKOR data
  - suppliers: Raw CSV
  
State:
  - userNeed: Textarea input
  
Logic:
  - Group suppliers by Kategori
  - Calculate best/worst per sector
  - Generate smart recommendations
  
Output:
  - Category cards (☀️ / 🔋 / ⚡)
  - Best/Worst supplier highlights
  - Smart recommendation box
  - Full sector table
```

---

## 8. KEY FEATURES

✅ **CSV Upload**: Drag-drop or click to browse
✅ **Auto-Kategorization**: ID'den otomatik sektör detekti
✅ **VIKOR Scoring**: Pythagorean Fuzzy MCDM algoritması
✅ **Two Analysis Modes**: Genel & Sektör bazlı
✅ **AI Commentary**: Google/OpenAI/Local fallback
✅ **Smart Recommendations**: User need'e göre kişiselleştirilmiş
✅ **Rich UI**: Animated buttons, color-coded risks, emoji icons
✅ **Turkish Localization**: Tüm UI ve sonuçlar Türkçe
✅ **No Dependencies**: Google/OpenAI keys opsiyonel
✅ **Fast & Lean**: 127 satır main code, 1 API route

---

## 9. ÖRNEK İŞ AKIŞI

### Senaryo: Enerji şirketi, depolama tedarikçisi arıyor

```
1. ENERGY_SUPPLIERS.csv yükle
2. "Analiz Et" tıkla → VIKOR hesapla (2 saniye)
3. "Sektör Analizi" sekmesine tıkla
4. Amaç yaz: "Uzun vadeli istikrarlı ve güvenli depolama çözümü"
5. 🔋 Enerji Depolama Sistemleri bölümünü gör:
   
   ✓ En İyi: VoltPack Lityum (Q: 0.195) - Yeşil
   ⚠ En Riskli: Termal Tuz Depolama (Q: 0.383) - Kırmızı
   Ortalama: 0.289
   
   💡 Tavsiye: VoltPack Lityum
   Amacınız: Uzun vadeli istikrarlı ve güvenli depolama çözümü
   Stabil Q-Index profili ile uzun vadeli işbirliği için uygun
   bir partneridir. Batarya yönetim sistemi (BMS) entegrasyonu
   kusursuz ancak global lityum krizinden dolayı termin
   süreleri belirsiz.

6. Karar: VoltPack Lityum'u seç ✓
```

---

## 10. TEKNIK ÖZELLIKLER

| Aspect | Detail |
|--------|--------|
| **Dil** | TypeScript (React + Next.js) |
| **Algoritma** | VIKOR + Pythagorean Fuzzy Logic |
| **Kriterleri** | 3 (Gecikme, Kalite, Tespit Zorluğu) |
| **Experts Sayısı** | 2 (simulated) |
| **Fuzzy Scales** | 7-point (VL, L, ML, M, MH, H, VH) |
| **Q-Index Range** | 0.0 - 1.0 |
| **Risk Levels** | 5 (Çok Düşük, Düşük, Orta, Yüksek, Kritik) |
| **Categories** | Unlimited (auto-detected from ID) |
| **Max Suppliers** | Unlimited (tested with 9, scalable) |
| **Languages** | Turkish (all UI & output) |
| **Deploy** | Vercel, Fly.io, Node.js hosting |

---

## 11. GELECEKTİ GELİŞTİRMELER (Opsiyonel)

- [ ] CSV export (analysis results)
- [ ] Historical comparison (trend analysis)
- [ ] Custom VIKOR weights UI
- [ ] Multi-language support
- [ ] Database storage (PostgreSQL)
- [ ] User authentication
- [ ] Advanced filtering (by Q-Index range)
- [ ] Sensitivity analysis
- [ ] Risk dashboard/KPI metrics
- [ ] API key management UI

---

## 12. DEPLOYMENT

### Local Development
```bash
npm run dev
# http://localhost:3000
```

### Production
```bash
npm run build
npm start
# Vercel deployment
vercel deploy
```

### Environment Variables (Optional)
```
.env.local:
GOOGLE_API_KEY=xxx (for AI commentary)
OPENAI_API_KEY=xxx (for AI commentary)
```

---

## Özet

**DeRisk**, Pythagorean Fuzzy VIKOR metodolojisini kullanarak tedarikçi risk yönetimini otomatikleştiren, kullanıcı-dostu, hızlı ve güvenilir bir platform olarak tasarlanmıştır. CSV dosya formatını destekleyerek genel risk analizi ve sektöre özel karşılaştırma olanağı sunar. AI entegrasyonu (opsiyonel) ile Türkçe yorumlar ve kişiselleştirilmiş tavsiyeler sağlar.

**Tekil Sorumluluk İlkesi**: Her komponent (CSV parse, VIKOR calc, AI, UI) kendi görevini yapar, kurulsuz ve sade yapı ile kolay bakım ve genişletilebilirlik sağlanır.

🚀 **DeRisk - Tedarikçi Risk Yönetimini Basitleştir**
