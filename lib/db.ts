import mysql from 'mysql2/promise';

declare global {
  // eslint-disable-next-line no-var
  var mysqlPool: mysql.Pool | undefined;
}

const useSsl = process.env.DB_SSL === 'true' || process.env.DB_SSL === '1';

const pool = global.mysqlPool || mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'suk_asset_db',
  ...(useSsl
    ? {
        ssl: {
          minVersion: 'TLSv1.2',
          rejectUnauthorized: false,
        },
      }
    : {}),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

if (process.env.NODE_ENV !== 'production') {
  global.mysqlPool = pool;
}

export default pool;

let loanDestColumnChecked = false;
let loanDestColumnAvailable = false;

export async function ensureLoanDestinationColumn(): Promise<boolean> {
  if (loanDestColumnChecked) return loanDestColumnAvailable;
  try {
    const [cols] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'tbl_pinjaman'
         AND COLUMN_NAME = 'lokasi_destinasi'`
    );
    if (!cols || cols.length === 0) {
      await pool.query(
        'ALTER TABLE tbl_pinjaman ADD COLUMN lokasi_destinasi VARCHAR(200) DEFAULT NULL AFTER unit_peminjam_id'
      );
    }
    loanDestColumnAvailable = true;
    loanDestColumnChecked = true;
    return true;
  } catch (err) {
    console.error('ensureLoanDestinationColumn warning:', err);
    loanDestColumnChecked = true;
    loanDestColumnAvailable = false;
    return false;
  }
}

let kewpaFormTableReady = false;

export async function ensureKewpaFormTable(): Promise<boolean> {
  if (kewpaFormTableReady) return true;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tbl_borang_kewpa (
        aset_id INT NOT NULL,
        borang_jenis VARCHAR(20) NOT NULL DEFAULT 'KEW.PA-2',
        form_json LONGTEXT NOT NULL,
        updated_by INT DEFAULT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (aset_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);
    kewpaFormTableReady = true;
    return true;
  } catch (err) {
    console.error('ensureKewpaFormTable warning:', err);
    return false;
  }
}

let damageStatusColumnChecked = false;
let damageStatusColumnAvailable = false;

export async function ensureDamageStatusColumn(): Promise<boolean> {
  if (damageStatusColumnChecked) return damageStatusColumnAvailable;
  try {
    const [cols] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'tbl_history_kerosakan'
         AND COLUMN_NAME = 'status_pembaikan'`
    );
    if (!cols || cols.length === 0) {
      await pool.query(
        `ALTER TABLE tbl_history_kerosakan
         ADD COLUMN status_pembaikan VARCHAR(50) NOT NULL DEFAULT 'Dalam Pembaikan' AFTER tempoh_baikipulih`
      );
    }
    damageStatusColumnAvailable = true;
    damageStatusColumnChecked = true;
    return true;
  } catch (err) {
    console.error('ensureDamageStatusColumn warning:', err);
    damageStatusColumnChecked = true;
    damageStatusColumnAvailable = false;
    return false;
  }
}

// Type definitions matching tbl_pengguna, tbl_unit, tbl_aset, tbl_pinjaman
export interface UserRecord {
  user_id: number;
  user_nama: string;
  user_email: string;
  user_password?: string;
  user_role: 'admin' | 'pic';
  unit_id: number | null;
  user_status: 'active' | 'inactive';
  created_at?: string;
  unit_kod?: string;
  unit_nama?: string;
  unit_lokasi?: string;
  total_aset?: number;
}

export interface UnitRecord {
  unit_id: number;
  unit_kod: string;
  unit_nama: string;
  unit_lokasi: string;
  created_at?: string;
  total_aset?: number;
}

export interface AssetRecord {
  aset_id: number;
  aset_kod_kewpa: string;
  aset_nama: string;
  aset_kategori: 'Harta Modal' | 'Aset Bernilai Rendah';
  aset_jenama: string | null;
  aset_model: string | null;
  aset_nosiri: string | null;
  aset_tarikh_beli: string | null;
  aset_harga: number;
  aset_status: 'Sedia' | 'Rosak' | 'Hilang' | 'Dipinjam' | 'Dilupuskan';
  unit_id_penempatan: number | null;
  aset_nota: string | null;
  created_at?: string;
  updated_at?: string;
  unit_nama?: string;
  unit_kod?: string;
  peminjam_unit_id?: number | null;
  peminjam_unit_nama?: string | null;
  peminjam_nama?: string | null;
}

export interface LoanRecord {
  pinjaman_id: number;
  aset_id: number;
  peminjam_nama: string;
  unit_peminjam_id: number;
  lokasi_destinasi?: string | null;
  tarikh_pinjam: string;
  tarikh_pulang_dijangka: string;
  tarikh_pulang_sebenar?: string | null;
  status: 'Aktif' | 'Selesai';
  nota_pinjaman?: string | null;
  created_at?: string;
  aset_kod_kewpa?: string;
  aset_nama?: string;
  aset_jenama?: string;
  unit_nama?: string;
  unit_kod?: string;
  tempoh_pinjaman?: number;
  hari_lewat?: number;
}

export interface DamageHistoryRecord {
  history_id?: number;
  kerosakan_id?: number;
  aset_id: number;
  tarikh_kerosakan: string;
  jenis_kerosakan: string;
  kos_baiki: number;
  tempoh_baikipulih: number;
  status_pembaikan?: 'Dalam Pembaikan' | 'Selesai' | 'Tidak Boleh Dibaiki';
  reported_by?: number;
  user_nama?: string;
  created_at?: string;
}

export interface PelupusanRecord {
  pelupusan_id: number;
  aset_id?: number | null;
  no_rujukan: string;
  aset_kod_kewpa: string;
  aset_nama: string;
  aset_kategori: 'Harta Modal' | 'Aset Bernilai Rendah';
  aset_jenama?: string | null;
  aset_model?: string | null;
  aset_nosiri?: string | null;
  aset_tarikh_beli?: string | null;
  aset_harga_asal: number;
  unit_penempatan?: string | null;
  kaedah_pelupusan: string;
  sebab_pelupusan: string;
  nilai_semasa: number;
  tarikh_pelupusan: string;
  lokasi_pelupusan: string;
  pegawai_pelupus_id?: number | null;
  pegawai_pelupus_nama: string;
  pegawai_saksi_1?: string | null;
  pegawai_saksi_2?: string | null;
  catatan?: string | null;
  tindakan_inventori: 'Dilupuskan' | 'Dipadam';
  created_at?: string;
}

export interface ImportAiLogRecord {
  import_id: number;
  nama_fail: string;
  jenis_data: string;
  jumlah_rekod: number;
  rekod_berjaya: number;
  jumlah_nilai: number;
  ringkasan_ai: string;
  mod_analisis: string;
  imported_by?: number | null;
  imported_by_nama?: string | null;
  created_at?: string;
}

export interface LaporanPemeriksaanRecord {
  laporan_id: number;
  nama_fail: string;
  tahun_pemeriksaan: number;
  jumlah_rekod: number;
  jumlah_selari: number;
  jumlah_tidak_selari: number;
  jumlah_berisiko_hilang: number;
  kadar_ketidakselarasan: number;
  purata_risiko_ml: number;
  ketepatan_model_cv: number;
  ringkasan_ml: string;
  uploaded_by?: number | null;
  uploaded_by_nama?: string | null;
  created_at?: string;
}

export interface RekodPemeriksaanRecord {
  rekod_id: number;
  laporan_id: number;
  aset_kod_kewpa: string;
  aset_nama: string;
  aset_kategori: 'Harta Modal' | 'Aset Bernilai Rendah';
  kelas_barang: string;
  tahap_kemudahalihan: string;
  unit_rekod_kod: string;
  unit_rekod_nama: string;
  lokasi_sebenar: string;
  zon_destinasi: string;
  status_lokasi: 'Selari' | 'Berada di Tempat Lain' | 'Berisiko Hilang';
  skor_risiko_ml: number;
  tahap_risiko: 'Rendah' | 'Sederhana' | 'Tinggi' | 'Kritikal';
  destinasi_ramalan_1?: string | null;
  created_at?: string;
}
