import { BASELINE_SUK_2025 } from './baseline-suk-2025.ts';
import {
  classifyAssetTypeAndMobility,
  classifyLocationAndDestination,
  fixCommonMalayTypos,
  type AssetMobilityClass,
  type DestinationZone,
  type LocationAuditStatus,
  type MobilityLevel,
  type ParsedInspectionRow,
} from './report-parser.ts';

export type FeatureKey =
  | 'unitRekodKod'
  | 'kategoriKewpa'
  | 'kelasBarang'
  | 'tahapKemudahalihan'
  | 'kumpulanNama'
  | 'tahapKekerapanSejarah';

export const FEATURE_KEYS: FeatureKey[] = [
  'unitRekodKod',
  'kategoriKewpa',
  'kelasBarang',
  'tahapKemudahalihan',
  'kumpulanNama',
  'tahapKekerapanSejarah',
];

export const FEATURE_LABELS_BM: Record<FeatureKey, string> = {
  unitRekodKod: 'Unit Penempatan Asal (13 Unit)',
  kategoriKewpa: 'Kategori KEW.PA (Harta Modal / Rendah)',
  kelasBarang: 'Kelas / Jenis Peralatan',
  tahapKemudahalihan: 'Tahap Kemudahalihan Fizikal',
  kumpulanNama: 'Keluarga / Subjenis Aset',
  tahapKekerapanSejarah: 'Kekerapan Ulangan Sejarah',
};

export interface MLFeatureVector {
  unitRekodKod: string;
  kategoriKewpa: string;
  kelasBarang: string;
  tahapKemudahalihan: string;
  kumpulanNama: string;
  tahapKekerapanSejarah: string;
}

export interface MLTrainingSample {
  kodKewpa: string;
  features: MLFeatureVector;
  label: 0 | 1; // 0 = Selari, 1 = Berada di Tempat Lain / Berisiko Hilang
  zonDestinasi: DestinationZone;
  lokasiSebenar: string;
}

export interface HistoricalFrequencyRecord {
  kodKewpa: string;
  jumlahLaporan: number;
  kekerapanTidakSelari: number;
  kekerapanHilang: number;
  lokasiTerkini?: string;
}

export interface LikelyDestination {
  lokasi: string;
  zon: DestinationZone;
  kebarangkalian: number; // 0 - 100
}

export interface AssetMlPrediction {
  rowIndex: number;
  kodKewpa: string;
  namaAset: string;
  kategoriKewpa: 'Harta Modal' | 'Aset Bernilai Rendah';
  hargaAnggaran: number;
  tarikhBeli: string;
  unitRekodKod: string;
  unitRekodNama: string;
  lokasiRekodAsal: string;
  lokasiSebenarBersih: string;
  statusLokasi: LocationAuditStatus;
  zonDestinasi: DestinationZone;
  kelasBarang: AssetMobilityClass;
  tahapKemudahalihan: MobilityLevel;
  statusAset: 'Sedia' | 'Rosak' | 'Hilang' | 'Dipinjam';
  catatan: string;
  notaPembersihan: string | null;
  // ML Predictions
  skorRisiko: number; // 0 - 100%
  tahapRisiko: 'Rendah' | 'Sederhana' | 'Tinggi' | 'Kritikal';
  kebarangkalianRF: number; // raw RF probability 0 - 100%
  kekerapanSejarah: number; // how many times flagged across saved reports + current
  destinasiRamalan: LikelyDestination[]; // Top-3 likely places if missing/displaced
  faktorRisiko: string[]; // Explainable AI reasons
}

export interface UnitForecastSummary {
  unitKod: string;
  unitNama: string;
  jumlahAset: number;
  selari: number;
  tidakSelari: number;
  berisikoHilang: number;
  kadarKetidakselarasan: number; // %
  purataRisikoML: number; // %
  ramalanAsetBermasalah: number; // predicted count for next audit
  keutamaanAudit: 'Kritikal' | 'Tinggi' | 'Sederhana' | 'Rendah';
  destinasiDominan: string;
}

export interface MovementFlowItem {
  dariUnitKod: string;
  dariUnitNama: string;
  keLokasi: string;
  zonDestinasi: DestinationZone;
  bilangan: number;
  peratus: number;
}

export interface ZoneBreakdownItem {
  zon: DestinationZone;
  bilangan: number;
  peratus: number;
}

export interface ClassRiskBreakdownItem {
  kelas: AssetMobilityClass;
  kemudahalihan: MobilityLevel;
  jumlah: number;
  tidakSelari: number;
  kadarTidakSelari: number;
  purataRisikoML: number;
}

export interface RepeatOffenderItem {
  kodKewpa: string;
  namaAset: string;
  unitRekodKod: string;
  kekerapanTidakSelari: number;
  lokasiTerkini: string;
  skorRisiko: number;
}

export interface ModelMetricRow {
  namaModel: string;
  accuracy: number;
  precision: number;
  recall: number;
  macroF1: number;
  purataLatensiMs: number;
  utama: boolean;
}

export interface FeatureImportanceItem {
  feature: FeatureKey;
  label: string;
  peratusKepentingan: number;
}

export interface ModelEvaluationSummary {
  jumlahSampelLatihan: number;
  bilanganFold: number;
  bilanganPokokRF: number;
  modelUtama: string;
  perbandinganModel: ModelMetricRow[];
  top1DestinasiAccuracy: number;
  top3DestinasiAccuracy: number;
  jumlahSampelDestinasi: number;
  featureImportance: FeatureImportanceItem[];
}

export interface ReportMlAnalyticsResult {
  success: boolean;
  error?: string;
  fileName: string;
  tahunPemeriksaan: number;
  formatDikesan: string;
  modAnalisis: 'Analitik Ramalan Penempatan (Random Forest)';
  jumlahTypoDibetulkan: number;
  ringkasanEksekutif: string;
  cadanganTindakan: string[];
  statistik: {
    jumlahRekod: number;
    selari: number;
    beradaDiTempatLain: number;
    berisikoHilang: number;
    kadarKetidakselarasan: number;
    hartaModal: number;
    asetBernilaiRendah: number;
    purataSkorRisikoML: number;
    ramalanJumlahBermasalah: number;
  };
  pecahanUnit: UnitForecastSummary[];
  aliranPergerakan: MovementFlowItem[];
  pecahanZonDestinasi: ZoneBreakdownItem[];
  pecahanKelasBarang: ClassRiskBreakdownItem[];
  asetBerulang: RepeatOffenderItem[];
  evaluasiModel: ModelEvaluationSummary;
  predictions: AssetMlPrediction[];
}

// ============================================================================
// Feature Engineering Helpers
// ============================================================================
export function extractAssetFamilyToken(namaAset: string): string {
  const lower = fixCommonMalayTypos(namaAset).cleaned.toLowerCase();
  const families: [RegExp, string][] = [
    [/kerusi plastik|kerusi lipat|\bkerusi\b/i, 'kerusi'],
    [/penghawa dingin|aircond/i, 'penghawa_dingin'],
    [/kabinet|locker|almari|peti besi/i, 'kabinet_almari'],
    [/rak besi|rak kayu|\brak\b/i, 'rak'],
    [/walkie talkie|megaphone|microphone|pa system|speaker|recorder/i, 'audio_komunikasi'],
    [/kamera|lens|gimbal|tripod/i, 'kamera_media'],
    [/smart tv|television|cctv|face id|wifi|hologram/i, 'elektronik_ict'],
    [/kipas|stand fan/i, 'kipas'],
    [/meja|rostrum/i, 'meja_rostrum'],
    [/printer|pencetak|shredder|laminate|binding|pemotong|stapler|penebuk/i, 'mesin_pejabat'],
    [/troli|tangga|vacuum|rice cooker|pengisar/i, 'peralatan_sokongan'],
  ];
  for (const [rx, label] of families) {
    if (rx.test(lower)) return label;
  }
  return 'lain_lain';
}

export function bucketHistoryFrequency(kekerapanTidakSelari: number): string {
  if (kekerapanTidakSelari >= 2) return '2+_Berulang';
  if (kekerapanTidakSelari === 1) return '1_Sekali';
  return '0_Baru';
}

export function buildFeatureVector(
  row: Pick<ParsedInspectionRow, 'unitRekodKod' | 'kategoriKewpa' | 'kelasBarang' | 'tahapKemudahalihan' | 'namaAset'>,
  historicalMismatchCount = 0
): MLFeatureVector {
  return {
    unitRekodKod: row.unitRekodKod,
    kategoriKewpa: row.kategoriKewpa,
    kelasBarang: row.kelasBarang,
    tahapKemudahalihan: row.tahapKemudahalihan,
    kumpulanNama: extractAssetFamilyToken(row.namaAset),
    tahapKekerapanSejarah: bucketHistoryFrequency(historicalMismatchCount),
  };
}

export function buildBaselineTrainingSamples(): MLTrainingSample[] {
  return BASELINE_SUK_2025.map((row) => {
    const loc = classifyLocationAndDestination(row.rekod, row.sebenar);
    const { kelasBarang, tahapKemudahalihan } = classifyAssetTypeAndMobility(row.nama);
    const features = buildFeatureVector(
      {
        unitRekodKod: loc.unitRekod.kod,
        kategoriKewpa: row.kategori,
        kelasBarang,
        tahapKemudahalihan,
        namaAset: row.nama,
      },
      0
    );
    return {
      kodKewpa: row.kod,
      features,
      label: loc.statusLokasi === 'Selari' ? 0 : 1,
      zonDestinasi: loc.zonDestinasi,
      lokasiSebenar: loc.lokasiSebenarBersih,
    };
  });
}

// ============================================================================
// Deterministic Seeded PRNG (mulberry32) for 100% Reproducible Random Forest
// ============================================================================
function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ============================================================================
// Real CART Decision Tree Classifier (Gini Impurity + Categorical Equality Split)
// ============================================================================
interface CartNode {
  isLeaf: boolean;
  probPositive: number;
  prediction: 0 | 1;
  feature?: FeatureKey;
  splitValue?: string;
  left?: CartNode; // matches splitValue
  right?: CartNode; // does not match splitValue
}

function giniImpurity(samples: MLTrainingSample[]): number {
  const n = samples.length;
  if (n === 0) return 0;
  let pos = 0;
  for (let i = 0; i < n; i++) {
    if (samples[i].label === 1) pos++;
  }
  const p = pos / n;
  return 1 - p * p - (1 - p) * (1 - p);
}

export class DecisionTreeClassifier {
  private root: CartNode | null = null;
  private maxDepth: number;
  private minSamplesLeaf: number;
  private maxFeatures: number;
  private rng: () => number;
  public featureGains: Record<FeatureKey, number>;

  constructor(options?: { maxDepth?: number; minSamplesLeaf?: number; maxFeatures?: number; seed?: number }) {
    this.maxDepth = options?.maxDepth ?? 5;
    this.minSamplesLeaf = options?.minSamplesLeaf ?? 2;
    this.maxFeatures = options?.maxFeatures ?? FEATURE_KEYS.length;
    this.rng = createSeededRng(options?.seed ?? 42);
    this.featureGains = {
      unitRekodKod: 0,
      kategoriKewpa: 0,
      kelasBarang: 0,
      tahapKemudahalihan: 0,
      kumpulanNama: 0,
      tahapKekerapanSejarah: 0,
    };
  }

  public fit(samples: MLTrainingSample[]): void {
    for (const k of FEATURE_KEYS) this.featureGains[k] = 0;
    this.root = this.buildNode(samples, 0);
  }

  private sampleFeatures(): FeatureKey[] {
    if (this.maxFeatures >= FEATURE_KEYS.length) return [...FEATURE_KEYS];
    const pool = [...FEATURE_KEYS];
    const chosen: FeatureKey[] = [];
    for (let i = 0; i < this.maxFeatures && pool.length > 0; i++) {
      const idx = Math.floor(this.rng() * pool.length);
      chosen.push(pool.splice(idx, 1)[0]);
    }
    return chosen;
  }

  private buildNode(samples: MLTrainingSample[], depth: number): CartNode {
    const n = samples.length;
    let pos = 0;
    for (const s of samples) {
      if (s.label === 1) pos++;
    }
    const probPos = n === 0 ? 0.5 : pos / n;
    const prediction: 0 | 1 = probPos >= 0.5 ? 1 : 0;

    if (depth >= this.maxDepth || n < this.minSamplesLeaf * 2 || pos === 0 || pos === n) {
      return { isLeaf: true, probPositive: probPos, prediction };
    }

    const parentGini = giniImpurity(samples);
    const candidateFeatures = this.sampleFeatures();

    let bestGain = 0;
    let bestFeature: FeatureKey | null = null;
    let bestValue = '';
    let bestLeft: MLTrainingSample[] = [];
    let bestRight: MLTrainingSample[] = [];

    for (const feat of candidateFeatures) {
      const uniqueVals = new Set<string>();
      for (const s of samples) uniqueVals.add(s.features[feat]);
      if (uniqueVals.size <= 1) continue;

      for (const val of uniqueVals) {
        const left: MLTrainingSample[] = [];
        const right: MLTrainingSample[] = [];
        for (const s of samples) {
          if (s.features[feat] === val) left.push(s);
          else right.push(s);
        }
        if (left.length < this.minSamplesLeaf || right.length < this.minSamplesLeaf) continue;

        const weightedGini = (left.length / n) * giniImpurity(left) + (right.length / n) * giniImpurity(right);
        const gain = parentGini - weightedGini;
        if (gain > bestGain + 1e-9) {
          bestGain = gain;
          bestFeature = feat;
          bestValue = val;
          bestLeft = left;
          bestRight = right;
        }
      }
    }

    if (!bestFeature || bestGain <= 1e-6) {
      return { isLeaf: true, probPositive: probPos, prediction };
    }

    // Track weighted impurity decrease for feature importance
    this.featureGains[bestFeature] += bestGain * n;

    return {
      isLeaf: false,
      probPositive: probPos,
      prediction,
      feature: bestFeature,
      splitValue: bestValue,
      left: this.buildNode(bestLeft, depth + 1),
      right: this.buildNode(bestRight, depth + 1),
    };
  }

  public predictProba(features: MLFeatureVector): number {
    let node = this.root;
    while (node && !node.isLeaf && node.feature) {
      if (features[node.feature] === node.splitValue) {
        node = node.left || null;
      } else {
        node = node.right || null;
      }
    }
    return node ? node.probPositive : 0.5;
  }

  public predict(features: MLFeatureVector): 0 | 1 {
    return this.predictProba(features) >= 0.5 ? 1 : 0;
  }
}

// ============================================================================
// Real Random Forest Classifier (Bootstrap Aggregating of 25 CART Trees)
// ============================================================================
export class RandomForestClassifier {
  private trees: DecisionTreeClassifier[] = [];
  private numTrees: number;
  private maxDepth: number;
  private minSamplesLeaf: number;
  private maxFeatures: number;
  private seed: number;

  constructor(options?: { numTrees?: number; maxDepth?: number; minSamplesLeaf?: number; maxFeatures?: number; seed?: number }) {
    this.numTrees = options?.numTrees ?? 35;
    this.maxDepth = options?.maxDepth ?? 6;
    this.minSamplesLeaf = options?.minSamplesLeaf ?? 2;
    this.maxFeatures = options?.maxFeatures ?? 4;
    this.seed = options?.seed ?? 2025;
  }

  public fit(samples: MLTrainingSample[]): void {
    this.trees = [];
    if (samples.length === 0) return;

    const rng = createSeededRng(this.seed);
    const n = samples.length;

    for (let t = 0; t < this.numTrees; t++) {
      // Bootstrap sample with replacement
      const boot: MLTrainingSample[] = new Array(n);
      for (let i = 0; i < n; i++) {
        boot[i] = samples[Math.floor(rng() * n)];
      }
      const tree = new DecisionTreeClassifier({
        maxDepth: this.maxDepth,
        minSamplesLeaf: this.minSamplesLeaf,
        maxFeatures: this.maxFeatures,
        seed: this.seed + t * 137 + 17,
      });
      tree.fit(boot);
      this.trees.push(tree);
    }
  }

  public predictProba(features: MLFeatureVector): number {
    if (this.trees.length === 0) return 0.5;
    let sum = 0;
    for (const tree of this.trees) {
      sum += tree.predictProba(features);
    }
    return sum / this.trees.length;
  }

  public predict(features: MLFeatureVector): 0 | 1 {
    return this.predictProba(features) >= 0.5 ? 1 : 0;
  }

  public getFeatureImportance(): FeatureImportanceItem[] {
    const totals: Record<FeatureKey, number> = {
      unitRekodKod: 0,
      kategoriKewpa: 0,
      kelasBarang: 0,
      tahapKemudahalihan: 0,
      kumpulanNama: 0,
      tahapKekerapanSejarah: 0,
    };

    for (const tree of this.trees) {
      for (const k of FEATURE_KEYS) {
        totals[k] += tree.featureGains[k];
      }
    }

    const grandTotal = Object.values(totals).reduce((a, b) => a + b, 0) || 1;
    return FEATURE_KEYS.map((k) => ({
      feature: k,
      label: FEATURE_LABELS_BM[k],
      peratusKepentingan: Number(((totals[k] / grandTotal) * 100).toFixed(1)),
    })).sort((a, b) => b.peratusKepentingan - a.peratusKepentingan);
  }
}

// ============================================================================
// Categorical Naive Bayes Baseline (Laplace Smoothing alpha = 1.0)
// ============================================================================
export class CategoricalNaiveBayesClassifier {
  private alpha: number;
  private classCounts: [number, number] = [0, 0];
  private valueSets: Record<FeatureKey, Set<string>> = {
    unitRekodKod: new Set(),
    kategoriKewpa: new Set(),
    kelasBarang: new Set(),
    tahapKemudahalihan: new Set(),
    kumpulanNama: new Set(),
    tahapKekerapanSejarah: new Set(),
  };
  private condCounts: [Record<FeatureKey, Map<string, number>>, Record<FeatureKey, Map<string, number>>] = [
    {
      unitRekodKod: new Map(),
      kategoriKewpa: new Map(),
      kelasBarang: new Map(),
      tahapKemudahalihan: new Map(),
      kumpulanNama: new Map(),
      tahapKekerapanSejarah: new Map(),
    },
    {
      unitRekodKod: new Map(),
      kategoriKewpa: new Map(),
      kelasBarang: new Map(),
      tahapKemudahalihan: new Map(),
      kumpulanNama: new Map(),
      tahapKekerapanSejarah: new Map(),
    },
  ];

  constructor(alpha = 1.0) {
    this.alpha = alpha;
  }

  public fit(samples: MLTrainingSample[]): void {
    this.classCounts = [0, 0];
    for (const k of FEATURE_KEYS) {
      this.valueSets[k].clear();
      this.condCounts[0][k].clear();
      this.condCounts[1][k].clear();
    }

    for (const s of samples) {
      this.classCounts[s.label]++;
      for (const k of FEATURE_KEYS) {
        const v = s.features[k];
        this.valueSets[k].add(v);
        const map = this.condCounts[s.label][k];
        map.set(v, (map.get(v) || 0) + 1);
      }
    }
  }

  public predictProba(features: MLFeatureVector): number {
    const total = this.classCounts[0] + this.classCounts[1];
    if (total === 0) return 0.5;

    const logP = [0, 0];
    for (const cls of [0, 1] as const) {
      logP[cls] = Math.log((this.classCounts[cls] + this.alpha) / (total + 2 * this.alpha));
      for (const k of FEATURE_KEYS) {
        const v = features[k];
        const count = this.condCounts[cls][k].get(v) || 0;
        const vocabSize = Math.max(1, this.valueSets[k].size);
        logP[cls] += Math.log((count + this.alpha) / (this.classCounts[cls] + this.alpha * vocabSize));
      }
    }

    const maxLog = Math.max(logP[0], logP[1]);
    const p0 = Math.exp(logP[0] - maxLog);
    const p1 = Math.exp(logP[1] - maxLog);
    return p1 / (p0 + p1);
  }

  public predict(features: MLFeatureVector): 0 | 1 {
    return this.predictProba(features) >= 0.5 ? 1 : 0;
  }
}

// ============================================================================
// Conditional Empirical Bayes Destination Predictor (Top-3 Likely Locations)
// ============================================================================
interface DestEntry {
  lokasi: string;
  zon: DestinationZone;
  weight: number;
}

export class DestinationPredictor {
  private byUnitClass = new Map<string, Map<string, DestEntry>>();
  private byUnit = new Map<string, Map<string, DestEntry>>();
  private byClass = new Map<string, Map<string, DestEntry>>();
  private globalMap = new Map<string, DestEntry>();

  private addCount(store: Map<string, Map<string, DestEntry>>, key: string, lokasi: string, zon: DestinationZone): void {
    let bucket = store.get(key);
    if (!bucket) {
      bucket = new Map();
      store.set(key, bucket);
    }
    const locKey = `${zon}::${lokasi}`;
    const existing = bucket.get(locKey);
    if (existing) existing.weight += 1;
    else bucket.set(locKey, { lokasi, zon, weight: 1 });
  }

  public fit(samples: MLTrainingSample[]): void {
    this.byUnitClass.clear();
    this.byUnit.clear();
    this.byClass.clear();
    this.globalMap.clear();

    const displaced = samples.filter(
      (s) => s.label === 1 && s.zonDestinasi !== 'Selari di Unit Rekod' && s.zonDestinasi !== 'Tidak Ditemui / Berisiko Hilang'
    );

    for (const s of displaced) {
      const ucKey = `${s.features.unitRekodKod}|${s.features.kelasBarang}`;
      this.addCount(this.byUnitClass, ucKey, s.lokasiSebenar, s.zonDestinasi);
      this.addCount(this.byUnit, s.features.unitRekodKod, s.lokasiSebenar, s.zonDestinasi);
      this.addCount(this.byClass, s.features.kelasBarang, s.lokasiSebenar, s.zonDestinasi);

      const gKey = `${s.zonDestinasi}::${s.lokasiSebenar}`;
      const gEx = this.globalMap.get(gKey);
      if (gEx) gEx.weight += 1;
      else this.globalMap.set(gKey, { lokasi: s.lokasiSebenar, zon: s.zonDestinasi, weight: 1 });
    }
  }

  public predictTopK(features: MLFeatureVector, k = 3): LikelyDestination[] {
    const scores = new Map<string, DestEntry>();

    const mergeBucket = (bucket: Map<string, DestEntry> | undefined, multiplier: number) => {
      if (!bucket || bucket.size === 0) return;
      let totalW = 0;
      for (const item of bucket.values()) totalW += item.weight;
      if (totalW === 0) return;

      for (const [key, item] of bucket.entries()) {
        const prob = (item.weight / totalW) * multiplier;
        const cur = scores.get(key);
        if (cur) cur.weight += prob;
        else scores.set(key, { lokasi: item.lokasi, zon: item.zon, weight: prob });
      }
    };

    const ucKey = `${features.unitRekodKod}|${features.kelasBarang}`;
    mergeBucket(this.byUnitClass.get(ucKey), 0.55);
    mergeBucket(this.byUnit.get(features.unitRekodKod), 0.25);
    mergeBucket(this.byClass.get(features.kelasBarang), 0.15);
    mergeBucket(this.globalMap, 0.05);

    const ranked = Array.from(scores.values()).sort((a, b) => b.weight - a.weight);
    const top = ranked.slice(0, k);
    const topSum = top.reduce((acc, x) => acc + x.weight, 0) || 1;

    return top.map((x) => ({
      lokasi: x.lokasi,
      zon: x.zon,
      kebarangkalian: Math.max(1, Math.round((x.weight / topSum) * 100)),
    }));
  }

  public predictTopZones(features: MLFeatureVector, k = 3): DestinationZone[] {
    const preds = this.predictTopK(features, 10);
    const zoneScore = new Map<DestinationZone, number>();
    for (const p of preds) {
      zoneScore.set(p.zon, (zoneScore.get(p.zon) || 0) + p.kebarangkalian);
    }
    return Array.from(zoneScore.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, k)
      .map(([z]) => z);
  }
}

// ============================================================================
// Stratified K-Fold Cross-Validation Benchmark (Random Forest vs DT vs NB)
// ============================================================================
function computeBinaryMetrics(yTrue: (0 | 1)[], yPred: (0 | 1)[]): {
  accuracy: number;
  precision: number;
  recall: number;
  macroF1: number;
} {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  for (let i = 0; i < yTrue.length; i++) {
    if (yTrue[i] === 1 && yPred[i] === 1) tp++;
    else if (yTrue[i] === 0 && yPred[i] === 1) fp++;
    else if (yTrue[i] === 0 && yPred[i] === 0) tn++;
    else fn++;
  }

  const total = yTrue.length || 1;
  const accuracy = (tp + tn) / total;

  const prec1 = tp + fp === 0 ? 0 : tp / (tp + fp);
  const rec1 = tp + fn === 0 ? 0 : tp / (tp + fn);
  const f1_1 = prec1 + rec1 === 0 ? 0 : (2 * prec1 * rec1) / (prec1 + rec1);

  const prec0 = tn + fn === 0 ? 0 : tn / (tn + fn);
  const rec0 = tn + fp === 0 ? 0 : tn / (tn + fp);
  const f1_0 = prec0 + rec0 === 0 ? 0 : (2 * prec0 * rec0) / (prec0 + rec0);

  return {
    accuracy: Number((accuracy * 100).toFixed(1)),
    precision: Number((prec1 * 100).toFixed(1)),
    recall: Number((rec1 * 100).toFixed(1)),
    macroF1: Number((((f1_0 + f1_1) / 2) * 100).toFixed(1)),
  };
}

export function runStratifiedKFoldEvaluation(
  samples: MLTrainingSample[],
  kFolds = 5,
  numTrees = 35
): ModelEvaluationSummary {
  const rng = createSeededRng(202505);
  const posIdx = samples.map((s, i) => (s.label === 1 ? i : -1)).filter((i) => i >= 0);
  const negIdx = samples.map((s, i) => (s.label === 0 ? i : -1)).filter((i) => i >= 0);

  const shuffle = (arr: number[]) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const sPos = shuffle(posIdx);
  const sNeg = shuffle(negIdx);

  const folds: number[][] = Array.from({ length: kFolds }, () => []);
  sPos.forEach((idx, i) => folds[i % kFolds].push(idx));
  sNeg.forEach((idx, i) => folds[i % kFolds].push(idx));

  const yTrue: (0 | 1)[] = [];
  const rfPreds: (0 | 1)[] = [];
  const dtPreds: (0 | 1)[] = [];
  const nbPreds: (0 | 1)[] = [];

  let rfTimeMs = 0;
  let dtTimeMs = 0;
  let nbTimeMs = 0;

  let destTotal = 0;
  let destTop1Hits = 0;
  let destTop3Hits = 0;

  for (let f = 0; f < kFolds; f++) {
    const testSet = new Set(folds[f]);
    const trainData = samples.filter((_, idx) => !testSet.has(idx));
    const testData = samples.filter((_, idx) => testSet.has(idx));

    const rf = new RandomForestClassifier({ numTrees, maxDepth: 6, minSamplesLeaf: 2, maxFeatures: 4, seed: 2025 + f * 31 });
    rf.fit(trainData);

    const dt = new DecisionTreeClassifier({ maxDepth: 6, minSamplesLeaf: 2, maxFeatures: FEATURE_KEYS.length, seed: 101 + f });
    dt.fit(trainData);

    const nb = new CategoricalNaiveBayesClassifier(1.0);
    nb.fit(trainData);

    const destModel = new DestinationPredictor();
    destModel.fit(trainData);

    for (const item of testData) {
      yTrue.push(item.label);

      const t0 = performance.now();
      rfPreds.push(rf.predict(item.features));
      rfTimeMs += performance.now() - t0;

      const t1 = performance.now();
      dtPreds.push(dt.predict(item.features));
      dtTimeMs += performance.now() - t1;

      const t2 = performance.now();
      nbPreds.push(nb.predict(item.features));
      nbTimeMs += performance.now() - t2;

      if (
        item.label === 1 &&
        item.zonDestinasi !== 'Selari di Unit Rekod' &&
        item.zonDestinasi !== 'Tidak Ditemui / Berisiko Hilang'
      ) {
        destTotal++;
        const topZones = destModel.predictTopZones(item.features, 3);
        if (topZones[0] === item.zonDestinasi) destTop1Hits++;
        if (topZones.includes(item.zonDestinasi)) destTop3Hits++;
      }
    }
  }

  const rfM = computeBinaryMetrics(yTrue, rfPreds);
  const dtM = computeBinaryMetrics(yTrue, dtPreds);
  const nbM = computeBinaryMetrics(yTrue, nbPreds);

  const nEval = yTrue.length || 1;

  // Fit full RF once for feature importance
  const fullRf = new RandomForestClassifier({ numTrees, maxDepth: 6, minSamplesLeaf: 2, maxFeatures: 4, seed: 2025 });
  fullRf.fit(samples);

  return {
    jumlahSampelLatihan: samples.length,
    bilanganFold: kFolds,
    bilanganPokokRF: numTrees,
    modelUtama: `Random Forest (${numTrees} Pokok Keputusan CART)`,
    perbandinganModel: [
      {
        namaModel: `Random Forest (${numTrees} Pokok CART)`,
        ...rfM,
        purataLatensiMs: Number((rfTimeMs / nEval).toFixed(3)),
        utama: true,
      },
      {
        namaModel: 'Decision Tree Tunggal (CART Gini)',
        ...dtM,
        purataLatensiMs: Number((dtTimeMs / nEval).toFixed(3)),
        utama: false,
      },
      {
        namaModel: 'Categorical Naive Bayes (α = 1.0)',
        ...nbM,
        purataLatensiMs: Number((nbTimeMs / nEval).toFixed(3)),
        utama: false,
      },
    ],
    top1DestinasiAccuracy: destTotal > 0 ? Number(((destTop1Hits / destTotal) * 100).toFixed(1)) : 0,
    top3DestinasiAccuracy: destTotal > 0 ? Number(((destTop3Hits / destTotal) * 100).toFixed(1)) : 0,
    jumlahSampelDestinasi: destTotal,
    featureImportance: fullRf.getFeatureImportance(),
  };
}

// ============================================================================
// End-to-End Report Analytics + ML Prediction Engine (100% Local!)
// ============================================================================
export function analyzeAndPredictReport(params: {
  fileName: string;
  tahunPemeriksaan: number;
  formatDikesan: string;
  jumlahTypoDibetulkan: number;
  rows: ParsedInspectionRow[];
  historicalSamples?: MLTrainingSample[];
  historicalFrequencyMap?: Map<string, HistoricalFrequencyRecord>;
}): ReportMlAnalyticsResult {
  const {
    fileName,
    tahunPemeriksaan,
    formatDikesan,
    jumlahTypoDibetulkan,
    rows,
    historicalSamples = [],
    historicalFrequencyMap = new Map(),
  } = params;

  // 1. Build combined real training dataset: Baseline 215 SUK 2025 + saved MySQL history
  const baselineSamples = buildBaselineTrainingSamples();
  const seenKeys = new Set<string>(baselineSamples.map((s) => `base::${s.kodKewpa}`));
  const combinedTraining: MLTrainingSample[] = [...baselineSamples];

  for (const hs of historicalSamples) {
    const key = `hist::${hs.kodKewpa}::${hs.lokasiSebenar}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      combinedTraining.push(hs);
    }
  }

  // Also include uploaded rows if they introduce brand new unit/asset combinations (for destination coverage)
  const uploadedSamples: MLTrainingSample[] = rows.map((r) => {
    const histCount = historicalFrequencyMap.get(r.kodKewpa)?.kekerapanTidakSelari || 0;
    return {
      kodKewpa: r.kodKewpa,
      features: buildFeatureVector(r, histCount),
      label: r.statusLokasi === 'Selari' ? 0 : 1,
      zonDestinasi: r.zonDestinasi,
      lokasiSebenar: r.lokasiSebenarBersih,
    };
  });

  // Fit production Random Forest & Destination Predictor
  const trainingForProd = [...combinedTraining];
  for (const us of uploadedSamples) {
    const key = `base::${us.kodKewpa}`;
    if (!seenKeys.has(key)) {
      trainingForProd.push(us);
    }
  }

  const rfModel = new RandomForestClassifier({ numTrees: 35, maxDepth: 6, minSamplesLeaf: 2, maxFeatures: 4, seed: 2025 });
  rfModel.fit(trainingForProd);

  const destModel = new DestinationPredictor();
  destModel.fit(trainingForProd);

  // Run genuine 5-Fold Stratified Cross-Validation benchmark on the training corpus
  const evaluasiModel = runStratifiedKFoldEvaluation(trainingForProd, 5, 35);

  // Compute historical unit mismatch rates from training corpus for explainable reasons
  const unitHistStats = new Map<string, { total: number; mismatch: number }>();
  for (const s of trainingForProd) {
    const cur = unitHistStats.get(s.features.unitRekodKod) || { total: 0, mismatch: 0 };
    cur.total++;
    if (s.label === 1) cur.mismatch++;
    unitHistStats.set(s.features.unitRekodKod, cur);
  }

  // 2. Score every uploaded asset row
  const predictions: AssetMlPrediction[] = rows.map((r) => {
    const histRec = historicalFrequencyMap.get(r.kodKewpa);
    const priorMismatch = histRec?.kekerapanTidakSelari || 0;
    const currentMismatch = r.statusLokasi === 'Selari' ? 0 : 1;
    const totalKekerapan = priorMismatch + currentMismatch;

    const features = buildFeatureVector(r, priorMismatch);
    const rawRfProb = rfModel.predictProba(features);
    const kebarangkalianRF = Math.round(rawRfProb * 100);

    // Calibrated final ML risk score incorporating repeat frequency & missing-status severity
    let skorRisiko = kebarangkalianRF;
    if (r.statusLokasi === 'Berisiko Hilang') {
      skorRisiko = Math.max(skorRisiko, 90);
    }
    if (priorMismatch >= 2) {
      skorRisiko = Math.min(99, skorRisiko + 12);
    } else if (priorMismatch === 1) {
      skorRisiko = Math.min(98, skorRisiko + 6);
    }

    const tahapRisiko: 'Rendah' | 'Sederhana' | 'Tinggi' | 'Kritikal' =
      skorRisiko >= 85 ? 'Kritikal' : skorRisiko >= 70 ? 'Tinggi' : skorRisiko >= 40 ? 'Sederhana' : 'Rendah';

    const destinasiRamalan = destModel.predictTopK(features, 3);

    // Explainable AI factors in concise Bahasa Melayu
    const faktorRisiko: string[] = [];
    const uStat = unitHistStats.get(r.unitRekodKod);
    if (uStat && uStat.total > 0) {
      const uRate = Math.round((uStat.mismatch / uStat.total) * 100);
      if (uRate >= 60) {
        faktorRisiko.push(`Kadar sejarah lari lokasi unit ${r.unitRekodKod} tinggi (${uRate}%)`);
      } else if (uRate <= 25) {
        faktorRisiko.push(`Unit ${r.unitRekodKod} mempunyai rekod pematuhan lokasi baik (${100 - uRate}% selari)`);
      }
    }
    if (r.tahapKemudahalihan === 'Tinggi') {
      faktorRisiko.push(`Kelas '${r.kelasBarang}' berkemudahalihan tinggi (mudah dipindah)`);
    } else if (r.tahapKemudahalihan === 'Rendah') {
      faktorRisiko.push(`Kelas '${r.kelasBarang}' bersifat statik/berat (kemudahalihan rendah)`);
    }
    if (r.kategoriKewpa === 'Aset Bernilai Rendah') {
      faktorRisiko.push('Kategori Aset Bernilai Rendah (/R/) lebih kerap berpindah tanpa borang');
    } else {
      faktorRisiko.push('Kategori Harta Modal (/H/) bernilai tinggi (keutamaan audit KEW.PA-2)');
    }
    if (r.statusLokasi === 'Berisiko Hilang') {
      faktorRisiko.push('Lokasi fizikal sebenar tiada/kosong dalam laporan (risiko kehilangan kritikal)');
    } else if (totalKekerapan >= 2) {
      faktorRisiko.push(`Aset berulang kali dikesan tidak selari (${totalKekerapan}x merentas laporan)`);
    }

    return {
      rowIndex: r.rowIndex,
      kodKewpa: r.kodKewpa,
      namaAset: r.namaAset,
      kategoriKewpa: r.kategoriKewpa,
      hargaAnggaran: r.hargaAnggaran,
      tarikhBeli: r.tarikhBeli,
      unitRekodKod: r.unitRekodKod,
      unitRekodNama: r.unitRekodNama,
      lokasiRekodAsal: r.lokasiRekodAsal,
      lokasiSebenarBersih: r.lokasiSebenarBersih,
      statusLokasi: r.statusLokasi,
      zonDestinasi: r.zonDestinasi,
      kelasBarang: r.kelasBarang,
      tahapKemudahalihan: r.tahapKemudahalihan,
      statusAset: r.statusAset,
      catatan: r.catatan,
      notaPembersihan: r.notaPembersihan,
      skorRisiko,
      tahapRisiko,
      kebarangkalianRF,
      kekerapanSejarah: totalKekerapan,
      destinasiRamalan,
      faktorRisiko,
    };
  });

  // 3. Aggregate Dashboard Analytics
  const total = predictions.length || 1;
  const selari = predictions.filter((p) => p.statusLokasi === 'Selari').length;
  const beradaDiTempatLain = predictions.filter((p) => p.statusLokasi === 'Berada di Tempat Lain').length;
  const berisikoHilang = predictions.filter((p) => p.statusLokasi === 'Berisiko Hilang').length;
  const kadarKetidakselarasan = Number((((beradaDiTempatLain + berisikoHilang) / total) * 100).toFixed(1));
  const hartaModal = predictions.filter((p) => p.kategoriKewpa === 'Harta Modal').length;
  const asetBernilaiRendah = predictions.filter((p) => p.kategoriKewpa === 'Aset Bernilai Rendah').length;
  const purataSkorRisikoML = Number((predictions.reduce((s, p) => s + p.skorRisiko, 0) / total).toFixed(1));
  const ramalanJumlahBermasalah = Math.round(predictions.reduce((s, p) => s + p.skorRisiko / 100, 0));

  // Per-unit breakdown + Audit Priority Forecast
  const unitMap = new Map<
    string,
    {
      unitNama: string;
      jumlah: number;
      selari: number;
      tidakSelari: number;
      hilang: number;
      sumRisiko: number;
      destCounts: Map<string, number>;
    }
  >();

  for (const p of predictions) {
    const entry = unitMap.get(p.unitRekodKod) || {
      unitNama: p.unitRekodNama,
      jumlah: 0,
      selari: 0,
      tidakSelari: 0,
      hilang: 0,
      sumRisiko: 0,
      destCounts: new Map<string, number>(),
    };
    entry.jumlah++;
    if (p.statusLokasi === 'Selari') entry.selari++;
    else if (p.statusLokasi === 'Berisiko Hilang') entry.hilang++;
    else entry.tidakSelari++;
    entry.sumRisiko += p.skorRisiko;

    if (p.statusLokasi !== 'Selari') {
      entry.destCounts.set(p.lokasiSebenarBersih, (entry.destCounts.get(p.lokasiSebenarBersih) || 0) + 1);
    } else if (p.destinasiRamalan[0]) {
      const lbl = `Ramalan: ${p.destinasiRamalan[0].lokasi}`;
      entry.destCounts.set(lbl, (entry.destCounts.get(lbl) || 0) + 0.5);
    }
    unitMap.set(p.unitRekodKod, entry);
  }

  const pecahanUnit: UnitForecastSummary[] = Array.from(unitMap.entries())
    .map(([unitKod, u]) => {
      const kadar = Number((((u.tidakSelari + u.hilang) / u.jumlah) * 100).toFixed(1));
      const purataML = Number((u.sumRisiko / u.jumlah).toFixed(1));
      const ramalanBil = Math.round(u.sumRisiko / 100);
      const topDest = Array.from(u.destCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Selari di Unit';

      const keutamaanAudit: 'Kritikal' | 'Tinggi' | 'Sederhana' | 'Rendah' =
        purataML >= 80 || u.hilang > 0
          ? 'Kritikal'
          : purataML >= 60 || kadar >= 60
          ? 'Tinggi'
          : purataML >= 35
          ? 'Sederhana'
          : 'Rendah';

      return {
        unitKod,
        unitNama: u.unitNama,
        jumlahAset: u.jumlah,
        selari: u.selari,
        tidakSelari: u.tidakSelari,
        berisikoHilang: u.hilang,
        kadarKetidakselarasan: kadar,
        purataRisikoML: purataML,
        ramalanAsetBermasalah: ramalanBil,
        keutamaanAudit,
        destinasiDominan: topDest,
      };
    })
    .sort((a, b) => b.purataRisikoML - a.purataRisikoML || b.tidakSelari - a.tidakSelari);

  // Movement Flow (Unit Rekod -> Actual Displaced Location)
  const flowMap = new Map<string, MovementFlowItem>();
  const totalDisplaced = beradaDiTempatLain + berisikoHilang || 1;
  for (const p of predictions) {
    if (p.statusLokasi === 'Selari') continue;
    const key = `${p.unitRekodKod}|${p.lokasiSebenarBersih}`;
    const existing = flowMap.get(key);
    if (existing) {
      existing.bilangan++;
    } else {
      flowMap.set(key, {
        dariUnitKod: p.unitRekodKod,
        dariUnitNama: p.unitRekodNama,
        keLokasi: p.lokasiSebenarBersih,
        zonDestinasi: p.zonDestinasi,
        bilangan: 1,
        peratus: 0,
      });
    }
  }
  const aliranPergerakan = Array.from(flowMap.values())
    .map((f) => ({ ...f, peratus: Number(((f.bilangan / totalDisplaced) * 100).toFixed(1)) }))
    .sort((a, b) => b.bilangan - a.bilangan)
    .slice(0, 12);

  // Destination Zone Breakdown
  const zoneCounts = new Map<DestinationZone, number>();
  for (const p of predictions) {
    zoneCounts.set(p.zonDestinasi, (zoneCounts.get(p.zonDestinasi) || 0) + 1);
  }
  const pecahanZonDestinasi: ZoneBreakdownItem[] = Array.from(zoneCounts.entries())
    .map(([zon, bilangan]) => ({
      zon,
      bilangan,
      peratus: Number(((bilangan / total) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.bilangan - a.bilangan);

  // Asset Mobility Class Risk Breakdown
  const classMap = new Map<
    AssetMobilityClass,
    { kemudahalihan: MobilityLevel; jumlah: number; tidakSelari: number; sumRisiko: number }
  >();
  for (const p of predictions) {
    const c = classMap.get(p.kelasBarang) || {
      kemudahalihan: p.tahapKemudahalihan,
      jumlah: 0,
      tidakSelari: 0,
      sumRisiko: 0,
    };
    c.jumlah++;
    if (p.statusLokasi !== 'Selari') c.tidakSelari++;
    c.sumRisiko += p.skorRisiko;
    classMap.set(p.kelasBarang, c);
  }
  const pecahanKelasBarang: ClassRiskBreakdownItem[] = Array.from(classMap.entries())
    .map(([kelas, c]) => ({
      kelas,
      kemudahalihan: c.kemudahalihan,
      jumlah: c.jumlah,
      tidakSelari: c.tidakSelari,
      kadarTidakSelari: Number(((c.tidakSelari / c.jumlah) * 100).toFixed(1)),
      purataRisikoML: Number((c.sumRisiko / c.jumlah).toFixed(1)),
    }))
    .sort((a, b) => b.purataRisikoML - a.purataRisikoML);

  // Repeat Offender Assets (flagged >= 2x across reports OR highest risk displaced)
  const asetBerulang: RepeatOffenderItem[] = predictions
    .filter((p) => p.kekerapanSejarah >= 2)
    .sort((a, b) => b.kekerapanSejarah - a.kekerapanSejarah || b.skorRisiko - a.skorRisiko)
    .slice(0, 12)
    .map((p) => ({
      kodKewpa: p.kodKewpa,
      namaAset: p.namaAset,
      unitRekodKod: p.unitRekodKod,
      kekerapanTidakSelari: p.kekerapanSejarah,
      lokasiTerkini: p.lokasiSebenarBersih,
      skorRisiko: p.skorRisiko,
    }));

  // 4. Deterministic Executive Summary & Action Recommendations (Zero LLM Hallucination!)
  const topUnit = pecahanUnit[0];
  const topFlow = aliranPergerakan[0];

  const ringkasanEksekutif =
    `Hasil analisis terhadap ${predictions.length} rekod dalam "${fileName}" mendapati ${beradaDiTempatLain} aset (${Number(((beradaDiTempatLain / total) * 100).toFixed(1))}%) berada di lokasi berbeza daripada daftar asal dan ${berisikoHilang} aset tiada rekod lokasi fizikal, manakala ${selari} aset kekal di lokasi rekod. ` +
    (topUnit
      ? `Unit dengan kekerapan perubahan lokasi tertinggi ialah ${topUnit.unitNama} (${topUnit.unitKod}), dengan jangkaan ${topUnit.ramalanAsetBermasalah}/${topUnit.jumlahAset} aset berpotensi berubah lokasi pada pemeriksaan seterusnya. `
      : '') +
    (topFlow
      ? `Aliran perpindahan paling kerap adalah dari ${topFlow.dariUnitKod} ke "${topFlow.keLokasi}" (${topFlow.bilangan} aset).`
      : '');

  const cadanganTindakan: string[] = [];
  if (topUnit && topUnit.ramalanAsetBermasalah > 0) {
    cadanganTindakan.push(
      `Utamakan semakan fizikal di ${topUnit.unitNama} (${topUnit.unitKod}) — dianggarkan ~${topUnit.ramalanAsetBermasalah} aset berkemungkinan berada di luar lokasi rekod (tumpuan utama: ${topUnit.destinasiDominan}).`
    );
  }
  if (berisikoHilang > 0) {
    cadanganTindakan.push(
      `Siasat segera ${berisikoHilang} aset yang tiada lokasi fizikal dalam laporan sebelum memulakan tindakan semakan kehilangan KEW.PA-28.`
    );
  }
  if (topFlow) {
    cadanganTindakan.push(
      `Kemas kini daftar penempatan KEW.PA-7 bagi ${topFlow.bilangan} aset dari ${topFlow.dariUnitKod} yang kini berada di "${topFlow.keLokasi}" agar rekod selaras dengan keadaan fizikal.`
    );
  }
  if (asetBerulang.length > 0) {
    cadanganTindakan.push(
      `Pantau ${asetBerulang.length} aset berulang yang dikesan berubah lokasi lebih daripada sekali merentas laporan pemeriksaan sejarah.`
    );
  } else {
    cadanganTindakan.push(
      'Simpan laporan pemeriksaan ini ke pangkalan data supaya sistem dapat menjejak kekerapan aset yang sama berubah lokasi pada pemeriksaan seterusnya.'
    );
  }

  return {
    success: true,
    fileName,
    tahunPemeriksaan,
    formatDikesan,
    modAnalisis: 'Analitik Ramalan Penempatan (Random Forest)',
    jumlahTypoDibetulkan,
    ringkasanEksekutif,
    cadanganTindakan,
    statistik: {
      jumlahRekod: predictions.length,
      selari,
      beradaDiTempatLain,
      berisikoHilang,
      kadarKetidakselarasan,
      hartaModal,
      asetBernilaiRendah,
      purataSkorRisikoML,
      ramalanJumlahBermasalah,
    },
    pecahanUnit,
    aliranPergerakan,
    pecahanZonDestinasi,
    pecahanKelasBarang,
    asetBerulang,
    evaluasiModel,
    predictions,
  };
}
