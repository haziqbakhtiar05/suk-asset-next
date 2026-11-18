import pool, { AssetRecord, DamageHistoryRecord, ImportAiLogRecord, LoanRecord, PelupusanRecord, UnitRecord } from './db';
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

    // Calculate overdue loans
    let overdueSql = `
      SELECT COUNT(*) as count 
      FROM tbl_pinjaman p
      JOIN tbl_aset a ON p.aset_id = a.aset_id
      WHERE p.status = 'Aktif' AND p.tarikh_pulang_dijangka < CURDATE()
    `;
    const overdueParams: number[] = [];
    if (unitId) {
      overdueSql += ' AND a.unit_id_penempatan = ?';
      overdueParams.push(unitId);
    }

    const [overdueRows] = await pool.query<RowDataPacket[]>(overdueSql, overdueParams);
    if (overdueRows && overdueRows.length > 0) {
      stats.pinjaman_lewat = Number(overdueRows[0].count || 0);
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
      sql += ' AND a.unit_id_penempatan = ?';
      params.push(unitId);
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
    for (const d of damageRows) {
      const isRosak = d.aset_status === 'Rosak';
      alerts.push({
        id: `asset-${d.aset_id}`,
        type: isRosak ? 'damage' : 'lost',
        aset_id: d.aset_id,
        title: isRosak ? `Aset Rosak: ${d.aset_kod_kewpa}` : `Aset Hilang: ${d.aset_kod_kewpa}`,
        message: `${d.aset_nama} (${d.unit_nama || 'Unit'}) perlukan tindakan audit/pembaikan segera.`,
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

// 7. Get Assets with filtering
export async function getAssets(filter?: {
  q?: string;
  kategori?: string;
  status?: string;
  unit_id?: number;
}): Promise<AssetRecord[]> {
  try {
    let sql = `
      SELECT a.*, u.unit_nama, u.unit_kod 
      FROM tbl_aset a 
      LEFT JOIN tbl_unit u ON a.unit_id_penempatan = u.unit_id 
      WHERE 1=1
    `;
    const params: (string | number)[] = [];

    if (filter?.q) {
      sql += ' AND (a.aset_kod_kewpa LIKE ? OR a.aset_nama LIKE ? OR a.aset_jenama LIKE ? OR a.aset_model LIKE ? OR a.aset_nosiri LIKE ?)';
      const like = `%${filter.q}%`;
      params.push(like, like, like, like, like);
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

    if (filter?.unit_id) {
      sql += ' AND a.unit_id_penempatan = ?';
      params.push(filter.unit_id);
    }

    sql += ' ORDER BY a.aset_id DESC';

    const [rows] = await pool.query<RowDataPacket[]>(sql, params);
    return rows as AssetRecord[];
  } catch (err) {
    console.error('Error fetching assets:', err);
    return [];
  }
}

// 8. Get Single Asset by ID
export async function getAssetById(id: number): Promise<{ asset: AssetRecord | null; damageHistory: DamageHistoryRecord[] }> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT a.*, u.unit_nama, u.unit_kod 
       FROM tbl_aset a 
       LEFT JOIN tbl_unit u ON a.unit_id_penempatan = u.unit_id 
       WHERE a.aset_id = ? LIMIT 1`,
      [id]
    );

    if (!rows || rows.length === 0) {
      return { asset: null, damageHistory: [] };
    }

    const [damageRows] = await pool.query<RowDataPacket[]>(
      `SELECT k.*, p.user_nama 
       FROM tbl_history_kerosakan k 
       LEFT JOIN tbl_pengguna p ON k.reported_by = p.user_id 
       WHERE k.aset_id = ? 
       ORDER BY k.tarikh_kerosakan DESC`,
      [id]
    );

    return {
      asset: rows[0] as AssetRecord,
      damageHistory: damageRows as DamageHistoryRecord[],
    };
  } catch {
    return { asset: null, damageHistory: [] };
  }
}

export { formatRM, formatTarikh } from './format';

// 11. Get Active Loans
export async function getActiveLoans(unitId?: number | null): Promise<LoanRecord[]> {
  try {
    let sql = `
      SELECT p.*, a.aset_kod_kewpa, a.aset_nama, a.aset_jenama, u.unit_nama,
             DATEDIFF(CURDATE(), p.tarikh_pinjam) as tempoh_pinjaman,
             DATEDIFF(CURDATE(), p.tarikh_pulang_dijangka) as hari_lewat
      FROM tbl_pinjaman p
      JOIN tbl_aset a ON p.aset_id = a.aset_id
      LEFT JOIN tbl_unit u ON p.unit_peminjam_id = u.unit_id
      WHERE p.status = 'Aktif'
    `;
    const params: number[] = [];

    if (unitId) {
      sql += ' AND a.unit_id_penempatan = ?';
      params.push(unitId);
    }

    sql += ' ORDER BY p.tarikh_pulang_dijangka ASC';

    const [rows] = await pool.query<RowDataPacket[]>(sql, params);
    return rows as LoanRecord[];
  } catch (err) {
    console.error('Error fetching active loans:', err);
    return [];
  }
}

// 12. Get Completed Loans
export async function getCompletedLoans(limit = 20): Promise<LoanRecord[]> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.*, a.aset_kod_kewpa, a.aset_nama, u.unit_nama 
       FROM tbl_pinjaman p
       JOIN tbl_aset a ON p.aset_id = a.aset_id
       LEFT JOIN tbl_unit u ON p.unit_peminjam_id = u.unit_id
       WHERE p.status = 'Selesai'
       ORDER BY p.tarikh_pulang_sebenar DESC
       LIMIT ?`,
      [limit]
    );
    return rows as LoanRecord[];
  } catch (err) {
    console.error('Error fetching completed loans:', err);
    return [];
  }
}

// 13. Get Available Assets for Loan (status = Sedia)
export async function getAvailableAssets(): Promise<AssetRecord[]> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT a.*, u.unit_nama 
       FROM tbl_aset a 
       LEFT JOIN tbl_unit u ON a.unit_id_penempatan = u.unit_id 
       WHERE a.aset_status = 'Sedia' 
       ORDER BY a.aset_kod_kewpa ASC`
    );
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
