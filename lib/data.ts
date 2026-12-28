import pool, {
  AssetRecord,
  DamageHistoryRecord,
  ensureLoanDestinationColumn,
  ImportAiLogRecord,
  LaporanPemeriksaanRecord,
  LoanRecord,
  PelupusanRecord,
  RekodPemeriksaanRecord,
  UnitRecord,
} from './db';
import {
  buildBaselineTrainingSamples,
  buildFeatureVector,
  RandomForestClassifier,
  type HistoricalFrequencyRecord,
  type MLTrainingSample,
} from './ml/placement-ml-engine';
import {
  classifyAssetTypeAndMobility,
  classifyLocationAndDestination,
  fixCommonMalayTypos,
  type AssetMobilityClass,
  type DestinationZone,
  type MobilityLevel,
} from './ml/report-parser';
import { BASELINE_SUK_2025 } from './ml/baseline-suk-2025';
import { RowDataPacket } from 'mysql2';

export interface SystemStats {
  total: number;
  sedia: number;
  dipinjam: number;
  rosak: number;
  hilang: number;
  dilupuskan: number;
  pinjaman_lewat: number;
  total_nilai: number;
}

export interface OverdueLoan extends LoanRecord {
  lewat_hari: number;
  tahap_badge: string;
  tahap_label: string;
  explanation: string;
}

export interface SmartAlert {
  id: string;
  type: 'overdue' | 'damage' | 'lost';
  aset_id: number;
  title: string;
  message: string;
  badge: string;
  date?: string;
}

// 1. Get System Stats (Optionally scoped to unit_id for PIC)
export async function getSystemStats(unitId?: number | null): Promise<SystemStats> {
  const stats: SystemStats = {
    total: 0,
    sedia: 0,
    dipinjam: 0,
    rosak: 0,
    hilang: 0,
    dilupuskan: 0,
    pinjaman_lewat: 0,
    total_nilai: 0,
  };

  try {
    // Selaraskan status aset secara automatik jika terdapat rekod pinjaman 'Aktif' yang masih berstatus 'Sedia'
    await pool.query(
      `UPDATE tbl_aset a
       INNER JOIN tbl_pinjaman p ON p.aset_id = a.aset_id AND p.status = 'Aktif'
       SET a.aset_status = 'Dipinjam'
       WHERE a.aset_status = 'Sedia'`
    );

    let whereClause = '';
    const params: (number | string)[] = [];

    if (unitId) {
      whereClause = 'WHERE unit_id_penempatan = ?';
      params.push(unitId);
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT 
         SUM(CASE WHEN aset_status != 'Dilupuskan' THEN 1 ELSE 0 END) as total,
         SUM(CASE WHEN aset_status = 'Sedia' THEN 1 ELSE 0 END) as sedia,
         SUM(CASE WHEN aset_status = 'Dipinjam' THEN 1 ELSE 0 END) as dipinjam,
         SUM(CASE WHEN aset_status = 'Rosak' THEN 1 ELSE 0 END) as rosak,
         SUM(CASE WHEN aset_status = 'Hilang' THEN 1 ELSE 0 END) as hilang,
         SUM(CASE WHEN aset_status = 'Dilupuskan' THEN 1 ELSE 0 END) as dilupuskan,
         COALESCE(SUM(CASE WHEN aset_status != 'Dilupuskan' THEN aset_harga ELSE 0 END), 0) as total_nilai
       FROM tbl_aset ${whereClause}`,
      params
    );

    if (rows && rows.length > 0) {
      const r = rows[0];
      stats.total = Number(r.total || 0);
      stats.sedia = Number(r.sedia || 0);
      stats.dipinjam = Number(r.dipinjam || 0);
      stats.rosak = Number(r.rosak || 0);
      stats.hilang = Number(r.hilang || 0);
      stats.dilupuskan = Number(r.dilupuskan || 0);
      stats.total_nilai = Number(r.total_nilai || 0);
    }

    // Calculate overdue loans (termasuk aset yang dipinjam oleh unit ini)
    let overdueSql = `
      SELECT COUNT(*) as count 
      FROM tbl_pinjaman p
      JOIN tbl_aset a ON p.aset_id = a.aset_id
      WHERE p.status = 'Aktif' AND p.tarikh_pulang_dijangka < CURDATE()
    `;
    const overdueParams: number[] = [];
    if (unitId) {
      overdueSql += ' AND (a.unit_id_penempatan = ? OR p.unit_peminjam_id = ?)';
      overdueParams.push(unitId, unitId);
    }

    const [overdueRows] = await pool.query<RowDataPacket[]>(overdueSql, overdueParams);
    if (overdueRows && overdueRows.length > 0) {
      stats.pinjaman_lewat = Number(overdueRows[0].count || 0);
    }

    // Untuk PIC Unit: turut kira aset unit lain yang sedang dipinjam masuk oleh unit ini
    if (unitId) {
      const [borrowedInRows] = await pool.query<RowDataPacket[]>(
        `SELECT COUNT(DISTINCT p.aset_id) as count
         FROM tbl_pinjaman p
         JOIN tbl_aset a ON p.aset_id = a.aset_id
         WHERE p.status = 'Aktif'
           AND p.unit_peminjam_id = ?
           AND a.unit_id_penempatan != ?`,
        [unitId, unitId]
      );
      if (borrowedInRows && borrowedInRows.length > 0) {
        stats.dipinjam += Number(borrowedInRows[0].count || 0);
      }
    }
  } catch (err) {
    console.error('Error fetching system stats:', err);
  }

  return stats;
}

// 2. Check Overdue Loans
export async function getOverdueLoans(unitId?: number | null): Promise<OverdueLoan[]> {
  try {
    let sql = `
      SELECT p.*, a.aset_kod_kewpa, a.aset_nama, a.unit_id_penempatan, u.unit_nama,
             DATEDIFF(CURDATE(), p.tarikh_pulang_dijangka) as lewat_hari,
             DATEDIFF(CURDATE(), p.tarikh_pinjam) as tempoh_pinjaman
      FROM tbl_pinjaman p
      JOIN tbl_aset a ON p.aset_id = a.aset_id
      LEFT JOIN tbl_unit u ON p.unit_peminjam_id = u.unit_id
      WHERE p.status = 'Aktif' AND p.tarikh_pulang_dijangka < CURDATE()
    `;
    const params: number[] = [];

    if (unitId) {
      sql += ' AND (a.unit_id_penempatan = ? OR p.unit_peminjam_id = ?)';
      params.push(unitId, unitId);
    }

    sql += ' ORDER BY lewat_hari DESC';

    const [rows] = await pool.query<RowDataPacket[]>(sql, params);

    return (rows as RowDataPacket[]).map((r) => {
      const lewat = Number(r.lewat_hari);
      let badge = 'bg-amber-100 text-amber-800 border-amber-200';
      let label = 'Amaran Sederhana';

      if (lewat > 30) {
        badge = 'bg-rose-100 text-rose-800 border-rose-200';
        label = 'Kritikal (>30 Hari)';
      } else if (lewat > 14) {
        badge = 'bg-orange-100 text-orange-800 border-orange-200';
        label = 'Amaran Tinggi (>14 Hari)';
      }

      return {
        ...(r as LoanRecord),
        lewat_hari: lewat,
        tahap_badge: badge,
        tahap_label: label,
        explanation: `Pinjaman telah melebihi tarikh jangkaan selama ${lewat} hari. Sila hubungi peminjam (${r.peminjam_nama}) untuk pemulangan aset.`,
      };
    });
  } catch (err) {
    console.error('Error checking overdue loans:', err);
    return [];
  }
}

// 3. Get Smart Alerts
export async function getSmartAlerts(unitId?: number | null): Promise<SmartAlert[]> {
  const alerts: SmartAlert[] = [];

  try {
    // A. Overdue alerts
    const overdues = await getOverdueLoans(unitId);
    for (const o of overdues) {
      alerts.push({
        id: `loan-${o.pinjaman_id}`,
        type: 'overdue',
        aset_id: o.aset_id,
        title: `Pinjaman Terlewat: ${o.aset_kod_kewpa}`,
        message: `${o.peminjam_nama} belum memulangkan ${o.aset_nama} (Lewat ${o.lewat_hari} hari).`,
        badge: o.lewat_hari > 30 ? 'bg-red-500' : 'bg-amber-500',
        date: String(o.tarikh_pulang_dijangka),
      });
    }

    // B. Damaged / Lost asset alerts
    let assetSql = `
      SELECT a.*, u.unit_nama 
      FROM tbl_aset a 
      LEFT JOIN tbl_unit u ON a.unit_id_penempatan = u.unit_id 
      WHERE a.aset_status IN ('Rosak', 'Hilang')
    `;
    const params: number[] = [];
    if (unitId) {
      assetSql += ' AND a.unit_id_penempatan = ?';
      params.push(unitId);
    }
    assetSql += ' ORDER BY a.updated_at DESC LIMIT 10';

    const [damageRows] = await pool.query<RowDataPacket[]>(assetSql, params);

    // Fetch latest damage reason for Rosak assets so alerts display the exact punca kerosakan
    const latestReasonByAsset = new Map<number, string>();
    const rosakIds = damageRows
      .filter((d) => d.aset_status === 'Rosak')
      .map((d) => Number(d.aset_id))
      .filter((id) => id > 0);
    if (rosakIds.length > 0) {
      try {
        const placeholders = rosakIds.map(() => '?').join(', ');
        const [reasonRows] = await pool.query<RowDataPacket[]>(
          `SELECT aset_id, jenis_kerosakan
           FROM tbl_history_kerosakan
           WHERE aset_id IN (${placeholders})
           ORDER BY kerosakan_id DESC`,
          rosakIds
        );
        for (const r of reasonRows) {
          const aid = Number(r.aset_id);
          if (!latestReasonByAsset.has(aid) && r.jenis_kerosakan) {
            latestReasonByAsset.set(aid, String(r.jenis_kerosakan));
          }
        }
      } catch {
        // Ignore if damage history lookup fails
      }
    }

    for (const d of damageRows) {
      const isRosak = d.aset_status === 'Rosak';
      const punca = latestReasonByAsset.get(Number(d.aset_id));
      alerts.push({
        id: `asset-${d.aset_id}`,
        type: isRosak ? 'damage' : 'lost',
        aset_id: d.aset_id,
        title: isRosak ? `Aset Rosak: ${d.aset_kod_kewpa}` : `Aset Hilang: ${d.aset_kod_kewpa}`,
        message: isRosak && punca
          ? `${d.aset_nama} (${d.unit_nama || 'Unit'}) — Punca: ${punca}.`
          : `${d.aset_nama} (${d.unit_nama || 'Unit'}) perlukan tindakan audit/pembaikan segera.`,
        badge: isRosak ? 'bg-orange-500' : 'bg-neutral-800',
        date: String(d.updated_at || ''),
      });
    }
  } catch (err) {
    console.error('Error fetching smart alerts:', err);
  }

  return alerts;
}

// 4. Get All Units
export async function getAllUnits(): Promise<UnitRecord[]> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT u.*, COUNT(a.aset_id) as total_aset 
       FROM tbl_unit u 
       LEFT JOIN tbl_aset a ON u.unit_id = a.unit_id_penempatan 
       GROUP BY u.unit_id 
       ORDER BY u.unit_id ASC`
    );
    return rows as UnitRecord[];
  } catch (err) {
    console.error('Error fetching units:', err);
    return [];
  }
}

// 5. Get Unit Details by ID
export async function getUnitById(unitId: number): Promise<UnitRecord | null> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM tbl_unit WHERE unit_id = ? LIMIT 1',
      [unitId]
    );
    if (!rows || rows.length === 0) return null;
    return rows[0] as UnitRecord;
  } catch {
    return null;
  }
}

// 6. Get Unit Asset Distribution for Charts
export async function getUnitDistribution() {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT u.unit_nama, COUNT(a.aset_id) as jumlah_aset 
       FROM tbl_unit u 
       LEFT JOIN tbl_aset a ON u.unit_id = a.unit_id_penempatan 
       GROUP BY u.unit_id 
       ORDER BY jumlah_aset DESC`
    );
    return rows.map((r) => ({
      name: r.unit_nama.replace('Unit ', ''),
      fullName: r.unit_nama,
      count: Number(r.jumlah_aset || 0),
    }));
  } catch {
    return [];
  }
}

function resolveLoanDestination(row: RowDataPacket): string {
  const custom = row.lokasi_destinasi ? String(row.lokasi_destinasi).trim() : '';
  if (custom) return custom;
  return row.unit_peminjam_nama ? String(row.unit_peminjam_nama) : (row.unit_nama ? String(row.unit_nama) : 'SUK Johor');
}

// 7. Get Assets with filtering
export async function getAssets(filter?: {
  q?: string;
  kategori?: string;
  status?: string;
  unit_id?: number;
  pic_unit_id?: number;
}): Promise<AssetRecord[]> {
  try {
    let sql = `
      SELECT a.*, u.unit_nama, u.unit_kod
      FROM tbl_aset a 
      LEFT JOIN tbl_unit u ON a.unit_id_penempatan = u.unit_id 
      WHERE 1=1
    `;
    const params: (string | number)[] = [];

    if (filter?.q && filter.q.trim()) {
      sql += ' AND (a.aset_kod_kewpa LIKE ? OR a.aset_nama LIKE ? OR a.aset_jenama LIKE ? OR a.aset_model LIKE ?)';
      const like = `%${filter.q.trim()}%`;
      params.push(like, like, like, like);
    }

    if (filter?.kategori) {
      sql += ' AND a.aset_kategori = ?';
      params.push(filter.kategori);
    }

    if (filter?.status && filter.status !== 'Semua') {
      sql += ' AND a.aset_status = ?';
      params.push(filter.status);
    } else if (!filter?.status) {
      sql += " AND a.aset_status != 'Dilupuskan'";
    }

    if (filter?.pic_unit_id) {
      sql += ` AND (
        a.unit_id_penempatan = ?
        OR EXISTS (
          SELECT 1 FROM tbl_pinjaman p
          WHERE p.aset_id = a.aset_id
            AND p.status = 'Aktif'
            AND p.unit_peminjam_id = ?
        )
      )`;
      params.push(filter.pic_unit_id, filter.pic_unit_id);
    } else if (filter?.unit_id) {
      sql += ' AND a.unit_id_penempatan = ?';
      params.push(filter.unit_id);
    }

    sql += ' ORDER BY a.aset_id DESC';

    const [rows] = await pool.query<RowDataPacket[]>(sql, params);
    const assets = rows as AssetRecord[];

    // Attach active loan borrower & destination safely in JS (avoids SQL collation conflicts)
    if (assets.length > 0) {
      try {
        await ensureLoanDestinationColumn();
        const [activeLoanRows] = await pool.query<RowDataPacket[]>(
          `SELECT p.aset_id, p.unit_peminjam_id, p.peminjam_nama, p.lokasi_destinasi, u.unit_nama AS unit_peminjam_nama
           FROM tbl_pinjaman p
           LEFT JOIN tbl_unit u ON p.unit_peminjam_id = u.unit_id
           WHERE p.status = 'Aktif'
           ORDER BY p.pinjaman_id DESC`
        );
        const loanByAsset = new Map<number, RowDataPacket>();
        for (const lr of activeLoanRows) {
          const aid = Number(lr.aset_id);
          if (!loanByAsset.has(aid)) {
            loanByAsset.set(aid, lr);
          }
        }
        for (const asset of assets) {
          const loan = loanByAsset.get(Number(asset.aset_id));
          if (loan) {
            asset.peminjam_unit_id = Number(loan.unit_peminjam_id || 0) || null;
            asset.peminjam_unit_nama = resolveLoanDestination(loan);
            asset.peminjam_nama = loan.peminjam_nama ? String(loan.peminjam_nama) : null;
          }
        }
      } catch (loanErr) {
        console.error('Active loan enrich warning in getAssets:', loanErr);
      }
    }

    return assets;
  } catch (err) {
    console.error('Error fetching assets:', err);
    return [];
  }
}

// 8. Get Single Asset by ID
export async function getAssetById(id: number): Promise<{ asset: AssetRecord | null; damageHistory: DamageHistoryRecord[]; activeLoan: LoanRecord | null }> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT a.*, u.unit_nama, u.unit_kod 
       FROM tbl_aset a 
       LEFT JOIN tbl_unit u ON a.unit_id_penempatan = u.unit_id 
       WHERE a.aset_id = ? LIMIT 1`,
      [id]
    );

    if (!rows || rows.length === 0) {
      return { asset: null, damageHistory: [], activeLoan: null };
    }

    const [damageRows] = await pool.query<RowDataPacket[]>(
      `SELECT k.*, p.user_nama 
       FROM tbl_history_kerosakan k 
       LEFT JOIN tbl_pengguna p ON k.reported_by = p.user_id 
       WHERE k.aset_id = ? 
       ORDER BY k.tarikh_kerosakan DESC, k.kerosakan_id DESC`,
      [id]
    );

    await ensureLoanDestinationColumn();
    const [loanRows] = await pool.query<RowDataPacket[]>(
      `SELECT p.*, u.unit_nama AS unit_peminjam_nama, u.unit_kod
       FROM tbl_pinjaman p
       LEFT JOIN tbl_unit u ON p.unit_peminjam_id = u.unit_id
       WHERE p.aset_id = ? AND p.status = 'Aktif'
       ORDER BY p.pinjaman_id DESC
       LIMIT 1`,
      [id]
    );

    const activeLoan =
      loanRows && loanRows.length > 0
        ? ({ ...loanRows[0], unit_nama: resolveLoanDestination(loanRows[0]) } as LoanRecord)
        : null;

    return {
      asset: rows[0] as AssetRecord,
      damageHistory: damageRows as DamageHistoryRecord[],
      activeLoan,
    };
  } catch {
    return { asset: null, damageHistory: [], activeLoan: null };
  }
}

export { formatRM, formatTarikh } from './format';

// 11. Get Active Loans
export async function getActiveLoans(unitId?: number | null): Promise<LoanRecord[]> {
  try {
    await ensureLoanDestinationColumn();
    let sql = `
      SELECT p.*, a.aset_kod_kewpa, a.aset_nama, a.aset_jenama, u.unit_nama AS unit_peminjam_nama,
             DATEDIFF(CURDATE(), p.tarikh_pinjam) as tempoh_pinjaman,
             DATEDIFF(CURDATE(), p.tarikh_pulang_dijangka) as hari_lewat
      FROM tbl_pinjaman p
      JOIN tbl_aset a ON p.aset_id = a.aset_id
      LEFT JOIN tbl_unit u ON p.unit_peminjam_id = u.unit_id
      WHERE p.status = 'Aktif'
    `;
    const params: number[] = [];

    if (unitId) {
      sql += ' AND (a.unit_id_penempatan = ? OR p.unit_peminjam_id = ?)';
      params.push(unitId, unitId);
    }

    sql += ' ORDER BY p.tarikh_pulang_dijangka ASC';

    const [rows] = await pool.query<RowDataPacket[]>(sql, params);
    return rows.map((r) => ({ ...r, unit_nama: resolveLoanDestination(r) })) as LoanRecord[];
  } catch (err) {
    console.error('Error fetching active loans:', err);
    return [];
  }
}

// 12. Get Completed Loans
export async function getCompletedLoans(limit = 20, unitId?: number | null): Promise<LoanRecord[]> {
  try {
    await ensureLoanDestinationColumn();
    let sql = `
      SELECT p.*, a.aset_kod_kewpa, a.aset_nama, u.unit_nama AS unit_peminjam_nama
      FROM tbl_pinjaman p
      JOIN tbl_aset a ON p.aset_id = a.aset_id
      LEFT JOIN tbl_unit u ON p.unit_peminjam_id = u.unit_id
      WHERE p.status = 'Selesai'
    `;
    const params: number[] = [];

    if (unitId) {
      sql += ' AND (a.unit_id_penempatan = ? OR p.unit_peminjam_id = ?)';
      params.push(unitId, unitId);
    }

    sql += ' ORDER BY p.tarikh_pulang_sebenar DESC LIMIT ?';
    params.push(limit);

    const [rows] = await pool.query<RowDataPacket[]>(sql, params);
    return rows.map((r) => ({ ...r, unit_nama: resolveLoanDestination(r) })) as LoanRecord[];
  } catch (err) {
    console.error('Error fetching completed loans:', err);
    return [];
  }
}

// 13. Get Available Assets for Loan (status = Sedia)
export async function getAvailableAssets(unitId?: number | null): Promise<AssetRecord[]> {
  try {
    let sql = `
      SELECT a.*, u.unit_nama 
      FROM tbl_aset a 
      LEFT JOIN tbl_unit u ON a.unit_id_penempatan = u.unit_id 
      WHERE a.aset_status = 'Sedia'
    `;
    const params: number[] = [];

    if (unitId) {
      sql += ' AND a.unit_id_penempatan = ?';
      params.push(unitId);
    }

    sql += ' ORDER BY a.aset_kod_kewpa ASC';

    const [rows] = await pool.query<RowDataPacket[]>(sql, params);
    return rows as AssetRecord[];
  } catch (err) {
    console.error('Error fetching available assets:', err);
    return [];
  }
}

// 14. Get KEW.PA Report Assets
export async function getKewpaReportItems(params: {
  jenis: 'KEW.PA-2' | 'KEW.PA-3';
  tahun?: number;
  unit_id?: number;
}) {
  try {
    const kategori = params.jenis === 'KEW.PA-2' ? 'Harta Modal' : 'Aset Bernilai Rendah';
    let sql = `
      SELECT a.*, u.unit_nama, u.unit_kod 
      FROM tbl_aset a 
      LEFT JOIN tbl_unit u ON a.unit_id_penempatan = u.unit_id 
      WHERE a.aset_kategori = ?
    `;
    const queryParams: (string | number)[] = [kategori];

    if (params.tahun && params.tahun > 0) {
      sql += ' AND YEAR(a.aset_tarikh_beli) <= ?';
      queryParams.push(params.tahun);
    }

    if (params.unit_id && params.unit_id > 0) {
      sql += ' AND a.unit_id_penempatan = ?';
      queryParams.push(params.unit_id);
    }

    sql += ' ORDER BY a.aset_kod_kewpa ASC';

    const [rows] = await pool.query<RowDataPacket[]>(sql, queryParams);
    return rows as AssetRecord[];
  } catch (err) {
    console.error('Error fetching KEW.PA items:', err);
    return [];
  }
}

// 15. Get Distinct Purchase Years for KEW.PA filter
export async function getDistinctAssetYears(): Promise<number[]> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT DISTINCT YEAR(aset_tarikh_beli) as yr 
       FROM tbl_aset 
       WHERE aset_tarikh_beli IS NOT NULL 
       ORDER BY yr DESC`
    );
    const years = rows.map((r) => Number(r.yr)).filter((y) => y > 0);
    const currentYear = new Date().getFullYear();
    if (!years.includes(currentYear)) {
      years.unshift(currentYear);
    }
    return years;
  } catch {
    return [new Date().getFullYear()];
  }
}

export interface KewpaArchiveRecord {
  laporan_id: number;
  laporan_tahun: number;
  laporan_jenis: string;
  laporan_data: string;
  laporan_pdf_path?: string | null;
  generated_by: number;
  generated_at: string;
  user_nama?: string;
}

// 16. Get KEW.PA Report Archive
export async function getKewpaReportArchive(limit = 10): Promise<KewpaArchiveRecord[]> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT l.*, p.user_nama 
       FROM tbl_laporan_kewpa l 
       LEFT JOIN tbl_pengguna p ON l.generated_by = p.user_id 
       ORDER BY l.laporan_id DESC LIMIT ?`,
      [limit]
    );
    return rows as KewpaArchiveRecord[];
  } catch {
    return [];
  }
}

// 17. Get Pelupusan Records with filtering
export async function getPelupusanRecords(filter?: {
  tahun?: number;
  kaedah?: string;
  q?: string;
}): Promise<PelupusanRecord[]> {
  try {
    let sql = 'SELECT * FROM tbl_pelupusan WHERE 1=1';
    const params: (string | number)[] = [];

    if (filter?.tahun && filter.tahun > 0) {
      sql += ' AND YEAR(tarikh_pelupusan) = ?';
      params.push(filter.tahun);
    }

    if (filter?.kaedah && filter.kaedah !== 'Semua') {
      sql += ' AND kaedah_pelupusan = ?';
      params.push(filter.kaedah);
    }

    if (filter?.q) {
      sql += ' AND (no_rujukan LIKE ? OR aset_kod_kewpa LIKE ? OR aset_nama LIKE ? OR pegawai_pelupus_nama LIKE ?)';
      const like = `%${filter.q}%`;
      params.push(like, like, like, like);
    }

    sql += ' ORDER BY tarikh_pelupusan DESC, pelupusan_id DESC';

    const [rows] = await pool.query<RowDataPacket[]>(sql, params);
    return rows as PelupusanRecord[];
  } catch (err) {
    console.error('Error fetching pelupusan records:', err);
    return [];
  }
}

// 18. Get Single Pelupusan Record by ID
export async function getPelupusanById(id: number): Promise<PelupusanRecord | null> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM tbl_pelupusan WHERE pelupusan_id = ? LIMIT 1',
      [id]
    );
    if (!rows || rows.length === 0) return null;
    return rows[0] as PelupusanRecord;
  } catch {
    return null;
  }
}

// 19. Get Pelupusan Statistics
export async function getPelupusanStats(): Promise<{
  total: number;
  nilai_asal: number;
  nilai_semasa: number;
  tahun_ini: number;
}> {
  const stats = { total: 0, nilai_asal: 0, nilai_semasa: 0, tahun_ini: 0 };
  try {
    const currentYear = new Date().getFullYear();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT 
         COUNT(*) as total,
         COALESCE(SUM(aset_harga_asal), 0) as nilai_asal,
         COALESCE(SUM(nilai_semasa), 0) as nilai_semasa,
         SUM(CASE WHEN YEAR(tarikh_pelupusan) = ? THEN 1 ELSE 0 END) as tahun_ini
       FROM tbl_pelupusan`,
      [currentYear]
    );

    if (rows && rows.length > 0) {
      const r = rows[0];
      stats.total = Number(r.total || 0);
      stats.nilai_asal = Number(r.nilai_asal || 0);
      stats.nilai_semasa = Number(r.nilai_semasa || 0);
      stats.tahun_ini = Number(r.tahun_ini || 0);
    }
  } catch (err) {
    console.error('Error fetching pelupusan stats:', err);
  }
  return stats;
}

// 20. Get Distinct Disposal Years for Filter
export async function getDistinctPelupusanYears(): Promise<number[]> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT DISTINCT YEAR(tarikh_pelupusan) as yr 
       FROM tbl_pelupusan 
       ORDER BY yr DESC`
    );
    const years = rows.map((r) => Number(r.yr)).filter((y) => y > 0);
    const currentYear = new Date().getFullYear();
    if (!years.includes(currentYear)) {
      years.unshift(currentYear);
    }
    return years;
  } catch {
    return [new Date().getFullYear()];
  }
}

// 21. Ensure tbl_import_ai_log exists
export async function ensureImportAiTable(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tbl_import_ai_log (
      import_id INT(11) NOT NULL AUTO_INCREMENT,
      nama_fail VARCHAR(255) NOT NULL,
      jenis_data VARCHAR(50) NOT NULL,
      jumlah_rekod INT(11) NOT NULL DEFAULT 0,
      rekod_berjaya INT(11) NOT NULL DEFAULT 0,
      jumlah_nilai DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      ringkasan_ai TEXT NOT NULL,
      mod_analisis VARCHAR(50) NOT NULL DEFAULT 'Gemini AI',
      imported_by INT(11) DEFAULT NULL,
      imported_by_nama VARCHAR(150) DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (import_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);
}

// 22. Get Recent AI Import Logs
export async function getImportAiLogs(limit = 10): Promise<ImportAiLogRecord[]> {
  try {
    await ensureImportAiTable();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM tbl_import_ai_log ORDER BY import_id DESC LIMIT ?`,
      [limit]
    );
    return rows as ImportAiLogRecord[];
  } catch {
    return [];
  }
}

// 23. Ensure ML Inspection Report Tables exist (tbl_laporan_pemeriksaan & tbl_rekod_pemeriksaan)
export async function ensureMlReportTables(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tbl_laporan_pemeriksaan (
      laporan_id INT(11) NOT NULL AUTO_INCREMENT,
      nama_fail VARCHAR(255) NOT NULL,
      tahun_pemeriksaan INT(11) NOT NULL DEFAULT 2025,
      jumlah_rekod INT(11) NOT NULL DEFAULT 0,
      jumlah_selari INT(11) NOT NULL DEFAULT 0,
      jumlah_tidak_selari INT(11) NOT NULL DEFAULT 0,
      jumlah_berisiko_hilang INT(11) NOT NULL DEFAULT 0,
      kadar_ketidakselarasan DECIMAL(5,1) NOT NULL DEFAULT 0.0,
      purata_risiko_ml DECIMAL(5,1) NOT NULL DEFAULT 0.0,
      ketepatan_model_cv DECIMAL(5,1) NOT NULL DEFAULT 0.0,
      ringkasan_ml TEXT NOT NULL,
      uploaded_by INT(11) DEFAULT NULL,
      uploaded_by_nama VARCHAR(150) DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (laporan_id),
      KEY idx_laporan_tahun (tahun_pemeriksaan),
      KEY idx_laporan_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tbl_rekod_pemeriksaan (
        rekod_id INT(11) NOT NULL AUTO_INCREMENT,
        laporan_id INT(11) NOT NULL,
        aset_kod_kewpa VARCHAR(100) NOT NULL,
        aset_nama VARCHAR(255) NOT NULL,
        aset_kategori VARCHAR(50) NOT NULL,
        kelas_barang VARCHAR(80) NOT NULL,
        tahap_kemudahalihan VARCHAR(20) NOT NULL,
        unit_rekod_kod VARCHAR(20) NOT NULL,
        unit_rekod_nama VARCHAR(150) NOT NULL,
        lokasi_sebenar VARCHAR(255) NOT NULL,
        zon_destinasi VARCHAR(80) NOT NULL,
        status_lokasi VARCHAR(40) NOT NULL,
        skor_risiko_ml INT(11) NOT NULL DEFAULT 0,
        tahap_risiko VARCHAR(20) NOT NULL DEFAULT 'Rendah',
        destinasi_ramalan_1 VARCHAR(200) DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (rekod_id),
        KEY idx_rekod_laporan (laporan_id),
        KEY idx_rekod_kod (aset_kod_kewpa),
        KEY idx_rekod_unit (unit_rekod_kod),
        KEY idx_rekod_status (status_lokasi),
        CONSTRAINT fk_rekod_laporan FOREIGN KEY (laporan_id) REFERENCES tbl_laporan_pemeriksaan (laporan_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);
  } catch {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tbl_rekod_pemeriksaan (
        rekod_id INT(11) NOT NULL AUTO_INCREMENT,
        laporan_id INT(11) NOT NULL,
        aset_kod_kewpa VARCHAR(100) NOT NULL,
        aset_nama VARCHAR(255) NOT NULL,
        aset_kategori VARCHAR(50) NOT NULL,
        kelas_barang VARCHAR(80) NOT NULL,
        tahap_kemudahalihan VARCHAR(20) NOT NULL,
        unit_rekod_kod VARCHAR(20) NOT NULL,
        unit_rekod_nama VARCHAR(150) NOT NULL,
        lokasi_sebenar VARCHAR(255) NOT NULL,
        zon_destinasi VARCHAR(80) NOT NULL,
        status_lokasi VARCHAR(40) NOT NULL,
        skor_risiko_ml INT(11) NOT NULL DEFAULT 0,
        tahap_risiko VARCHAR(20) NOT NULL DEFAULT 'Rendah',
        destinasi_ramalan_1 VARCHAR(200) DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (rekod_id),
        KEY idx_rekod_laporan (laporan_id),
        KEY idx_rekod_kod (aset_kod_kewpa),
        KEY idx_rekod_unit (unit_rekod_kod),
        KEY idx_rekod_status (status_lokasi)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);
  }
}

// 24. Get Saved Inspection Report Batches (Multi-Report History)
export async function getInspectionReportBatches(limit = 15): Promise<LaporanPemeriksaanRecord[]> {
  try {
    await ensureMlReportTables();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM tbl_laporan_pemeriksaan ORDER BY laporan_id DESC LIMIT ?`,
      [limit]
    );
    return rows.map((r) => ({
      ...(r as LaporanPemeriksaanRecord),
      kadar_ketidakselarasan: Number(r.kadar_ketidakselarasan || 0),
      purata_risiko_ml: Number(r.purata_risiko_ml || 0),
      ketepatan_model_cv: Number(r.ketepatan_model_cv || 0),
    }));
  } catch {
    return [];
  }
}

// 25. Get Multi-Report Repeat Frequency Map per Asset Code
export async function getHistoricalFrequencyMap(): Promise<Map<string, HistoricalFrequencyRecord>> {
  const map = new Map<string, HistoricalFrequencyRecord>();
  try {
    await ensureMlReportTables();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT aset_kod_kewpa,
              COUNT(*) AS jumlah_laporan,
              SUM(CASE WHEN status_lokasi <> 'Selari' THEN 1 ELSE 0 END) AS kekerapan_tidak_selari,
              SUM(CASE WHEN status_lokasi = 'Berisiko Hilang' THEN 1 ELSE 0 END) AS kekerapan_hilang,
              SUBSTRING_INDEX(GROUP_CONCAT(lokasi_sebenar ORDER BY rekod_id DESC SEPARATOR '||'), '||', 1) AS lokasi_terkini
       FROM tbl_rekod_pemeriksaan
       GROUP BY aset_kod_kewpa`
    );
    for (const r of rows) {
      map.set(String(r.aset_kod_kewpa), {
        kodKewpa: String(r.aset_kod_kewpa),
        jumlahLaporan: Number(r.jumlah_laporan || 0),
        kekerapanTidakSelari: Number(r.kekerapan_tidak_selari || 0),
        kekerapanHilang: Number(r.kekerapan_hilang || 0),
        lokasiTerkini: r.lokasi_terkini ? String(r.lokasi_terkini) : undefined,
      });
    }
  } catch {
    // Graceful empty map when table has no rows yet
  }
  return map;
}

// 26. Get Saved Inspection Records as ML Training Samples (Continuous Enrichment)
export async function getHistoricalTrainingSamples(limit = 1500): Promise<MLTrainingSample[]> {
  try {
    await ensureMlReportTables();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT aset_kod_kewpa, aset_nama, aset_kategori, kelas_barang, tahap_kemudahalihan,
              unit_rekod_kod, lokasi_sebenar, zon_destinasi, status_lokasi
       FROM tbl_rekod_pemeriksaan
       ORDER BY rekod_id DESC
       LIMIT ?`,
      [limit]
    );
    return rows.map((r) => {
      const features = buildFeatureVector(
        {
          unitRekodKod: String(r.unit_rekod_kod),
          kategoriKewpa: r.aset_kategori === 'Harta Modal' ? 'Harta Modal' : 'Aset Bernilai Rendah',
          kelasBarang: (r.kelas_barang || 'Peralatan Operasi & Pejabat') as AssetMobilityClass,
          tahapKemudahalihan: (r.tahap_kemudahalihan || 'Sederhana') as MobilityLevel,
          namaAset: String(r.aset_nama || ''),
        },
        0
      );
      return {
        kodKewpa: String(r.aset_kod_kewpa),
        features,
        label: r.status_lokasi === 'Selari' ? 0 : 1,
        zonDestinasi: (r.zon_destinasi || 'Ruang Gunasama / Fasiliti') as DestinationZone,
        lokasiSebenar: String(r.lokasi_sebenar || ''),
      };
    });
  } catch {
    return [];
  }
}

// 27. Get Repeat Offender Assets Across Multiple Saved Reports (for Dashboard / Analytics)
export async function getSavedRepeatOffenders(limit = 10): Promise<
  {
    aset_kod_kewpa: string;
    aset_nama: string;
    unit_rekod_kod: string;
    kekerapan_tidak_selari: number;
    jumlah_laporan: number;
    lokasi_terkini: string;
    purata_risiko: number;
  }[]
> {
  try {
    await ensureMlReportTables();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT aset_kod_kewpa,
              MAX(aset_nama) AS aset_nama,
              MAX(unit_rekod_kod) AS unit_rekod_kod,
              COUNT(*) AS jumlah_laporan,
              SUM(CASE WHEN status_lokasi <> 'Selari' THEN 1 ELSE 0 END) AS kekerapan_tidak_selari,
              ROUND(AVG(skor_risiko_ml), 0) AS purata_risiko,
              SUBSTRING_INDEX(GROUP_CONCAT(lokasi_sebenar ORDER BY rekod_id DESC SEPARATOR '||'), '||', 1) AS lokasi_terkini
       FROM tbl_rekod_pemeriksaan
       GROUP BY aset_kod_kewpa
       HAVING kekerapan_tidak_selari >= 1
       ORDER BY kekerapan_tidak_selari DESC, purata_risiko DESC
       LIMIT ?`,
      [limit]
    );
    return rows.map((r) => ({
      aset_kod_kewpa: String(r.aset_kod_kewpa),
      aset_nama: String(r.aset_nama),
      unit_rekod_kod: String(r.unit_rekod_kod),
      kekerapan_tidak_selari: Number(r.kekerapan_tidak_selari || 0),
      jumlah_laporan: Number(r.jumlah_laporan || 0),
      lokasi_terkini: String(r.lokasi_terkini || '-'),
      purata_risiko: Number(r.purata_risiko || 0),
    }));
  } catch {
    return [];
  }
}

// 28. Get Saved Records of a Specific Report Batch (to inspect past report)
export async function getReportBatchRecords(laporanId: number): Promise<RekodPemeriksaanRecord[]> {
  try {
    await ensureMlReportTables();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM tbl_rekod_pemeriksaan WHERE laporan_id = ? ORDER BY skor_risiko_ml DESC, rekod_id ASC`,
      [laporanId]
    );
    return rows as RekodPemeriksaanRecord[];
  } catch {
    return [];
  }
}

// 28b. Get Latest Saved Inspection Locations Map (for pre-filling KEW.PA-11 online inspection sheet)
export async function getLatestInspectionLocations(): Promise<{
  tahun: number | null;
  lokasiMap: Record<string, string>;
}> {
  try {
    await ensureMlReportTables();
    const [latestBatch] = await pool.query<RowDataPacket[]>(
      `SELECT laporan_id, tahun_pemeriksaan
       FROM tbl_laporan_pemeriksaan
       ORDER BY laporan_id DESC
       LIMIT 1`
    );
    if (!latestBatch || latestBatch.length === 0) {
      return { tahun: null, lokasiMap: {} };
    }
    const latestId = Number(latestBatch[0].laporan_id);
    const tahun = Number(latestBatch[0].tahun_pemeriksaan || new Date().getFullYear());
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT aset_kod_kewpa, lokasi_sebenar
       FROM tbl_rekod_pemeriksaan
       WHERE laporan_id = ?`,
      [latestId]
    );
    const lokasiMap: Record<string, string> = {};
    for (const r of rows) {
      if (r.aset_kod_kewpa) {
        lokasiMap[String(r.aset_kod_kewpa).trim().toUpperCase()] = String(r.lokasi_sebenar || '').trim();
      }
    }
    return { tahun, lokasiMap };
  } catch {
    return { tahun: null, lokasiMap: {} };
  }
}

export interface FrequentlyRelocatedAsset {
  namaAset: string;
  kategori: string;
  kelasBarang: string;
  unitDominanKod: string;
  lokasiDominan: string;
  zonDestinasi: string;
  jumlahBeralih: number;
  jumlahKeseluruhan: number;
  kadarBeralih: number;
  purataRisikoML: number;
  tahapRisiko: 'Kritikal' | 'Tinggi' | 'Sederhana' | 'Rendah';
}

export interface FrequentlyRelocatedSummary {
  sumber: 'Laporan Tersimpan' | 'Data Rasmi 2025';
  jumlahLaporan: number;
  jumlahAsetBeralih: number;
  items: FrequentlyRelocatedAsset[];
}

// 29. Get Most Frequently Relocated Assets for Admin Dashboard
export async function getFrequentlyRelocatedAssets(limit = 10): Promise<FrequentlyRelocatedSummary> {
  try {
    await ensureMlReportTables();
    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt, COUNT(DISTINCT laporan_id) AS laporan_cnt FROM tbl_rekod_pemeriksaan`
    );
    const savedCount = Number(countRows[0]?.cnt || 0);
    const laporanCnt = Number(countRows[0]?.laporan_cnt || 0);

    if (savedCount > 0) {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT aset_nama, aset_kategori, kelas_barang, unit_rekod_kod, lokasi_sebenar, zon_destinasi, status_lokasi, skor_risiko_ml
         FROM tbl_rekod_pemeriksaan`
      );

      const summary = aggregateRelocatedGroups(
        rows.map((r) => ({
          nama: fixCommonMalayTypos(String(r.aset_nama || '')).cleaned,
          kategori: String(r.aset_kategori || 'Aset Bernilai Rendah'),
          kelasBarang: String(r.kelas_barang || 'Peralatan Operasi & Pejabat'),
          unitKod: String(r.unit_rekod_kod || 'PSUK'),
          lokasiSebenar: String(r.lokasi_sebenar || '-'),
          zonDestinasi: String(r.zon_destinasi || '-'),
          isRelocated: String(r.status_lokasi) !== 'Selari',
          skorRisiko: Number(r.skor_risiko_ml || 50),
        })),
        limit
      );

      return {
        sumber: 'Laporan Tersimpan',
        jumlahLaporan: laporanCnt,
        jumlahAsetBeralih: summary.totalRelocated,
        items: summary.items,
      };
    }
  } catch {
    // Fall back cleanly to authentic 2025 SUK Johor baseline dataset
  }

  // Compute directly from real 2025 SUK Johor baseline + local Random Forest
  const baseSamples = buildBaselineTrainingSamples();
  const rf = new RandomForestClassifier({ numTrees: 35, maxDepth: 6, minSamplesLeaf: 2, maxFeatures: 4, seed: 2025 });
  rf.fit(baseSamples);

  const flatRows = BASELINE_SUK_2025.map((row) => {
    const namaBersih = fixCommonMalayTypos(row.nama).cleaned;
    const loc = classifyLocationAndDestination(row.rekod, row.sebenar);
    const { kelasBarang, tahapKemudahalihan } = classifyAssetTypeAndMobility(namaBersih);
    const feat = buildFeatureVector(
      {
        unitRekodKod: loc.unitRekod.kod,
        kategoriKewpa: row.kategori,
        kelasBarang,
        tahapKemudahalihan,
        namaAset: namaBersih,
      },
      0
    );
    const skor = Math.round(rf.predictProba(feat) * 100);
    return {
      nama: namaBersih,
      kategori: row.kategori,
      kelasBarang,
      unitKod: loc.unitRekod.kod,
      lokasiSebenar: loc.lokasiSebenarBersih,
      zonDestinasi: loc.zonDestinasi,
      isRelocated: loc.statusLokasi !== 'Selari',
      skorRisiko: skor,
    };
  });

  const summary = aggregateRelocatedGroups(flatRows, limit);
  return {
    sumber: 'Data Rasmi 2025',
    jumlahLaporan: 1,
    jumlahAsetBeralih: summary.totalRelocated,
    items: summary.items,
  };
}

function aggregateRelocatedGroups(
  rows: {
    nama: string;
    kategori: string;
    kelasBarang: string;
    unitKod: string;
    lokasiSebenar: string;
    zonDestinasi: string;
    isRelocated: boolean;
    skorRisiko: number;
  }[],
  limit: number
): { totalRelocated: number; items: FrequentlyRelocatedAsset[] } {
  const totalRelocated = rows.filter((r) => r.isRelocated).length;

  const groups = new Map<
    string,
    {
      nama: string;
      kategori: string;
      kelasBarang: string;
      total: number;
      relocated: number;
      sumRisiko: number;
      unitCounts: Map<string, number>;
      locCounts: Map<string, { loc: string; zon: string; count: number }>;
    }
  >();

  for (const r of rows) {
    const key = r.nama.toLowerCase();
    const g = groups.get(key) || {
      nama: r.nama,
      kategori: r.kategori,
      kelasBarang: r.kelasBarang,
      total: 0,
      relocated: 0,
      sumRisiko: 0,
      unitCounts: new Map<string, number>(),
      locCounts: new Map<string, { loc: string; zon: string; count: number }>(),
    };
    g.total++;
    g.sumRisiko += r.skorRisiko;
    if (r.isRelocated) {
      g.relocated++;
      g.unitCounts.set(r.unitKod, (g.unitCounts.get(r.unitKod) || 0) + 1);
      const locKey = r.lokasiSebenar.toLowerCase();
      const curLoc = g.locCounts.get(locKey);
      if (curLoc) curLoc.count++;
      else g.locCounts.set(locKey, { loc: r.lokasiSebenar, zon: r.zonDestinasi, count: 1 });
    }
    groups.set(key, g);
  }

  const items: FrequentlyRelocatedAsset[] = Array.from(groups.values())
    .filter((g) => g.relocated > 0)
    .map((g) => {
      const topUnit = Array.from(g.unitCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
      const topLocEntry = Array.from(g.locCounts.values()).sort((a, b) => b.count - a.count)[0];
      const kadar = Math.round((g.relocated / g.total) * 100);
      const avgRisiko = Math.round(g.sumRisiko / g.total);
      const tahapRisiko: 'Kritikal' | 'Tinggi' | 'Sederhana' | 'Rendah' =
        avgRisiko >= 85 ? 'Kritikal' : avgRisiko >= 70 ? 'Tinggi' : avgRisiko >= 40 ? 'Sederhana' : 'Rendah';

      return {
        namaAset: g.nama,
        kategori: g.kategori,
        kelasBarang: g.kelasBarang,
        unitDominanKod: topUnit,
        lokasiDominan: topLocEntry?.loc || '-',
        zonDestinasi: topLocEntry?.zon || '-',
        jumlahBeralih: g.relocated,
        jumlahKeseluruhan: g.total,
        kadarBeralih: kadar,
        purataRisikoML: avgRisiko,
        tahapRisiko,
      };
    })
    .sort((a, b) => b.jumlahBeralih - a.jumlahBeralih || b.purataRisikoML - a.purataRisikoML)
    .slice(0, limit);

  return { totalRelocated, items };
}
