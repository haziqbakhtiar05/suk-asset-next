'use server';

import { revalidatePath } from 'next/cache';
import * as XLSX from 'xlsx';
import { GoogleGenAI } from '@google/genai';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';
import { ensureImportAiTable, getAllUnits } from '@/lib/data';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface AnalyzedRow {
  rowIndex: number;
  selected: boolean;
  jenis_rekod: 'aset' | 'pinjaman' | 'kerosakan';
  // Fields for Aset
  aset_kod_kewpa: string;
  aset_nama: string;
  aset_jenama: string;
  aset_model: string;
  aset_nosiri: string;
  aset_tarikh_beli: string;
  aset_harga: number;
  aset_kategori: 'Harta Modal' | 'Aset Bernilai Rendah';
  unit_nama_atau_kod: string;
  unit_id: number;
  aset_status: 'Sedia' | 'Rosak' | 'Hilang' | 'Dipinjam';
  aset_nota: string;
  // Fields for Pinjaman
  peminjam_nama?: string;
  tarikh_pinjam?: string;
  tarikh_pulang_dijangka?: string;
  // Fields for Kerosakan
  tarikh_kerosakan?: string;
  jenis_kerosakan?: string;
  kos_baiki?: number;
  tempoh_baikipulih?: number;
  // Quality flags
  amaran?: string;
}

export interface AiSummaryResult {
  success: boolean;
  error?: string;
  fileName?: string;
  modAnalisis?: 'Gemini 3.8 Flash AI' | 'Analisis Pintar Tempatan (Tanpa API Key)';
  jenisDataUtama?: 'aset' | 'pinjaman' | 'kerosakan' | 'bercampur';
  ringkasanEksekutif?: string;
  statistik?: {
    jumlahRekod: number;
    rekodAset: number;
    rekodPinjaman: number;
    rekodKerosakan: number;
    hartaModal: number;
    asetBernilaiRendah: number;
    jumlahNilaiRM: number;
    jumlahKosBaikiRM: number;
  };
  pecahanUnit?: { unit: string; jumlah: number; nilai: number }[];
  isuKualiti?: string[];
  cadanganTindakan?: string[];
  rows?: AnalyzedRow[];
}

function normalizeDate(val: unknown): string {
  if (!val) return new Date().toISOString().split('T')[0];
  if (typeof val === 'number') {
    // Excel serial date
    const utcDays = Math.floor(val - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
  }
  const str = String(val).trim();
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }
  return new Date().toISOString().split('T')[0];
}

function parseNumber(val: unknown): number {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  const cleaned = String(val).replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

function matchUnitId(
  unitHint: string,
  units: { unit_id: number; unit_kod: string; unit_nama: string }[]
): { unit_id: number; unit_nama: string } {
  if (!units.length) return { unit_id: 1, unit_nama: 'Unit Pentadbiran' };
  const q = (unitHint || '').toLowerCase().trim();
  if (!q) return { unit_id: units[0].unit_id, unit_nama: units[0].unit_nama };

  const exact = units.find(
    (u) =>
      u.unit_kod.toLowerCase() === q ||
      u.unit_nama.toLowerCase() === q ||
      u.unit_nama.toLowerCase().includes(q) ||
      q.includes(u.unit_kod.toLowerCase()) ||
      q.includes(u.unit_nama.toLowerCase().replace('unit ', ''))
  );
  if (exact) return { unit_id: exact.unit_id, unit_nama: exact.unit_nama };
  return { unit_id: units[0].unit_id, unit_nama: units[0].unit_nama };
}

function fallbackAnalyzeRows(
  rawRows: Record<string, unknown>[],
  units: { unit_id: number; unit_kod: string; unit_nama: string }[]
): Omit<AiSummaryResult, 'success' | 'fileName'> {
  const mapped: AnalyzedRow[] = rawRows.map((raw, idx) => {
    const entries = Object.entries(raw);
    const getVal = (patterns: string[]) => {
      for (const [k, v] of entries) {
        const lk = k.toLowerCase();
        if (patterns.some((p) => lk.includes(p)) && v !== null && v !== undefined && String(v).trim() !== '') {
          return String(v).trim();
        }
      }
      return '';
    };

    const peminjam = getVal(['peminjam', 'borrower', 'dipinjam oleh']);
    const kerosakan = getVal(['kerosakan', 'damage', 'punca', 'rosak']);
    const jenisRaw = getVal(['jenis_rekod', 'jenis rekod', 'type']).toLowerCase();

    let jenis_rekod: 'aset' | 'pinjaman' | 'kerosakan' = 'aset';
    if (jenisRaw.includes('pinjam') || (peminjam && !getVal(['harga', 'price', 'kos asal']))) {
      jenis_rekod = 'pinjaman';
    } else if (jenisRaw.includes('rosak') || (kerosakan && !getVal(['harga', 'price']))) {
      jenis_rekod = 'kerosakan';
    }

    const kod = getVal(['kod', 'kewpa', 'code', 'no_siri_pendaftaran']) || `KEWPA-IMP-${new Date().getFullYear()}-${String(idx + 1).padStart(3, '0')}`;
    const nama = getVal(['nama_aset', 'nama aset', 'nama', 'item', 'peralatan', 'aset', 'description']) || 'Aset Import';
    const harga = parseNumber(getVal(['harga', 'price', 'nilai', 'cost', 'kos_asal']));
    const unitHint = getVal(['unit', 'bahagian', 'jabatan', 'penempatan', 'lokasi']);
    const matchedUnit = matchUnitId(unitHint, units);

    const statusRaw = getVal(['status']).toLowerCase();
    let aset_status: 'Sedia' | 'Rosak' | 'Hilang' | 'Dipinjam' = 'Sedia';
    if (statusRaw.includes('rosak')) aset_status = 'Rosak';
    else if (statusRaw.includes('hilang')) aset_status = 'Hilang';
    else if (statusRaw.includes('pinjam')) aset_status = 'Dipinjam';

    const aset_kategori: 'Harta Modal' | 'Aset Bernilai Rendah' =
      harga >= 2000 ? 'Harta Modal' : 'Aset Bernilai Rendah';

    const amaranList: string[] = [];
    if (jenis_rekod === 'aset' && harga <= 0) amaranList.push('Harga RM0.00');
    if (!getVal(['kod', 'kewpa', 'code'])) amaranList.push('Kod KEW.PA dijana automatik');

    return {
      rowIndex: idx + 1,
      selected: true,
      jenis_rekod,
      aset_kod_kewpa: kod,
      aset_nama: nama,
      aset_jenama: getVal(['jenama', 'brand']) || '-',
      aset_model: getVal(['model']) || '-',
      aset_nosiri: getVal(['siri', 'serial', 'nosiri']) || '-',
      aset_tarikh_beli: normalizeDate(getVal(['tarikh_beli', 'tarikh beli', 'date', 'perolehan'])),
      aset_harga: harga,
      aset_kategori,
      unit_nama_atau_kod: matchedUnit.unit_nama,
      unit_id: matchedUnit.unit_id,
      aset_status,
      aset_nota: getVal(['nota', 'catatan', 'note', 'remark']) || 'Diimport melalui modul AI CSV/Excel',
      peminjam_nama: peminjam || undefined,
      tarikh_pinjam: jenis_rekod === 'pinjaman' ? normalizeDate(getVal(['tarikh_pinjam', 'tarikh pinjam'])) : undefined,
      tarikh_pulang_dijangka: jenis_rekod === 'pinjaman' ? normalizeDate(getVal(['tarikh_pulang', 'jangka', 'return'])) : undefined,
      tarikh_kerosakan: jenis_rekod === 'kerosakan' ? normalizeDate(getVal(['tarikh_kerosakan', 'tarikh rosak'])) : undefined,
      jenis_kerosakan: kerosakan || undefined,
      kos_baiki: jenis_rekod === 'kerosakan' ? parseNumber(getVal(['kos_baiki', 'kos', 'repair'])) : undefined,
      tempoh_baikipulih: 7,
      amaran: amaranList.length > 0 ? amaranList.join(', ') : undefined,
    };
  });

  return buildSummaryFromRows(mapped, 'Analisis Pintar Tempatan (Tanpa API Key)');
}

function buildSummaryFromRows(
  rows: AnalyzedRow[],
  modAnalisis: 'Gemini 3.8 Flash AI' | 'Analisis Pintar Tempatan (Tanpa API Key)',
  aiSummary?: {
    ringkasanEksekutif?: string;
    isuKualiti?: string[];
    cadanganTindakan?: string[];
  }
): Omit<AiSummaryResult, 'success' | 'fileName'> {
  const rekodAset = rows.filter((r) => r.jenis_rekod === 'aset').length;
  const rekodPinjaman = rows.filter((r) => r.jenis_rekod === 'pinjaman').length;
  const rekodKerosakan = rows.filter((r) => r.jenis_rekod === 'kerosakan').length;
  const hartaModal = rows.filter((r) => r.jenis_rekod === 'aset' && r.aset_harga >= 2000).length;
  const asetBernilaiRendah = rows.filter((r) => r.jenis_rekod === 'aset' && r.aset_harga < 2000).length;
  const jumlahNilaiRM = rows
    .filter((r) => r.jenis_rekod === 'aset')
    .reduce((sum, r) => sum + Number(r.aset_harga || 0), 0);
  const jumlahKosBaikiRM = rows
    .filter((r) => r.jenis_rekod === 'kerosakan')
    .reduce((sum, r) => sum + Number(r.kos_baiki || 0), 0);

  let jenisDataUtama: 'aset' | 'pinjaman' | 'kerosakan' | 'bercampur' = 'aset';
  const typesCount = [rekodAset > 0, rekodPinjaman > 0, rekodKerosakan > 0].filter(Boolean).length;
  if (typesCount > 1) jenisDataUtama = 'bercampur';
  else if (rekodPinjaman > 0) jenisDataUtama = 'pinjaman';
  else if (rekodKerosakan > 0) jenisDataUtama = 'kerosakan';

  const unitMap = new Map<string, { jumlah: number; nilai: number }>();
  for (const r of rows) {
    const key = r.unit_nama_atau_kod || 'Lain-lain';
    const cur = unitMap.get(key) || { jumlah: 0, nilai: 0 };
    cur.jumlah += 1;
    cur.nilai += Number(r.aset_harga || 0);
    unitMap.set(key, cur);
  }
  const pecahanUnit = Array.from(unitMap.entries()).map(([unit, v]) => ({
    unit,
    jumlah: v.jumlah,
    nilai: v.nilai,
  }));

  const defaultSummary = `Fail mengandungi ${rows.length} rekod (${rekodAset} aset, ${rekodPinjaman} pinjaman, ${rekodKerosakan} kerosakan) dengan jumlah nilai perolehan RM ${jumlahNilaiRM.toLocaleString('ms-MY', { minimumFractionDigits: 2 })}. Kategori KEW.PA telah dikelaskan secara automatik (${hartaModal} Harta Modal, ${asetBernilaiRendah} Aset Bernilai Rendah).`;

  const autoIssues: string[] = [];
  const zeroPriceCount = rows.filter((r) => r.jenis_rekod === 'aset' && r.aset_harga <= 0).length;
  if (zeroPriceCount > 0) {
    autoIssues.push(`${zeroPriceCount} rekod aset mempunyai nilai harga RM0.00 atau kosong.`);
  }
  const damagedCount = rows.filter((r) => r.aset_status === 'Rosak' || r.jenis_rekod === 'kerosakan').length;
  if (damagedCount > 0) {
    autoIssues.push(`${damagedCount} rekod melibatkan status kerosakan yang memerlukan perhatian penyelenggaraan.`);
  }

  return {
    modAnalisis,
    jenisDataUtama,
    ringkasanEksekutif: aiSummary?.ringkasanEksekutif || defaultSummary,
    statistik: {
      jumlahRekod: rows.length,
      rekodAset,
      rekodPinjaman,
      rekodKerosakan,
      hartaModal,
      asetBernilaiRendah,
      jumlahNilaiRM,
      jumlahKosBaikiRM,
    },
    pecahanUnit,
    isuKualiti: aiSummary?.isuKualiti?.length ? aiSummary.isuKualiti : autoIssues,
    cadanganTindakan: aiSummary?.cadanganTindakan?.length
      ? aiSummary.cadanganTindakan
      : [
          'Semak senarai pratonton dan pastikan Kod KEW.PA tidak bertindih sebelum pengesahan.',
          'Sahkan penempatan unit bagi setiap aset sebelum menekan butang import ke pangkalan data.',
        ],
    rows,
  };
}

export async function analyzeSpreadsheetWithAIAction(formData: FormData): Promise<AiSummaryResult> {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Akses ditolak. Hanya Admin dibenarkan menggunakan modul Import & Ringkasan AI.' };
  }

  const file = formData.get('file') as File | null;
  const customApiKey = (formData.get('api_key') as string | null)?.trim();

  if (!file || file.size === 0) {
    return { success: false, error: 'Sila pilih fail CSV atau Excel (.xlsx / .xls) terlebih dahulu.' };
  }

  const fileName = file.name;
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (!['csv', 'xlsx', 'xls'].includes(ext || '')) {
    return { success: false, error: 'Format fail tidak disokong. Sila muat naik fail .csv, .xlsx, atau .xls sahaja.' };
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return { success: false, error: 'Fail hamparan tidak mengandungi sebarang helaian data.' };
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

    if (!rawRows || rawRows.length === 0) {
      return { success: false, error: 'Fail yang dimuat naik adalah kosong (tiada baris data ditemui).' };
    }

    // Cap at 150 rows per batch for fast analysis
    const limitedRows = rawRows.slice(0, 150);
    const units = await getAllUnits();
    const unitListText = units.map((u) => `${u.unit_id}: ${u.unit_kod} - ${u.unit_nama}`).join('\n');

    const apiKey = customApiKey || process.env.GEMINI_API_KEY?.trim();

    if (apiKey) {
      try {
        const client = new GoogleGenAI({ apiKey });
        const prompt = `Anda ialah penganalisis data aset kerajaan (SUK Johor, Malaysia) mengikut piawaian KEW.PA.
Analisa data JSON daripada fail "${fileName}" berikut. Data ini mungkin mengandungi rekod Aset Baharu, Pinjaman Aset, Kerosakan, atau bercampur.

Senarai Unit Rasmi di SUK Johor:
${unitListText}

Data Input (${limitedRows.length} baris):
${JSON.stringify(limitedRows)}

Tugas anda:
1. Kenal pasti setiap baris sebagai "aset", "pinjaman", atau "kerosakan".
2. Padankan nama kolum yang tidak seragam ke medan piawai kami:
   - aset_kod_kewpa (jika tiada, jana kod cadangan KEWPA-IMP-2026-XXX)
   - aset_nama
   - aset_jenama
   - aset_model
   - aset_nosiri
   - aset_tarikh_beli (format YYYY-MM-DD)
   - aset_harga (nombor sahaja, tanpa RM)
   - unit_nama_atau_kod (padankan dengan salah satu unit rasmi di atas jika berkaitan)
   - aset_status ("Sedia", "Rosak", "Hilang", atau "Dipinjam")
   - aset_nota
   - Jika pinjaman: peminjam_nama, tarikh_pinjam (YYYY-MM-DD), tarikh_pulang_dijangka (YYYY-MM-DD)
   - Jika kerosakan: tarikh_kerosakan (YYYY-MM-DD), jenis_kerosakan, kos_baiki (nombor), tempoh_baikipulih (hari)
   - amaran (nyatakan jika ada maklumat meragukan seperti harga 0 atau medan wajib kosong)
3. Tulis ringkasan eksekutif, senarai isu kualiti data, dan cadangan tindakan dalam Bahasa Melayu yang profesional.

Pulangkan HANYA objek JSON yang sah tanpa teks lain mengikut struktur ini:
{
  "ringkasanEksekutif": "string",
  "isuKualiti": ["string"],
  "cadanganTindakan": ["string"],
  "rows": [
    {
      "jenis_rekod": "aset" | "pinjaman" | "kerosakan",
      "aset_kod_kewpa": "string",
      "aset_nama": "string",
      "aset_jenama": "string",
      "aset_model": "string",
      "aset_nosiri": "string",
      "aset_tarikh_beli": "YYYY-MM-DD",
      "aset_harga": 0,
      "unit_nama_atau_kod": "string",
      "aset_status": "Sedia" | "Rosak" | "Hilang" | "Dipinjam",
      "aset_nota": "string",
      "peminjam_nama": "string",
      "tarikh_pinjam": "YYYY-MM-DD",
      "tarikh_pulang_dijangka": "YYYY-MM-DD",
      "tarikh_kerosakan": "YYYY-MM-DD",
      "jenis_kerosakan": "string",
      "kos_baiki": 0,
      "tempoh_baikipulih": 7,
      "amaran": "string"
    }
  ]
}`;

        const interaction = await client.interactions.create({
          model: 'gemini-3.8-flash',
          input: prompt,
        });

        const rawText = (interaction.output_text || '').trim();
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (Array.isArray(parsed.rows) && parsed.rows.length > 0) {
            const normalizedRows: AnalyzedRow[] = parsed.rows.map((r: Record<string, unknown>, idx: number) => {
              const harga = parseNumber(r.aset_harga);
              const matchedUnit = matchUnitId(String(r.unit_nama_atau_kod || ''), units);
              const jenis_rekod =
                r.jenis_rekod === 'pinjaman' || r.jenis_rekod === 'kerosakan' ? r.jenis_rekod : 'aset';
              const statusRaw = String(r.aset_status || 'Sedia');
              const aset_status: 'Sedia' | 'Rosak' | 'Hilang' | 'Dipinjam' =
                statusRaw === 'Rosak' || statusRaw === 'Hilang' || statusRaw === 'Dipinjam'
                  ? statusRaw
                  : 'Sedia';

              return {
                rowIndex: idx + 1,
                selected: true,
                jenis_rekod,
                aset_kod_kewpa: String(r.aset_kod_kewpa || `KEWPA-AI-${idx + 1}`).trim(),
                aset_nama: String(r.aset_nama || 'Aset Import').trim(),
                aset_jenama: String(r.aset_jenama || '-').trim(),
                aset_model: String(r.aset_model || '-').trim(),
                aset_nosiri: String(r.aset_nosiri || '-').trim(),
                aset_tarikh_beli: normalizeDate(r.aset_tarikh_beli),
                aset_harga: harga,
                // Strict KEW.PA enforcement — never trust AI to guess category
                aset_kategori: harga >= 2000 ? 'Harta Modal' : 'Aset Bernilai Rendah',
                unit_nama_atau_kod: matchedUnit.unit_nama,
                unit_id: matchedUnit.unit_id,
                aset_status,
                aset_nota: String(r.aset_nota || 'Diimport melalui Gemini AI').trim(),
                peminjam_nama: r.peminjam_nama ? String(r.peminjam_nama) : undefined,
                tarikh_pinjam: r.tarikh_pinjam ? normalizeDate(r.tarikh_pinjam) : undefined,
                tarikh_pulang_dijangka: r.tarikh_pulang_dijangka
                  ? normalizeDate(r.tarikh_pulang_dijangka)
                  : undefined,
                tarikh_kerosakan: r.tarikh_kerosakan ? normalizeDate(r.tarikh_kerosakan) : undefined,
                jenis_kerosakan: r.jenis_kerosakan ? String(r.jenis_kerosakan) : undefined,
                kos_baiki: r.kos_baiki ? parseNumber(r.kos_baiki) : undefined,
                tempoh_baikipulih: r.tempoh_baikipulih ? Number(r.tempoh_baikipulih) : 7,
                amaran: r.amaran ? String(r.amaran) : undefined,
              };
            });

            const summary = buildSummaryFromRows(normalizedRows, 'Gemini 3.8 Flash AI', {
              ringkasanEksekutif: parsed.ringkasanEksekutif,
              isuKualiti: Array.isArray(parsed.isuKualiti) ? parsed.isuKualiti : undefined,
              cadanganTindakan: Array.isArray(parsed.cadanganTindakan) ? parsed.cadanganTindakan : undefined,
            });

            return {
              success: true,
              fileName,
              ...summary,
            };
          }
        }
      } catch (aiErr) {
        console.warn('Gemini API fallback triggered:', aiErr);
      }
    }

    // Fallback smart analysis when no API key is set or API unavailable
    const fallback = fallbackAnalyzeRows(limitedRows, units);
    return {
      success: true,
      fileName,
      ...fallback,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal membaca fail';
    return { success: false, error: 'Ralat memproses fail: ' + msg };
  }
}

export async function confirmImportToDatabaseAction(payload: {
  fileName: string;
  modAnalisis: string;
  jenisDataUtama: string;
  ringkasanEksekutif: string;
  rows: AnalyzedRow[];
}): Promise<{
  success: boolean;
  insertedCount?: number;
  skippedCount?: number;
  message?: string;
  error?: string;
}> {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Hanya Admin dibenarkan mengesahkan import ke pangkalan data.' };
  }

  const selectedRows = payload.rows.filter((r) => r.selected);
  if (selectedRows.length === 0) {
    return { success: false, error: 'Tiada baris dipilih untuk dimasukkan ke pangkalan data.' };
  }

  let insertedCount = 0;
  let skippedCount = 0;
  let totalNilai = 0;

  try {
    await ensureImportAiTable();

    for (const row of selectedRows) {
      try {
        if (row.jenis_rekod === 'aset') {
          const [existing] = await pool.query<RowDataPacket[]>(
            'SELECT aset_id FROM tbl_aset WHERE aset_kod_kewpa = ? LIMIT 1',
            [row.aset_kod_kewpa]
          );

          if (existing && existing.length > 0) {
            skippedCount++;
            continue;
          }

          const harga = Number(row.aset_harga || 0);
          const kategori: 'Harta Modal' | 'Aset Bernilai Rendah' =
            harga >= 2000 ? 'Harta Modal' : 'Aset Bernilai Rendah';

          await pool.query<ResultSetHeader>(
            `INSERT INTO tbl_aset 
             (aset_kod_kewpa, aset_nama, aset_kategori, aset_jenama, aset_model, aset_nosiri, aset_tarikh_beli, aset_harga, aset_status, unit_id_penempatan, aset_nota) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              row.aset_kod_kewpa,
              row.aset_nama,
              kategori,
              row.aset_jenama || '-',
              row.aset_model || '-',
              row.aset_nosiri || '-',
              row.aset_tarikh_beli || new Date().toISOString().split('T')[0],
              harga,
              row.aset_status || 'Sedia',
              row.unit_id || 1,
              row.aset_nota || 'Diimport melalui AI CSV/Excel',
            ]
          );
          insertedCount++;
          totalNilai += harga;
        } else if (row.jenis_rekod === 'pinjaman') {
          const [asetRows] = await pool.query<RowDataPacket[]>(
            'SELECT aset_id, aset_status FROM tbl_aset WHERE aset_kod_kewpa = ? LIMIT 1',
            [row.aset_kod_kewpa]
          );

          if (!asetRows || asetRows.length === 0 || asetRows[0].aset_status !== 'Sedia') {
            skippedCount++;
            continue;
          }

          const asetId = asetRows[0].aset_id;
          await pool.query<ResultSetHeader>(
            `INSERT INTO tbl_pinjaman 
             (aset_id, peminjam_nama, unit_peminjam_id, tarikh_pinjam, tarikh_pulang_dijangka, status, nota_pinjaman) 
             VALUES (?, ?, ?, ?, ?, 'Aktif', ?)`,
            [
              asetId,
              row.peminjam_nama || 'Pegawai SUK',
              row.unit_id || 1,
              row.tarikh_pinjam || new Date().toISOString().split('T')[0],
              row.tarikh_pulang_dijangka || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
              row.aset_nota || 'Diimport melalui AI CSV/Excel',
            ]
          );
          await pool.query("UPDATE tbl_aset SET aset_status = 'Dipinjam' WHERE aset_id = ?", [asetId]);
          insertedCount++;
        } else if (row.jenis_rekod === 'kerosakan') {
          const [asetRows] = await pool.query<RowDataPacket[]>(
            'SELECT aset_id FROM tbl_aset WHERE aset_kod_kewpa = ? LIMIT 1',
            [row.aset_kod_kewpa]
          );

          if (!asetRows || asetRows.length === 0) {
            skippedCount++;
            continue;
          }

          const asetId = asetRows[0].aset_id;
          await pool.query(
            `INSERT INTO tbl_history_kerosakan 
             (aset_id, tarikh_kerosakan, jenis_kerosakan, kos_baiki, tempoh_baikipulih, status_pembaikan, reported_by) 
             VALUES (?, ?, ?, ?, ?, 'Dalam Pembaikan', ?)`,
            [
              asetId,
              row.tarikh_kerosakan || new Date().toISOString().split('T')[0],
              row.jenis_kerosakan || 'Kerosakan diimport melalui AI',
              Number(row.kos_baiki || 0),
              Number(row.tempoh_baikipulih || 7),
              session.userId,
            ]
          );
          await pool.query("UPDATE tbl_aset SET aset_status = 'Rosak' WHERE aset_id = ?", [asetId]);
          insertedCount++;
        }
      } catch {
        skippedCount++;
      }
    }

    await pool.query(
      `INSERT INTO tbl_import_ai_log 
       (nama_fail, jenis_data, jumlah_rekod, rekod_berjaya, jumlah_nilai, ringkasan_ai, mod_analisis, imported_by, imported_by_nama) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.fileName,
        payload.jenisDataUtama,
        selectedRows.length,
        insertedCount,
        totalNilai,
        payload.ringkasanEksekutif,
        payload.modAnalisis,
        session.userId,
        session.nama,
      ]
    );

    revalidatePath('/admin/dashboard');
    revalidatePath('/carian-aset');
    revalidatePath('/admin/pinjaman-aset');
    revalidatePath('/admin/import-ai');

    return {
      success: true,
      insertedCount,
      skippedCount,
      message: `Berjaya memasukkan ${insertedCount} rekod ke dalam pangkalan data${skippedCount > 0 ? ` (${skippedCount} rekod dilangkau kerana duplikat/tidak sepadan)` : ''}.`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat pangkalan data';
    return { success: false, error: 'Gagal menyimpan data import: ' + msg };
  }
}
