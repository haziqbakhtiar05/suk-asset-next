import type { AssetRecord } from './db';

export type KewpaOfficialJenis = 'KEW.PA-3' | 'KEW.PA-4';

export interface KewpaPenempatanCol {
  lokasi: string;
  tarikh: string;
  namaPegawai: string;
}

export interface KewpaPemeriksaanCol {
  tarikh: string;
  statusAset: string;
  namaPemeriksa: string;
}

export interface KewpaUsiaGunaCol {
  tarikh: string;
  usiaGuna: string;
  nilaiSemasa: string;
  namaPegawai: string;
}

export interface KewpaPelupusanRow {
  perkara: string;
  rujukanKelulusan: string;
  tarikhKelulusan: string;
  namaPegawai: string;
}

export interface KewpaBahagianBRow {
  noSiriKomponen: string;
  jenisJenamaModel: string;
  kos: string;
  tempohJaminan: string;
  statusKomponen: string;
  tarikhDipasang: string;
  tarikhDikeluarkan: string;
  tarikhDilupus: string;
  catatan: string;
  namaPegawai: string;
}

export interface KewpaOfficialFormData {
  borangJenis: KewpaOfficialJenis;
  noSiriPendaftaran: string;
  kementerianJabatan: string;
  bahagianCawangan: string;
  // Bahagian A — Butiran Aset
  kodNasional: string;
  keteranganAset: string;
  kategori: string;
  subKategori: string;
  jenisJenamaModel: string;
  buatan: string;
  jenisNoEnjin: string;
  noCasisSiriPembuat: string;
  noPendaftaranKenderaan: string;
  hargaPerolehanAsal: string;
  tarikhPerolehan: string;
  tarikhDiterima: string;
  noPesananKontrak: string;
  tempohJaminan: string;
  namaPembekalAlamat: string;
  spesifikasiCatatan: string;
  // Tandatangan Ketua Jabatan
  ketuaNama: string;
  ketuaJawatan: string;
  ketuaTarikh: string;
  ketuaCap: string;
  // Jadual Bahagian A
  penempatan: KewpaPenempatanCol[];
  pemeriksaan: KewpaPemeriksaanCol[];
  usiaGuna: KewpaUsiaGunaCol[];
  pelupusanRows: KewpaPelupusanRow[];
  // Bahagian B — Komponen / Aksesori
  bahagianB: KewpaBahagianBRow[];
}

function formatDateInput(raw?: string | null): string {
  if (!raw) return '';
  const str = String(raw);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const [y, m, d] = str.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }
  const dt = new Date(str);
  if (!Number.isNaN(dt.getTime())) {
    const dd = String(dt.getDate()).padStart(2, '0');
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const yyyy = dt.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }
  return str;
}

export function createEmptyBahagianBRow(): KewpaBahagianBRow {
  return {
    noSiriKomponen: '',
    jenisJenamaModel: '',
    kos: '',
    tempohJaminan: '',
    statusKomponen: '',
    tarikhDipasang: '',
    tarikhDikeluarkan: '',
    tarikhDilupus: '',
    catatan: '',
    namaPegawai: '',
  };
}

export function createEmptyPelupusanRow(): KewpaPelupusanRow {
  return {
    perkara: '',
    rujukanKelulusan: '',
    tarikhKelulusan: '',
    namaPegawai: '',
  };
}

export function buildDefaultKewpaForm(
  asset: AssetRecord | null,
  forcedJenis?: KewpaOfficialJenis,
  currentUserNama = ''
): KewpaOfficialFormData {
  const borangJenis: KewpaOfficialJenis =
    forcedJenis ||
    (asset?.aset_kategori === 'Aset Bernilai Rendah' ? 'KEW.PA-4' : 'KEW.PA-3');

  const today = formatDateInput(new Date().toISOString());
  const tarikhBeli = formatDateInput(asset?.aset_tarikh_beli);
  const jenamaModel = [asset?.aset_jenama, asset?.aset_model]
    .filter((v) => v && v.trim() !== '' && v.trim() !== '-')
    .join(' / ');

  const unitLabel = asset?.unit_nama
    ? `Bahagian Khidmat Pengurusan (BKP) — ${asset.unit_nama}`
    : 'Bahagian Khidmat Pengurusan (BKP)';

  const penempatan: KewpaPenempatanCol[] = Array.from({ length: 6 }, (_, idx) =>
    idx === 0 && asset
      ? {
          lokasi: asset.unit_nama || 'Pejabat SUK Johor',
          tarikh: tarikhBeli || today,
          namaPegawai: currentUserNama || 'Pegawai Aset BKP',
        }
      : { lokasi: '', tarikh: '', namaPegawai: '' }
  );

  const pemeriksaan: KewpaPemeriksaanCol[] = Array.from({ length: 6 }, (_, idx) =>
    idx === 0 && asset
      ? {
          tarikh: today,
          statusAset: asset.aset_status === 'Sedia' ? 'Sedang Digunakan' : asset.aset_status,
          namaPemeriksa: currentUserNama || 'Pegawai Pemeriksa BKP',
        }
      : { tarikh: '', statusAset: '', namaPemeriksa: '' }
  );

  const usiaGuna: KewpaUsiaGunaCol[] = Array.from({ length: 6 }, (_, idx) =>
    idx === 0 && asset
      ? {
          tarikh: today,
          usiaGuna: '1 Tahun',
          nilaiSemasa: Number(asset.aset_harga || 0).toFixed(2),
          namaPegawai: currentUserNama || 'Pegawai Aset BKP',
        }
      : { tarikh: '', usiaGuna: '', nilaiSemasa: '', namaPegawai: '' }
  );

  return {
    borangJenis,
    noSiriPendaftaran: asset?.aset_kod_kewpa || 'SUKJ/SUKP1/H/26/1',
    kementerianJabatan: 'Pejabat Setiausaha Kerajaan Negeri Johor',
    bahagianCawangan: unitLabel,
    kodNasional: '',
    keteranganAset: asset?.aset_nama || '',
    kategori: asset?.aset_kategori || (borangJenis === 'KEW.PA-3' ? 'Harta Modal' : 'Aset Bernilai Rendah'),
    subKategori: '',
    jenisJenamaModel: jenamaModel || asset?.aset_nama || '',
    buatan: 'Tempatan / Import',
    jenisNoEnjin: '-',
    noCasisSiriPembuat: asset?.aset_nosiri && asset.aset_nosiri !== '-' ? asset.aset_nosiri : '-',
    noPendaftaranKenderaan: '-',
    hargaPerolehanAsal: asset ? Number(asset.aset_harga || 0).toFixed(2) : '0.00',
    tarikhPerolehan: tarikhBeli,
    tarikhDiterima: tarikhBeli,
    noPesananKontrak: '',
    tempohJaminan: '1 Tahun',
    namaPembekalAlamat: '',
    spesifikasiCatatan: asset?.aset_nota || '',
    ketuaNama: '',
    ketuaJawatan: 'Setiausaha Bahagian / Ketua Unit',
    ketuaTarikh: today,
    ketuaCap: 'Pejabat Setiausaha Kerajaan Negeri Johor',
    penempatan,
    pemeriksaan,
    usiaGuna,
    pelupusanRows: [createEmptyPelupusanRow(), createEmptyPelupusanRow()],
    bahagianB: Array.from({ length: 5 }, () => createEmptyBahagianBRow()),
  };
}
