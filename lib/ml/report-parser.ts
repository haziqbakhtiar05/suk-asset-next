import * as XLSX from 'xlsx';

export interface OfficialUnitInfo {
  kod: string;
  nama: string;
  aliases: string[];
}

export const SUK_OFFICIAL_UNITS: OfficialUnitInfo[] = [
  {
    kod: 'UKW',
    nama: 'Unit Kewangan',
    aliases: ['unit kewangan', 'kewangan', 'ukw'],
  },
  {
    kod: 'UPT',
    nama: 'Unit Pentadbiran',
    aliases: ['unit pentadbiran', 'pentadbiran', 'upt'],
  },
  {
    kod: 'UPBA',
    nama: 'Unit Pengurusan Bangunan dan Aset',
    aliases: ['unit pengurusan bangunan dan aset', 'pengurusan bangunan', 'upba', 'bangunan dan aset'],
  },
  {
    kod: 'UKK',
    nama: 'Unit Korporat dan Kualiti',
    aliases: ['unit korporat dan kualiti', 'unir korporat dan kualiti', 'unit komunikasi korporat', 'korporat dan kualiti', 'ukk'],
  },
  {
    kod: 'UKBA',
    nama: 'Unit Keselamatan dan Bencana Alam',
    aliases: ['unit keselamatan dan bencana alam', 'unit keselamatan dan bencana', 'keselamatan dan bencana', 'ukba'],
  },
  {
    kod: 'UDKP',
    nama: 'Unit Dasar, Kesetiausahaan dan Perolehan (ICT)',
    aliases: [
      'unit dasar perolehan dan kesetiaussahaan',
      'unit dasar, kesetiaussahaan dan perolehan',
      'unit dasar, keurussetiaan dan perolehan',
      'unit dasar, kesetiausahaan dan perolehan',
      'unit dasar perolehan',
      'kesetiausahaan',
      'kesetiaussahaan',
      'keurussetiaan',
      'udkp',
    ],
  },
  {
    kod: 'UIP',
    nama: 'Unit Istiadat dan Protokol',
    aliases: ['unit istiadat dan protokol', 'istiadat dan protokol', 'uip'],
  },
  {
    kod: 'UUU',
    nama: 'Unit Undang-Undang',
    aliases: ['unit undang - undang', 'unit undang-undang', 'undang-undang', 'undang - undang', 'uuu'],
  },
  {
    kod: 'UINT',
    nama: 'Unit Integriti',
    aliases: ['unit integriti', 'integriti', 'uint'],
  },
  {
    kod: 'PTSUK',
    nama: 'Pejabat Timbalan SUK',
    aliases: ['pejabat timbalan suk', 'timbalan suk', 'timbalan setiausaha', 'ptsuk'],
  },
  {
    kod: 'KRSUK',
    nama: 'Kediaman Rasmi SUK Johor',
    aliases: ['kediaman rasmi setiausaha kerajaan johor', "kediaman rasmi dato' ss", 'kediaman rasmi suk', 'kediaman rasmi', 'krsuk'],
  },
  {
    kod: 'SSI',
    nama: 'Perbadanan SUK Johor (SSI)',
    aliases: ['perbadanan setiausaha kerajaan johor', 'perbadanan suk johor', '(ssi)', ' ssi'],
  },
  {
    kod: 'PSUK',
    nama: 'Pejabat Setiausaha Kerajaan Johor',
    aliases: ['pejabat setiausaha kerajaan johor', 'pej. suk', 'pejabat suk', 'psuk'],
  },
];

export type LocationAuditStatus = 'Selari' | 'Berada di Tempat Lain' | 'Berisiko Hilang';

export type DestinationZone =
  | 'Selari di Unit Rekod'
  | 'Stor / Simpanan Pusat'
  | 'Simpanan Pegawai / Bilik Individu'
  | 'Serahan / Agensi Luar'
  | 'Ruang Gunasama / Fasiliti'
  | 'Unit SUK Lain'
  | 'Tidak Ditemui / Berisiko Hilang';

export type AssetMobilityClass =
  | 'Perabot Acara & Lipat'
  | 'ICT, Audio & Komunikasi'
  | 'Penyejukan & Fasiliti'
  | 'Perabot & Kabinet Pejabat'
  | 'Peralatan Operasi & Pejabat';

export type MobilityLevel = 'Tinggi' | 'Sederhana' | 'Rendah';

export interface ParsedInspectionRow {
  rowIndex: number;
  kodKewpa: string;
  namaAset: string;
  kategoriKewpa: 'Harta Modal' | 'Aset Bernilai Rendah';
  hargaAnggaran: number;
  tarikhBeli: string;
  lokasiRekodAsal: string;
  unitRekodKod: string;
  unitRekodNama: string;
  lokasiSebenarAsal: string;
  lokasiSebenarBersih: string;
  unitSebenarKod: string | null;
  statusLokasi: LocationAuditStatus;
  zonDestinasi: DestinationZone;
  kelasBarang: AssetMobilityClass;
  tahapKemudahalihan: MobilityLevel;
  statusAset: 'Sedia' | 'Rosak' | 'Hilang' | 'Dipinjam';
  catatan: string;
  notaPembersihan: string | null;
}

export interface ParsedReportResult {
  success: boolean;
  error?: string;
  fileName: string;
  tahunPemeriksaan: number;
  formatDikesan: 'Laporan Pemeriksaan Rasmi SUK Johor' | 'Jadual Inventori / Pemeriksaan Standard';
  rows: ParsedInspectionRow[];
  jumlahTypoDibetulkan: number;
}

export function cleanText(val: unknown): string {
  return String(val ?? '')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function fixCommonMalayTypos(text: string): { cleaned: string; fixed: boolean } {
  const original = cleanText(text);
  if (!original) return { cleaned: '', fixed: false };

  let cleaned = original;
  const replacements: [RegExp, string][] = [
    [/\bUnir\b/gi, 'Unit'],
    [/\bKesetiaussahaan\b/gi, 'Kesetiausahaan'],
    [/\bKeurussetiaan\b/gi, 'Kesetiausahaan'],
    [/\bVaccum\b/gi, 'Vacuum'],
    [/\bVacum\b/gi, 'Vacuum'],
    [/\bKipan\b/gi, 'Kipas'],
    [/\bHadeld\b/gi, 'Handheld'],
    [/\bMenagerial\b/gi, 'Managerial'],
    [/\bPresidental\b/gi, 'Presidential'],
    [/\bUndang\s*-\s*Undang\b/gi, 'Undang-Undang'],
    [/\bPn\.\s*Farhah\b/gi, 'Pn. Farha'],
  ];

  for (const [pattern, rep] of replacements) {
    cleaned = cleaned.replace(pattern, rep);
  }

  return { cleaned, fixed: cleaned !== original };
}

export function resolveOfficialUnit(rawLocation: string): OfficialUnitInfo {
  const { cleaned } = fixCommonMalayTypos(rawLocation);
  const lower = cleaned.toLowerCase();

  // Check specific units first (before generic PSUK catch-all)
  for (const u of SUK_OFFICIAL_UNITS) {
    if (u.kod === 'PSUK') continue;
    for (const alias of u.aliases) {
      if (lower.includes(alias)) {
        return u;
      }
    }
  }

  // Fallback to PSUK if matches Pejabat SUK or unknown
  return SUK_OFFICIAL_UNITS[SUK_OFFICIAL_UNITS.length - 1];
}

export function matchUnitCodeStrict(rawLocation: string): OfficialUnitInfo | null {
  const { cleaned } = fixCommonMalayTypos(rawLocation);
  const lower = cleaned.toLowerCase();
  if (!lower) return null;

  for (const u of SUK_OFFICIAL_UNITS) {
    if (u.kod === 'PSUK') continue;
    for (const alias of u.aliases) {
      if (lower.includes(alias)) {
        return u;
      }
    }
  }
  if (lower === 'pejabat setiausaha kerajaan johor' || lower === 'pejabat suk johor' || lower === 'psuk') {
    return SUK_OFFICIAL_UNITS[SUK_OFFICIAL_UNITS.length - 1];
  }
  return null;
}

function tokenSimilarity(a: string, b: string): number {
  const norm = (s: string) =>
    fixCommonMalayTypos(s)
      .cleaned.toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1 && !['pej', 'suk', 'bkp', 'dan', 'di', 'ke'].includes(w));

  const setA = new Set(norm(a));
  const setB = new Set(norm(b));
  if (setA.size === 0 || setB.size === 0) return 0;

  let inter = 0;
  for (const t of setA) {
    if (setB.has(t)) inter++;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : inter / union;
}

export function classifyLocationAndDestination(
  lokasiRekodRaw: string,
  lokasiSebenarRaw: string,
  statusRaw?: string
): {
  unitRekod: OfficialUnitInfo;
  unitSebenar: OfficialUnitInfo | null;
  statusLokasi: LocationAuditStatus;
  zonDestinasi: DestinationZone;
  lokasiSebenarBersih: string;
  notaPembersihan: string | null;
} {
  const unitRekod = resolveOfficialUnit(lokasiRekodRaw);
  const { cleaned: sebenarBersih, fixed: sebenarFixed } = fixCommonMalayTypos(lokasiSebenarRaw);
  const { fixed: rekodFixed } = fixCommonMalayTypos(lokasiRekodRaw);

  const lowerSebenar = sebenarBersih.toLowerCase();
  const lowerStatus = (statusRaw || '').toLowerCase();

  // 1. Missing / lost indicators
  const missingPattern =
    /\b(hilang|tiada|tidak ditemui|tidak dijumpai|tidak dapat dikesan|lesap|missing|lost|unknown|n\/a|tiada di lokasi|tidak wujud)\b/i;

  if (!sebenarBersih || sebenarBersih === '-' || missingPattern.test(lowerSebenar) || lowerStatus.includes('hilang')) {
    return {
      unitRekod,
      unitSebenar: null,
      statusLokasi: 'Berisiko Hilang',
      zonDestinasi: 'Tidak Ditemui / Berisiko Hilang',
      lokasiSebenarBersih: sebenarBersih || 'Tiada Rekod Lokasi Sebenar',
      notaPembersihan: !sebenarBersih
        ? 'Medan lokasi sebenar kosong — ditandakan berisiko hilang.'
        : 'Petunjuk aset tiada/hilang dikesan pada lokasi sebenar.',
    };
  }

  // 2. Check specific destination zones BEFORE checking unit equality
  // (e.g., "surau UKK" contains "ukk" but is a common facility, NOT the main unit office!)
  const isStor = /\b(stor|simpanan pusat|bilik fail aset|gudang)\b/i.test(lowerSebenar);
  const isExternal = /\b(serahan|heal center|utc|agensi|luar|hospital|jabatan lain|dipindah keluar)\b/i.test(lowerSebenar);
  const isCommonFacility = /\b(surau|post guard|bilik cctv|kaunter|dewan|lobi|bilik rehat|tkt\.|tingkat)\b/i.test(lowerSebenar);
  const isIndividual =
    /\b(pn\.|en\.|cik|encik|puan|dato|pa dato|bilik akauntan|bilik sub|bilik pegawai|tempat |simpanan pn|simpanan en|pegawai)\b/i.test(
      lowerSebenar
    ) && !lowerSebenar.includes('kediaman rasmi');

  const unitSebenar = matchUnitCodeStrict(sebenarBersih);

  // 3. Determine if actual location matches recorded unit
  const isKediamanMatch =
    unitRekod.kod === 'KRSUK' &&
    (lowerSebenar.includes('kediaman rasmi') || lowerSebenar.includes("dato' ss") && lowerSebenar.includes('kediaman'));

  const isSameUnitClean =
    !isStor &&
    !isExternal &&
    !isCommonFacility &&
    !isIndividual &&
    (isKediamanMatch ||
      (unitSebenar !== null && unitSebenar.kod === unitRekod.kod) ||
      tokenSimilarity(lokasiRekodRaw, sebenarBersih) >= 0.85);

  if (isSameUnitClean) {
    let nota: string | null = null;
    if (rekodFixed || sebenarFixed) {
      nota = 'Ejaan lokasi dibersihkan secara automatik dan disahkan selari dengan unit rekod.';
    } else if (isKediamanMatch && !lowerSebenar.includes('setiausaha kerajaan')) {
      nota = "Varian nama 'Kediaman Rasmi Dato' SS' dipadankan sebagai selari dengan Kediaman Rasmi SUK Johor.";
    }
    return {
      unitRekod,
      unitSebenar: unitRekod,
      statusLokasi: 'Selari',
      zonDestinasi: 'Selari di Unit Rekod',
      lokasiSebenarBersih: sebenarBersih,
      notaPembersihan: nota,
    };
  }

  // 4. Displaced — assign actionable Destination Zone
  let zonDestinasi: DestinationZone = 'Unit SUK Lain';
  if (isStor) {
    zonDestinasi = 'Stor / Simpanan Pusat';
  } else if (isExternal) {
    zonDestinasi = 'Serahan / Agensi Luar';
  } else if (isIndividual) {
    zonDestinasi = 'Simpanan Pegawai / Bilik Individu';
  } else if (isCommonFacility) {
    zonDestinasi = 'Ruang Gunasama / Fasiliti';
  } else if (unitSebenar && unitSebenar.kod !== unitRekod.kod) {
    zonDestinasi = 'Unit SUK Lain';
  } else {
    zonDestinasi = 'Ruang Gunasama / Fasiliti';
  }

  return {
    unitRekod,
    unitSebenar: !isStor && !isExternal && !isIndividual && !isCommonFacility ? unitSebenar : null,
    statusLokasi: 'Berada di Tempat Lain',
    zonDestinasi,
    lokasiSebenarBersih: sebenarBersih,
    notaPembersihan: sebenarFixed ? 'Ejaan lokasi sebenar dibersihkan secara automatik.' : null,
  };
}

export function classifyAssetTypeAndMobility(namaAset: string): {
  kelasBarang: AssetMobilityClass;
  tahapKemudahalihan: MobilityLevel;
} {
  const { cleaned } = fixCommonMalayTypos(namaAset);
  const lower = cleaned.toLowerCase();

  // 1. Perabot Acara & Lipat (plastic chairs, folding tables/chairs)
  if (/\b(kerusi plastik|kerusi lipat|meja bulat|berlipat)\b/i.test(lower) || lower === 'kerusi') {
    return { kelasBarang: 'Perabot Acara & Lipat', tahapKemudahalihan: 'Tinggi' };
  }

  // 2. ICT, Audio & Komunikasi
  if (
    /\b(walkie talkie|microphone|mic|recorder|kamera|camera|lens|gimbal|tripod|speaker|pa system|megaphone|loud hailer|wifi|tp-?link|smart tv|television|tv|cctv|finger face|face id|hologram|label printer|barcode|komputer|laptop|notebook|projektor|projector|printer|pencetak|scanner|pengimbas|ipad|tablet|monitor)\b/i.test(
      lower
    )
  ) {
    const isFixedIct = /\b(cctv|finger face|face id|smart tv|television)\b/i.test(lower);
    return {
      kelasBarang: 'ICT, Audio & Komunikasi',
      tahapKemudahalihan: isFixedIct ? 'Rendah' : 'Tinggi',
    };
  }

  // 3. Penyejukan & Fasiliti
  if (/\b(penghawa dingin|aircond|air cond|kipas|stand fan|fan)\b/i.test(lower)) {
    return { kelasBarang: 'Penyejukan & Fasiliti', tahapKemudahalihan: 'Sederhana' };
  }

  // 4. Perabot & Kabinet Pejabat (heavy/fixed office furniture)
  if (
    /\b(kabinet|rak besi|rak kayu|almari|peti besi|meja kaunter|rostrum|managerial|presidental|presidential|carta organisasi|meja|sofa)\b/i.test(
      lower
    )
  ) {
    return { kelasBarang: 'Perabot & Kabinet Pejabat', tahapKemudahalihan: 'Rendah' };
  }

  // 5. Peralatan Operasi & Pejabat (shredder, binding, stapler, vacuum, trolley, ladder, kitchen)
  const isSmallTool = /\b(stapler|penebuk|pemotong|vacuum|rice cooker|pengisar|laminate|binding)\b/i.test(lower);
  return {
    kelasBarang: 'Peralatan Operasi & Pejabat',
    tahapKemudahalihan: isSmallTool ? 'Tinggi' : 'Sederhana',
  };
}

function parsePrice(val: unknown, kategori: 'Harta Modal' | 'Aset Bernilai Rendah'): number {
  if (typeof val === 'number' && !isNaN(val) && val > 0) return val;
  const cleaned = String(val ?? '')
    .replace(/RM/gi, '')
    .replace(/,/g, '')
    .replace(/\s/g, '')
    .trim();
  const n = parseFloat(cleaned);
  if (!isNaN(n) && n > 0) return n;
  return kategori === 'Harta Modal' ? 2800 : 450;
}

function detectYearFromText(text: string): number {
  const m = text.match(/\b(202[0-9])\b/);
  if (m) return parseInt(m[1], 10);
  return new Date().getFullYear();
}

/**
 * 100% Local Smart Validation Guard & Excel/CSV Parser (Zero Gemini API!)
 * Supports official SUK Johor 2-row merged header inspection reports AND standard asset CSV/Excel files.
 */
export function parseInspectionReportBuffer(buffer: Buffer, fileName: string): ParsedReportResult {
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'buffer' });
  } catch {
    return {
      success: false,
      error: 'Fail tidak dapat dibaca. Sila pastikan fail adalah format Excel (.xlsx / .xls) atau CSV (.csv) yang sah.',
      fileName,
      tahunPemeriksaan: new Date().getFullYear(),
      formatDikesan: 'Jadual Inventori / Pemeriksaan Standard',
      rows: [],
      jumlahTypoDibetulkan: 0,
    };
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    return {
      success: false,
      error: 'Fail hamparan tidak mengandungi sebarang helaian (sheet).',
      fileName,
      tahunPemeriksaan: new Date().getFullYear(),
      formatDikesan: 'Jadual Inventori / Pemeriksaan Standard',
      rows: [],
      jumlahTypoDibetulkan: 0,
    };
  }

  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });

  if (!matrix || matrix.length < 2) {
    return {
      success: false,
      error: 'Fail kosong atau tidak mempunyai baris rekod yang mencukupi.',
      fileName,
      tahunPemeriksaan: new Date().getFullYear(),
      formatDikesan: 'Jadual Inventori / Pemeriksaan Standard',
      rows: [],
      jumlahTypoDibetulkan: 0,
    };
  }

  // Inspect top 12 rows for Smart Validation Guard & format detection
  const topText = matrix
    .slice(0, 12)
    .map((r) => (Array.isArray(r) ? r.map(cleanText).join(' ') : ''))
    .join(' ')
    .toLowerCase();

  // Smart Validation Guard: Reject clearly unrelated non-asset spreadsheets
  const forbiddenKeywords = [
    'gaji pokok',
    'slip gaji',
    'kwsp',
    'perkeso',
    'potongan gaji',
    'elaun',
    'kehadiran pekerja',
    'cuti tahunan',
    'markah peperiksaan',
    'gred pelajar',
    'nama pelajar',
    'rekod pesakit',
    'diagnosis',
    'penyata bank',
    'debit',
    'kredit',
    'resit jualan',
  ];
  const assetKeywords = [
    'aset',
    'kew.pa',
    'kewpa',
    'no siri',
    'pendaftaran',
    'harta modal',
    'nilai rendah',
    'lokasi',
    'mengikut rekod',
    'sebenar',
    'penempatan',
    'sukj/',
    'pemeriksaan',
    'inventori',
    'peralatan',
  ];

  const hasForbidden = forbiddenKeywords.some((kw) => topText.includes(kw));
  const hasAssetSignal =
    assetKeywords.some((kw) => topText.includes(kw)) ||
    matrix.some((r) => Array.isArray(r) && r.some((c) => /SUKJ\/|HM-|AR-|KEW/i.test(String(c ?? ''))));

  if (hasForbidden && !hasAssetSignal) {
    return {
      success: false,
      error:
        'Smart Validation Guard menolak fail ini: Struktur lajur kelihatan seperti rekod bukan inventori aset (contoh: gaji/kehadiran/pelajar/kewangan). Sila muat naik fail Laporan Pemeriksaan Aset atau senarai KEW.PA SUK Johor.',
      fileName,
      tahunPemeriksaan: new Date().getFullYear(),
      formatDikesan: 'Jadual Inventori / Pemeriksaan Standard',
      rows: [],
      jumlahTypoDibetulkan: 0,
    };
  }

  if (!hasAssetSignal) {
    return {
      success: false,
      error:
        'Smart Validation Guard tidak menemui lajur berkaitan aset (seperti No Siri Pendaftaran, Jenis Aset Alih, Lokasi Mengikut Rekod atau Lokasi Sebenar). Sila semak format fail Excel/CSV anda.',
      fileName,
      tahunPemeriksaan: new Date().getFullYear(),
      formatDikesan: 'Jadual Inventori / Pemeriksaan Standard',
      rows: [],
      jumlahTypoDibetulkan: 0,
    };
  }

  const tahunPemeriksaan = detectYearFromText(fileName + ' ' + topText);
  const isHartaModalFile = /harta modal/i.test(fileName + ' ' + topText);

  // Locate header row (handles official SUK Johor 2-row merged header AND flat single-row headers)
  let headerRowIdx = -1;
  let isOfficialSukFormat = false;
  let colKod = -1;
  let colNama = -1;
  let colRekod = -1;
  let colSebenar = -1;
  let colKategori = -1;
  let colHarga = -1;
  let colStatus = -1;
  let colCatatan = -1;

  for (let i = 0; i < Math.min(15, matrix.length); i++) {
    const row = (matrix[i] || []).map((c) => cleanText(c).toLowerCase());
    const nextRow = (matrix[i + 1] || []).map((c) => cleanText(c).toLowerCase());

    // Check official SUK Johor 2-row merged format:
    // Row i: ["bil", "no siri pendaftaran", "jenis aset alih", "lokasi", ...]
    // Row i+1: ["", "", "", "mengikut rekod", "sebenar"]
    const hasNoSiri = row.some((c) => c.includes('no siri') || c.includes('pendaftaran') || c.includes('kod'));
    const hasNama = row.some((c) => c.includes('jenis aset') || c.includes('nama aset') || c.includes('keterangan'));
    const hasSubRekod = nextRow.some((c) => c.includes('mengikut rekod'));
    const hasSubSebenar = nextRow.some((c) => c.includes('sebenar'));

    if (hasNoSiri && hasNama && (hasSubRekod || hasSubSebenar)) {
      isOfficialSukFormat = true;
      headerRowIdx = i + 1;
      colKod = row.findIndex((c) => c.includes('no siri') || c.includes('pendaftaran') || c.includes('kod'));
      colNama = row.findIndex((c) => c.includes('jenis aset') || c.includes('nama aset') || c.includes('keterangan'));
      colRekod = nextRow.findIndex((c) => c.includes('mengikut rekod'));
      colSebenar = nextRow.findIndex((c) => c.includes('sebenar'));
      colStatus = row.findIndex((c) => c.includes('status') || c.includes('keadaan'));
      colCatatan = row.findIndex((c) => c.includes('catatan') || c.includes('nota'));
      colHarga = row.findIndex((c) => c.includes('harga') || c.includes('nilai'));
      break;
    }

    // Check flat single-row header format
    if (hasNoSiri || hasNama) {
      const flatRekod = row.findIndex(
        (c) => c.includes('mengikut rekod') || c.includes('lokasi rekod') || c.includes('unit penempatan') || c === 'unit' || c.includes('unit_nama')
      );
      const flatSebenar = row.findIndex(
        (c) => c.includes('lokasi sebenar') || c === 'sebenar' || c.includes('penempatan sebenar') || c.includes('lokasi fizikal')
      );
      if (flatRekod >= 0 || flatSebenar >= 0 || (hasNoSiri && hasNama)) {
        headerRowIdx = i;
        colKod = row.findIndex((c) => c.includes('kod') || c.includes('no siri') || c.includes('pendaftaran'));
        colNama = row.findIndex((c) => c.includes('nama aset') || c.includes('jenis aset') || c === 'nama' || c.includes('keterangan'));
        colRekod = flatRekod >= 0 ? flatRekod : row.findIndex((c) => c.includes('lokasi') || c.includes('unit'));
        colSebenar = flatSebenar;
        colKategori = row.findIndex((c) => c.includes('kategori') || c.includes('kew.pa') || c.includes('kewpa'));
        colHarga = row.findIndex((c) => c.includes('harga') || c.includes('nilai') || c.includes('kos'));
        colStatus = row.findIndex((c) => c.includes('status') || c.includes('keadaan'));
        colCatatan = row.findIndex((c) => c.includes('catatan') || c.includes('nota'));
        break;
      }
    }
  }

  // Fallback column indices if SUKJ codes found without recognizable header
  if (headerRowIdx < 0) {
    headerRowIdx = 0;
    colKod = 1;
    colNama = 2;
    colRekod = 3;
    colSebenar = 4;
  }

  const parsedRows: ParsedInspectionRow[] = [];
  let typoCount = 0;

  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const row = matrix[r];
    if (!Array.isArray(row)) continue;

    const rawKod = colKod >= 0 ? cleanText(row[colKod]) : '';
    const rawNama = colNama >= 0 ? cleanText(row[colNama]) : '';
    const rawRekod = colRekod >= 0 ? cleanText(row[colRekod]) : '';
    const rawSebenar = colSebenar >= 0 ? cleanText(row[colSebenar]) : '';
    const rawKat = colKategori >= 0 ? cleanText(row[colKategori]) : '';
    const rawHarga = colHarga >= 0 ? row[colHarga] : '';
    const rawStatus = colStatus >= 0 ? cleanText(row[colStatus]) : '';
    const rawCatatan = colCatatan >= 0 ? cleanText(row[colCatatan]) : '';

    // Skip empty / footer / subtotal / signature rows
    if (!rawKod && !rawNama) continue;
    if (/^(jumlah|disediakan|disemak|disahkan|tandatangan|tarikh|bil\.?$)/i.test(rawKod || rawNama)) continue;
    if (!rawNama && !/SUKJ\/|HM-|AR-/i.test(rawKod)) continue;

    // Clean typos in asset name
    const { cleaned: namaBersih, fixed: namaFixed } = fixCommonMalayTypos(rawNama || rawKod);
    if (namaFixed) typoCount++;

    // Determine KEW.PA category
    let kategoriKewpa: 'Harta Modal' | 'Aset Bernilai Rendah' = 'Aset Bernilai Rendah';
    if (/\/H\//i.test(rawKod) || /^HM-/i.test(rawKod) || /harta modal|kew\.pa-2/i.test(rawKat)) {
      kategoriKewpa = 'Harta Modal';
    } else if (/\/R\//i.test(rawKod) || /^AR-/i.test(rawKod) || /rendah|kew\.pa-3/i.test(rawKat)) {
      kategoriKewpa = 'Aset Bernilai Rendah';
    } else {
      const numericHarga = parseFloat(String(rawHarga || '').replace(/[^0-9.]/g, ''));
      if (!isNaN(numericHarga) && numericHarga >= 2000) {
        kategoriKewpa = 'Harta Modal';
      } else if (isHartaModalFile && !/\/R\//i.test(rawKod)) {
        kategoriKewpa = 'Harta Modal';
      }
    }

    const hargaAnggaran = parsePrice(rawHarga, kategoriKewpa);
    const kodKewpa =
      rawKod ||
      `SUKJ/SUKP1/${kategoriKewpa === 'Harta Modal' ? 'H' : 'R'}/${String(tahunPemeriksaan).slice(-2)}/${parsedRows.length + 1}`;

    // If standard asset table has no "Lokasi Sebenar" column, treat recorded location as actual unless catatan mentions otherwise
    let effectiveSebenar = rawSebenar;
    if (colSebenar < 0) {
      const notaMatch = rawCatatan.match(/lokasi sebenar\s*[:=-]\s*([^|;\n]+)/i);
      if (notaMatch) {
        effectiveSebenar = notaMatch[1].trim();
      } else if (/hilang/i.test(rawStatus)) {
        effectiveSebenar = 'Hilang / Tidak Ditemui';
      } else {
        effectiveSebenar = rawRekod;
      }
    }

    const locResult = classifyLocationAndDestination(rawRekod || 'Pejabat Setiausaha Kerajaan Johor', effectiveSebenar, rawStatus);
    if (locResult.notaPembersihan) typoCount++;

    const { kelasBarang, tahapKemudahalihan } = classifyAssetTypeAndMobility(namaBersih);

    let statusAset: 'Sedia' | 'Rosak' | 'Hilang' | 'Dipinjam' = 'Sedia';
    if (locResult.statusLokasi === 'Berisiko Hilang' || /hilang/i.test(rawStatus)) {
      statusAset = 'Hilang';
    } else if (/rosak|tidak berfungsi/i.test(rawStatus + ' ' + rawCatatan)) {
      statusAset = 'Rosak';
    } else if (/pinjam/i.test(rawStatus)) {
      statusAset = 'Dipinjam';
    }

    parsedRows.push({
      rowIndex: parsedRows.length + 1,
      kodKewpa,
      namaAset: namaBersih,
      kategoriKewpa,
      hargaAnggaran,
      tarikhBeli: `${tahunPemeriksaan}-01-15`,
      lokasiRekodAsal: rawRekod || locResult.unitRekod.nama,
      unitRekodKod: locResult.unitRekod.kod,
      unitRekodNama: locResult.unitRekod.nama,
      lokasiSebenarAsal: effectiveSebenar,
      lokasiSebenarBersih: locResult.lokasiSebenarBersih,
      unitSebenarKod: locResult.unitSebenar ? locResult.unitSebenar.kod : null,
      statusLokasi: locResult.statusLokasi,
      zonDestinasi: locResult.zonDestinasi,
      kelasBarang,
      tahapKemudahalihan,
      statusAset,
      catatan: rawCatatan || `Pemeriksaan ${tahunPemeriksaan} | Lokasi Sebenar: ${locResult.lokasiSebenarBersih}`,
      notaPembersihan: locResult.notaPembersihan,
    });
  }

  if (parsedRows.length === 0) {
    return {
      success: false,
      error: 'Tiada baris aset sah ditemui dalam fail ini. Sila pastikan jadual mempunyai rekod aset yang lengkap.',
      fileName,
      tahunPemeriksaan,
      formatDikesan: isOfficialSukFormat ? 'Laporan Pemeriksaan Rasmi SUK Johor' : 'Jadual Inventori / Pemeriksaan Standard',
      rows: [],
      jumlahTypoDibetulkan: 0,
    };
  }

  return {
    success: true,
    fileName,
    tahunPemeriksaan,
    formatDikesan: isOfficialSukFormat ? 'Laporan Pemeriksaan Rasmi SUK Johor' : 'Jadual Inventori / Pemeriksaan Standard',
    rows: parsedRows,
    jumlahTypoDibetulkan: typoCount,
  };
}
