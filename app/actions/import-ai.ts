'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';
import {
  ensureImportAiTable,
  ensureMlReportTables,
  getAllUnits,
  getHistoricalFrequencyMap,
  getHistoricalTrainingSamples,
} from '@/lib/data';
import { BASELINE_SUK_2025 } from '@/lib/ml/baseline-suk-2025';
import {
  classifyAssetTypeAndMobility,
  classifyLocationAndDestination,
  parseInspectionReportBuffer,
  type ParsedInspectionRow,
} from '@/lib/ml/report-parser';
import {
  analyzeAndPredictReport,
  type AssetMlPrediction,
  type ReportMlAnalyticsResult,
} from '@/lib/ml/placement-ml-engine';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

/**
 * 1. Analyze 1 or more uploaded Excel/CSV inspection reports using 100% Local Machine Learning
 * (Random Forest + Decision Tree + Naive Bayes + Top-3 Destination Predictor — ZERO external APIs)
 */
export async function analyzeReportMlAction(formData: FormData): Promise<ReportMlAnalyticsResult> {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return makeErrorResult('Akses ditolak. Hanya pentadbir (Admin) dibenarkan menjalankan analitik & ramalan ML.');
  }

  const uploadedFiles = formData
    .getAll('file')
    .filter((item): item is File => item instanceof File && item.size > 0);

  if (uploadedFiles.length === 0) {
    return makeErrorResult('Sila pilih sekurang-kurangnya satu fail Laporan Pemeriksaan Excel (.xlsx / .xls) atau CSV.');
  }

  const allParsedRows: ParsedInspectionRow[] = [];
  const fileNames: string[] = [];
  let totalTyposFixed = 0;
  let detectedYear = new Date().getFullYear();
  let formatLabel = 'Laporan Pemeriksaan Rasmi SUK Johor';

  for (const file of uploadedFiles) {
    if (file.size > 10 * 1024 * 1024) {
      return makeErrorResult(`Saiz fail "${file.name}" melebihi had maksimum 10MB.`);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const parsed = parseInspectionReportBuffer(buffer, file.name);

    if (!parsed.success) {
      return makeErrorResult(parsed.error || `Gagal memproses fail "${file.name}".`, file.name);
    }

    fileNames.push(file.name);
    totalTyposFixed += parsed.jumlahTypoDibetulkan;
    detectedYear = parsed.tahunPemeriksaan;
    formatLabel = parsed.formatDikesan;

    for (const r of parsed.rows) {
      allParsedRows.push({
        ...r,
        rowIndex: allParsedRows.length + 1,
      });
    }
  }

  if (allParsedRows.length === 0) {
    return makeErrorResult('Tiada baris aset sah ditemui dalam fail yang dimuat naik.');
  }

  // Pull saved multi-report history from MySQL so ML engine incorporates repeat frequency
  const [historicalSamples, historicalFrequencyMap] = await Promise.all([
    getHistoricalTrainingSamples(1500),
    getHistoricalFrequencyMap(),
  ]);

  const combinedName =
    fileNames.length === 1 ? fileNames[0] : `${fileNames[0]} (+${fileNames.length - 1} fail lain)`;

  return analyzeAndPredictReport({
    fileName: combinedName,
    tahunPemeriksaan: detectedYear,
    formatDikesan: formatLabel,
    jumlahTypoDibetulkan: totalTyposFixed,
    rows: allParsedRows,
    historicalSamples,
    historicalFrequencyMap,
  });
}

/**
 * 2. Run live ML Analytics & Forecast directly on the 215 real 2025 SUK Johor baseline records
 * (Instant exploration & Viva demo mode without requiring manual file selection)
 */
export async function loadBaselineDemoMlAction(): Promise<ReportMlAnalyticsResult> {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return makeErrorResult('Akses ditolak. Hanya pentadbir (Admin) dibenarkan.');
  }

  let typoCount = 0;
  const rows: ParsedInspectionRow[] = BASELINE_SUK_2025.map((item, idx) => {
    const loc = classifyLocationAndDestination(item.rekod, item.sebenar);
    if (loc.notaPembersihan) typoCount++;
    const { kelasBarang, tahapKemudahalihan } = classifyAssetTypeAndMobility(item.nama);
    return {
      rowIndex: idx + 1,
      kodKewpa: item.kod,
      namaAset: item.nama,
      kategoriKewpa: item.kategori,
      hargaAnggaran: item.kategori === 'Harta Modal' ? 2800 : 450,
      tarikhBeli: '2025-01-15',
      lokasiRekodAsal: item.rekod,
      unitRekodKod: loc.unitRekod.kod,
      unitRekodNama: loc.unitRekod.nama,
      lokasiSebenarAsal: item.sebenar,
      lokasiSebenarBersih: loc.lokasiSebenarBersih,
      unitSebenarKod: loc.unitSebenar ? loc.unitSebenar.kod : null,
      statusLokasi: loc.statusLokasi,
      zonDestinasi: loc.zonDestinasi,
      kelasBarang,
      tahapKemudahalihan,
      statusAset: loc.statusLokasi === 'Berisiko Hilang' ? 'Hilang' : 'Sedia',
      catatan: `Pemeriksaan 2025 | Lokasi Sebenar: ${loc.lokasiSebenarBersih}`,
      notaPembersihan: loc.notaPembersihan,
    };
  });

  const [historicalSamples, historicalFrequencyMap] = await Promise.all([
    getHistoricalTrainingSamples(1500),
    getHistoricalFrequencyMap(),
  ]);

  return analyzeAndPredictReport({
    fileName: 'Data Rasmi Pemeriksaan SUK Johor 2025 (Harta Modal + Nilai Rendah)',
    tahunPemeriksaan: 2025,
    formatDikesan: 'Laporan Pemeriksaan Rasmi SUK Johor',
    jumlahTypoDibetulkan: typoCount,
    rows,
    historicalSamples,
    historicalFrequencyMap,
  });
}

/**
 * 3. Save Analyzed Inspection Report Snapshot to MySQL (tbl_laporan_pemeriksaan & tbl_rekod_pemeriksaan)
 * for multi-report repeat frequency tracking, plus optional sync/import into tbl_aset.
 */
export async function saveReportAndImportAction(payload: {
  fileName: string;
  tahunPemeriksaan: number;
  ringkasanMl: string;
  ketepatanModelCv: number;
  statistik: ReportMlAnalyticsResult['statistik'];
  predictions: AssetMlPrediction[];
  syncToInventory: boolean;
}): Promise<{
  success: boolean;
  laporanId?: number;
  savedSnapshotCount?: number;
  inventoryInserted?: number;
  inventoryUpdated?: number;
  message?: string;
  error?: string;
}> {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Akses ditolak. Hanya pentadbir dibenarkan menyimpan rekod laporan.' };
  }

  if (!payload.predictions || payload.predictions.length === 0) {
    return { success: false, error: 'Tiada rekod analisis untuk disimpan.' };
  }

  try {
    await ensureMlReportTables();
    await ensureImportAiTable();

    // 1. Insert batch header into tbl_laporan_pemeriksaan
    const [batchRes] = await pool.query<ResultSetHeader>(
      `INSERT INTO tbl_laporan_pemeriksaan
       (nama_fail, tahun_pemeriksaan, jumlah_rekod, jumlah_selari, jumlah_tidak_selari,
        jumlah_berisiko_hilang, kadar_ketidakselarasan, purata_risiko_ml, ketepatan_model_cv,
        ringkasan_ml, uploaded_by, uploaded_by_nama)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.fileName,
        payload.tahunPemeriksaan,
        payload.statistik.jumlahRekod,
        payload.statistik.selari,
        payload.statistik.beradaDiTempatLain,
        payload.statistik.berisikoHilang,
        payload.statistik.kadarKetidakselarasan,
        payload.statistik.purataSkorRisikoML,
        payload.ketepatanModelCv,
        payload.ringkasanMl,
        session.userId,
        session.nama,
      ]
    );
    const laporanId = batchRes.insertId;

    // 2. Bulk insert inspection rows into tbl_rekod_pemeriksaan (powers multi-report frequency tracking!)
    const chunkSize = 100;
    for (let i = 0; i < payload.predictions.length; i += chunkSize) {
      const chunk = payload.predictions.slice(i, i + chunkSize);
      const placeholders = chunk.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
      const values: unknown[] = [];
      for (const p of chunk) {
        const topDest = p.destinasiRamalan[0]
          ? `${p.destinasiRamalan[0].lokasi} (${p.destinasiRamalan[0].kebarangkalian}%)`
          : null;
        values.push(
          laporanId,
          p.kodKewpa,
          p.namaAset,
          p.kategoriKewpa,
          p.kelasBarang,
          p.tahapKemudahalihan,
          p.unitRekodKod,
          p.unitRekodNama,
          p.lokasiSebenarBersih,
          p.zonDestinasi,
          p.statusLokasi,
          p.skorRisiko,
          p.tahapRisiko,
          topDest
        );
      }
      await pool.query(
        `INSERT INTO tbl_rekod_pemeriksaan
         (laporan_id, aset_kod_kewpa, aset_nama, aset_kategori, kelas_barang, tahap_kemudahalihan,
          unit_rekod_kod, unit_rekod_nama, lokasi_sebenar, zon_destinasi, status_lokasi,
          skor_risiko_ml, tahap_risiko, destinasi_ramalan_1)
         VALUES ${placeholders}`,
        values
      );
    }

    // 3. Optional sync/upsert into main tbl_aset inventory
    let inventoryInserted = 0;
    let inventoryUpdated = 0;
    let totalValue = 0;

    if (payload.syncToInventory) {
      const units = await getAllUnits();
      const unitCodeToId = new Map<string, number>();
      for (const u of units) {
        unitCodeToId.set(u.unit_kod.toUpperCase(), u.unit_id);
      }
      const fallbackUnitId = units[0]?.unit_id || 1;

      for (const p of payload.predictions) {
        const unitId = unitCodeToId.get(p.unitRekodKod.toUpperCase()) || fallbackUnitId;
        const kategori = p.hargaAnggaran >= 2000 || p.kategoriKewpa === 'Harta Modal'
          ? 'Harta Modal'
          : 'Aset Bernilai Rendah';
        const notaLengkap = `Audit ${payload.tahunPemeriksaan} [${p.statusLokasi}] | Lokasi Sebenar: ${p.lokasiSebenarBersih} | Risiko ML: ${p.skorRisiko}% (${p.tahapRisiko})`;

        const [existing] = await pool.query<RowDataPacket[]>(
          'SELECT aset_id FROM tbl_aset WHERE aset_kod_kewpa = ? LIMIT 1',
          [p.kodKewpa]
        );

        if (existing && existing.length > 0) {
          await pool.query(
            `UPDATE tbl_aset
             SET aset_nota = ?, aset_status = CASE WHEN aset_status = 'Dipinjam' THEN 'Dipinjam' ELSE ? END, updated_at = NOW()
             WHERE aset_id = ?`,
            [notaLengkap, p.statusAset, existing[0].aset_id]
          );
          inventoryUpdated++;
        } else {
          await pool.query(
            `INSERT INTO tbl_aset
             (aset_kod_kewpa, aset_nama, aset_kategori, aset_jenama, aset_model, aset_nosiri,
              aset_tarikh_beli, aset_harga, aset_status, unit_id_penempatan, aset_nota)
             VALUES (?, ?, ?, '-', '-', '-', ?, ?, ?, ?, ?)`,
            [
              p.kodKewpa,
              p.namaAset,
              kategori,
              p.tarikhBeli,
              p.hargaAnggaran,
              p.statusAset,
              unitId,
              notaLengkap,
            ]
          );
          inventoryInserted++;
        }
        totalValue += p.hargaAnggaran;
      }

      // Record audit trail in tbl_import_ai_log
      await pool.query(
        `INSERT INTO tbl_import_ai_log
         (nama_fail, jenis_data, jumlah_rekod, rekod_berjaya, jumlah_nilai, ringkasan_ai, mod_analisis, imported_by, imported_by_nama)
         VALUES (?, 'pemeriksaan_ml', ?, ?, ?, ?, 'Random Forest ML Tempatan', ?, ?)`,
        [
          payload.fileName,
          payload.predictions.length,
          inventoryInserted + inventoryUpdated,
          totalValue,
          payload.ringkasanMl,
          session.userId,
          session.nama,
        ]
      );
    }

    revalidatePath('/admin/import-ai');
    revalidatePath('/admin/dashboard');
    revalidatePath('/carian-aset');

    return {
      success: true,
      laporanId,
      savedSnapshotCount: payload.predictions.length,
      inventoryInserted,
      inventoryUpdated,
      message: payload.syncToInventory
        ? `Sejarah laporan #${laporanId} (${payload.predictions.length} rekod) disimpan untuk jejak kekerapan ML, serta ${inventoryInserted} aset baharu didaftar dan ${inventoryUpdated} aset sedia ada dikemaskini.`
        : `Sejarah laporan #${laporanId} (${payload.predictions.length} rekod) berjaya disimpan ke pangkalan data untuk analisis kekerapan & latihan ML berterusan.`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat pangkalan data';
    return { success: false, error: 'Gagal menyimpan laporan pemeriksaan: ' + msg };
  }
}

/**
 * 4. Delete a saved inspection report snapshot from history
 */
export async function deleteReportBatchAction(laporanId: number): Promise<{ success: boolean; error?: string }> {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Akses ditolak.' };
  }
  try {
    await ensureMlReportTables();
    await pool.query('DELETE FROM tbl_laporan_pemeriksaan WHERE laporan_id = ?', [laporanId]);
    revalidatePath('/admin/import-ai');
    revalidatePath('/admin/dashboard');
    revalidatePath('/admin/laporan-kewpa');
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Gagal memadam laporan.' };
  }
}

/**
 * 5. Submit Full Online Physical Inspection Sheet (KEW.PA-11) directly into the ML Pipeline & MySQL
 */
export async function submitOnlineInspectionAction(payload: {
  tahunPemeriksaan: number;
  namaLaporan?: string;
  syncToInventory: boolean;
  rows: {
    kodKewpa: string;
    namaAset: string;
    kategoriKewpa: 'Harta Modal' | 'Aset Bernilai Rendah';
    hargaAnggaran: number;
    tarikhBeli?: string | null;
    lokasiRekod: string;
    lokasiSebenar: string;
  }[];
}): Promise<{
  success: boolean;
  laporanId?: number;
  message?: string;
  error?: string;
  summary?: {
    jumlahRekod: number;
    selari: number;
    berubahLokasi: number;
    berisikoHilang: number;
    kadarKetidakselarasan: number;
    purataRisikoML: number;
    ramalanJumlahBermasalah: number;
    ketepatanModelCv: number;
  };
}> {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Akses ditolak. Hanya pentadbir (Admin) dibenarkan menyimpan pemeriksaan.' };
  }

  if (!payload.rows || payload.rows.length === 0) {
    return { success: false, error: 'Tiada rekod aset untuk disimpan.' };
  }

  try {
    let typoCount = 0;
    const parsedRows: ParsedInspectionRow[] = payload.rows.map((item, idx) => {
      const loc = classifyLocationAndDestination(item.lokasiRekod, item.lokasiSebenar);
      if (loc.notaPembersihan) typoCount++;
      const { kelasBarang, tahapKemudahalihan } = classifyAssetTypeAndMobility(item.namaAset);
      return {
        rowIndex: idx + 1,
        kodKewpa: item.kodKewpa,
        namaAset: item.namaAset,
        kategoriKewpa: item.kategoriKewpa,
        hargaAnggaran: Number(item.hargaAnggaran || (item.kategoriKewpa === 'Harta Modal' ? 2800 : 450)),
        tarikhBeli: item.tarikhBeli ? String(item.tarikhBeli).slice(0, 10) : `${payload.tahunPemeriksaan}-01-15`,
        lokasiRekodAsal: item.lokasiRekod,
        unitRekodKod: loc.unitRekod.kod,
        unitRekodNama: loc.unitRekod.nama,
        lokasiSebenarAsal: item.lokasiSebenar,
        lokasiSebenarBersih: loc.lokasiSebenarBersih,
        unitSebenarKod: loc.unitSebenar ? loc.unitSebenar.kod : null,
        statusLokasi: loc.statusLokasi,
        zonDestinasi: loc.zonDestinasi,
        kelasBarang,
        tahapKemudahalihan,
        statusAset: loc.statusLokasi === 'Berisiko Hilang' ? 'Hilang' : 'Sedia',
        catatan: `Pemeriksaan KEW.PA-11 ${payload.tahunPemeriksaan} | Lokasi Sebenar: ${loc.lokasiSebenarBersih}`,
        notaPembersihan: loc.notaPembersihan,
      };
    });

    const [historicalSamples, historicalFrequencyMap] = await Promise.all([
      getHistoricalTrainingSamples(1500),
      getHistoricalFrequencyMap(),
    ]);

    const fileName =
      payload.namaLaporan?.trim() ||
      `Pemeriksaan Fizikal Aset SUK Johor ${payload.tahunPemeriksaan} (KEW.PA-11 Dalam Talian)`;

    const mlResult = analyzeAndPredictReport({
      fileName,
      tahunPemeriksaan: payload.tahunPemeriksaan,
      formatDikesan: 'Borang Pemeriksaan Dalam Talian (KEW.PA-11)',
      jumlahTypoDibetulkan: typoCount,
      rows: parsedRows,
      historicalSamples,
      historicalFrequencyMap,
    });

    const rfAcc = mlResult.evaluasiModel.perbandinganModel[0]?.accuracy || 0;
    const saved = await saveReportAndImportAction({
      fileName,
      tahunPemeriksaan: payload.tahunPemeriksaan,
      ringkasanMl: mlResult.ringkasanEksekutif,
      ketepatanModelCv: rfAcc,
      statistik: mlResult.statistik,
      predictions: mlResult.predictions,
      syncToInventory: payload.syncToInventory,
    });

    if (!saved.success) {
      return { success: false, error: saved.error || 'Gagal menyimpan rekod pemeriksaan.' };
    }

    revalidatePath('/admin/laporan-kewpa');

    return {
      success: true,
      laporanId: saved.laporanId,
      message: `Pemeriksaan penuh (${mlResult.statistik.jumlahRekod} aset) berjaya disimpan (#${saved.laporanId}) dan dianalisis oleh enjin ML Random Forest!`,
      summary: {
        jumlahRekod: mlResult.statistik.jumlahRekod,
        selari: mlResult.statistik.selari,
        berubahLokasi: mlResult.statistik.beradaDiTempatLain,
        berisikoHilang: mlResult.statistik.berisikoHilang,
        kadarKetidakselarasan: mlResult.statistik.kadarKetidakselarasan,
        purataRisikoML: mlResult.statistik.purataSkorRisikoML,
        ramalanJumlahBermasalah: mlResult.statistik.ramalanJumlahBermasalah,
        ketepatanModelCv: rfAcc,
      },
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat pelayan semasa menyimpan pemeriksaan.';
    return { success: false, error: msg };
  }
}

function makeErrorResult(error: string, fileName = ''): ReportMlAnalyticsResult {
  return {
    success: false,
    error,
    fileName,
    tahunPemeriksaan: new Date().getFullYear(),
    formatDikesan: '-',
    modAnalisis: 'Analitik Ramalan Penempatan (Random Forest)',
    jumlahTypoDibetulkan: 0,
    ringkasanEksekutif: '',
    cadanganTindakan: [],
    statistik: {
      jumlahRekod: 0,
      selari: 0,
      beradaDiTempatLain: 0,
      berisikoHilang: 0,
      kadarKetidakselarasan: 0,
      hartaModal: 0,
      asetBernilaiRendah: 0,
      purataSkorRisikoML: 0,
      ramalanJumlahBermasalah: 0,
    },
    pecahanUnit: [],
    aliranPergerakan: [],
    pecahanZonDestinasi: [],
    pecahanKelasBarang: [],
    asetBerulang: [],
    evaluasiModel: {
      jumlahSampelLatihan: 0,
      bilanganFold: 5,
      bilanganPokokRF: 35,
      modelUtama: 'Random Forest (35 Pokok CART)',
      perbandinganModel: [],
      top1DestinasiAccuracy: 0,
      top3DestinasiAccuracy: 0,
      jumlahSampelDestinasi: 0,
      featureImportance: [],
    },
    predictions: [],
  };
}
