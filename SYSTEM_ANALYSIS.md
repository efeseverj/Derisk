# DeRisk Sistem Analizi & Temizleme Raporu

## 1. MEVCUT SİSTEM AKIŞI

```
CSV Yükle → VIKOR Analizi → Q-Index Hesaplaması → Risk Seviyeleri
    ↓              ↓                ↓                    ↓
  parseCSV   /api/vikor      Fuzzy Logic          Renkli Badges
  (UI)       (Backend)       (FMEA+VIKOR)         (UI Tablo)
```

### Ana Akış:
1. **CSV Upload** → `handleFile()` → CSV parse + suppliers state
2. **Analiz Et Butonu** → `analyzeSuppliers()` → POST `/api/vikor`
3. **VIKOR Backend** (/api/vikor/route.ts):
   - Gecikme % → Occurrence (VL-VH)
   - Kalite % → Severity (VL-VH)  
   - Gecikme + Kalite → Detection (VL-VH)
   - 2 Expert simulasyonu + Pythagorean agregasyon
   - Q-Index = 0.4×O + 0.35×S + 0.25×D
   - Risk Level: Kritik(0.65+), Yüksek(0.5+), Orta(0.35+), Düşük(0.2+)
4. **UI Tablo** → Q-Index, Risk, O/S/D, S-Value, R-Value gösterimi

---

## 2. KULLANILMAYAN KOD (Silinebilir)

### A. Google Sheets Kısmı (TAMAMEN UNUSED)
- **File**: `app/api/sheets/route.ts` (92 satır)
- **State Variables**:
  - `sheetId` (useState line 8)
  - `sheetHistory` (useState line 9)
  - `result` (useState line 12)
  - `payload` (useState line 11)
  - `isRunning` (useState line 14)
  - `commentary` (useState line 15)
  - `isCommenting` (useState line 16)
- **Functions**:
  - `loadFromSheets()` (lines 23-45)
  - `useEffect` for localStorage (lines 93-101)
- **UI Code**:
  - Sheets section removed ✓ (already cleaned)
  - But variables still declared

### B. Old API Routes (UNUSED)
- **`/api/assess`** - External API proxy (risk-assesment.fly.dev)
  - Never called in current UI
  - `result` state never used
  
- **`/api/ai/suppliers`** - Old fuzzy scoring
  - Replaced by `/api/vikor`
  - File can be deleted

### C. Type Definitions (OBSOLETE)
- `type ResultRow` (line 4) - For Google Sheets, unused
- `type ApiResult` (line 5) - Unused

---

## 3. TEMİZLİK ÖNERİSİ

### ADIM 1: app/page.tsx - Unused State'leri Sil
```tsx
// KALDIRI:
const [sheetId, setSheetId] = useState("");
const [sheetHistory, setSheetHistory] = useState<string[]>([]);
const [payload, setPayload] = useState<any>(null);
const [result, setResult] = useState<ApiResult | null>(null);
const [isRunning, setIsRunning] = useState(false);
const [commentary, setCommentary] = useState<string | null>(null);
const [isCommenting, setIsCommenting] = useState(false);

// KALDIRI:
const loadFromSheets = async () => { ... }

// KALDIRI:
useEffect(() => { ... }) // localStorage sheeet history

// KALDIRI:
type ResultRow = ...
type ApiResult = ...
```

### ADIM 2: Unused API Routes
- Delete: `/api/sheets/route.ts`
- Delete: `/api/ai/route.ts` (for risk commentary)
- Delete: `/api/ai/suppliers/route.ts` (old fuzzy)
- Delete: `/api/assess/route.ts` (external proxy)
- **Keep**: `/api/vikor/route.ts` (current)

### ADIM 3: Unused Functions in page.tsx
- Remove: `runAssess()` - calls /api/assess
- Remove: Payload modal (unless you want to keep for debugging)
- Remove: showPayloadModal state

---

## 4. KİMLİKLER & SORUMLULUKLAR

### ✓ ÇALIŞAN (Keep)
| Component | Role | Status |
|-----------|------|--------|
| CSV Upload | Main input | Active |
| /api/vikor | Risk calculation (VIKOR+Pythagorean Fuzzy) | Active |
| VIKOR Table | Results display | Active |
| Risk Badge | Visual severity indicator | Active |
| Modal Analytics | (Optional - for advanced users) | Can remove |

### ✗ ÖLMÜŞ (Remove)
| Component | Why | Recommendation |
|-----------|-----|-----------------|
| Google Sheets API | CSV replaced it | Delete /api/sheets |
| Old Fuzzy Scoring | VIKOR replaced it | Delete /api/ai/suppliers |
| Risk Commentary AI | Not visible/used in UI | Delete /api/ai |
| External Assessment API | Proxy to fly.dev, unused | Delete /api/assess |
| Sheet ID History | No sheets input anymore | Remove localStorage logic |

---

## 5. AFTER CLEANUP ARCHITECTURE

```
DeRisk (Cleaned)
├── app/
│   ├── page.tsx (Supplier CSV input & VIKOR analysis only)
│   ├── layout.tsx (Metadata)
│   ├── globals.css (Styling + animations)
│   └── api/
│       └── vikor/
│           └── route.ts (VIKOR + Pythagorean Fuzzy calculation)
├── package.json
├── tsconfig.json
└── .env.local (GOOGLE_API_KEY, OPENAI_API_KEY - optional now)
```

---

## 6. CURRENT LOGIC (VIKOR)

### Input:
```csv
Tedarikçi Adı | Gecikme Oranı (%) | Kalite Onay Oranı (%) | Risk Notları / Operasyonel Durum
ModaStil      | 18.0              | 88.0                  | Sezon yoğunluğunda termin...
```

### Calculation:
```
1. Gecikme 18% → Occurrence = L (0.25)
2. Kalite 88% → Severity = 100-88=12% → VL (0.1)
3. Notas: No keywords → Detection = (18×0.6 + 12×0.4)/100 = ML (0.4)
4. Q-Index = (0.25×0.4) + (0.1×0.35) + (0.4×0.25) = 0.225 = Düşük ✓
```

### Risk Levels:
- **Kritik**: Q ≥ 0.65 (Red)
- **Yüksek**: Q ≥ 0.50 (Orange)
- **Orta**: Q ≥ 0.35 (Yellow)
- **Düşük**: Q ≥ 0.20 (Green)
- **Çok Düşük**: Q < 0.20 (Light Green)

---

## 7. TEMIZLEME ADIMLARI

### Phase 1: Remove Unused States & Functions (page.tsx)
- Remove: `sheetId`, `sheetHistory`, `payload`, `result`, `isRunning`, `commentary`, `isCommenting`
- Remove: `loadFromSheets()`, `runAssess()`
- Remove: Payload Modal UI section
- Remove: useEffect for localStorage
- Remove: Type definitions

### Phase 2: Delete Unused API Routes
- Delete: `/api/sheets/route.ts`
- Delete: `/api/ai/route.ts`
- Delete: `/api/ai/suppliers/route.ts`
- Delete: `/api/assess/route.ts`

### Phase 3: Simplify .env.local
- Remove: `OPENAI_API_KEY` (not used)
- Keep: `GOOGLE_API_KEY`, `GOOGLE_AI_MODEL` (for future)
- Or remove all if not needed for VIKOR

---

## 8. SUMMARY

**Before**: 5 API routes, 8 unused state vars, ~450 lines of dead code
**After**: 1 API route (/api/vikor), 4 state vars, ~200 lines clean code

**Benefits**:
✓ 60% code reduction
✓ Single responsibility (CSV → VIKOR)
✓ Easier debugging
✓ Faster load time
✓ Clear data flow

Would you like me to proceed with the cleanup?
