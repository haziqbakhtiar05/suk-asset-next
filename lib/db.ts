import mysql from 'mysql2/promise';

declare global {
  // eslint-disable-next-line no-var
  var mysqlPool: mysql.Pool | undefined;
}

const pool = global.mysqlPool || mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'suk_asset_db',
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
}

export interface LoanRecord {
  pinjaman_id: number;
  aset_id: number;
  peminjam_nama: string;
  unit_peminjam_id: number;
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
  tempoh_pinjaman?: number;
  hari_lewat?: number;
}

export interface DamageHistoryRecord {
  history_id: number;
  aset_id: number;
  tarikh_kerosakan: string;
  jenis_kerosakan: string;
  kos_baiki: number;
  tempoh_baikipulih: number;
  status_pembaikan: 'Dalam Pembaikan' | 'Selesai' | 'Tidak Boleh Dibaiki';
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
