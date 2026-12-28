'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Trash2, 
  AlertTriangle, 
  X, 
  FileCheck2, 
  Printer, 
  Archive, 
  CheckCircle2, 
  ShieldAlert,
  Calendar,
  Building2,
  DollarSign,
  UserCheck
} from 'lucide-react';
import { lupusDanPadamAssetAction } from '@/app/actions/pelupusan';
import { deleteAssetAction } from '@/app/actions/assets';
import SijilPelupusanModal from './SijilPelupusanModal';
import type { PelupusanRecord } from '@/lib/db';
import { formatRM } from '@/lib/format';

interface AssetDeleteModalProps {
  assetId: number;
  kodKewpa: string;
  namaAset: string;
  status: string;
  kategori?: string;
  harga?: number;
  unitNama?: string;
}

export default function AssetDeleteModal({
  assetId,
  kodKewpa,
  namaAset,
  status,
  kategori = 'Harta Modal',
  harga = 0,
  unitNama = 'SUK Johor',
}: AssetDeleteModalProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'lupus' | 'padam'>('lupus');
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Form Fields
  const [kaedah, setKaedah] = useState('Musnah / Buang');
  const [sebab, setSebab] = useState('Rosak dan tidak ekonomik untuk dibaiki');
  const [nilaiSemasa, setNilaiSemasa] = useState('0.00');
  const [tarikhPelupusan, setTarikhPelupusan] = useState(new Date().toISOString().split('T')[0]);
  const [lokasi, setLokasi] = useState('Ibu Pejabat SUK Johor');
  const [saksi1, setSaksi1] = useState('Pegawai Pemeriksa 1');
  const [saksi2, setSaksi2] = useState('Pegawai Pemeriksa 2');
  const [catatan, setCatatan] = useState('');
  const [tindakanInventori, setTindakanInventori] = useState<'Dilupuskan' | 'Dipadam'>('Dilupuskan');

  // Success state with generated report
  const [successData, setSuccessData] = useState<{
    pelupusan_id: number;
    no_rujukan: string;
    record: PelupusanRecord;
  } | null>(null);

  // View Certificate Modal
  const [showCertificate, setShowCertificate] = useState(false);

  const handleOpen = () => {
    setError(null);
    setModalMode('lupus');
    setSuccessData(null);
    setShowCertificate(false);
    setIsOpen(true);
  };

  const handleDirectDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteAssetAction(assetId);
      if (!res.success) {
        setError(res.error || 'Gagal memadam rekod aset.');
      } else {
        handleClose();
        router.refresh();
      }
    });
  };

  const handleClose = () => {
    setIsOpen(false);
    setSuccessData(null);
    setShowCertificate(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await lupusDanPadamAssetAction({
        aset_id: assetId,
        kaedah_pelupusan: kaedah,
        sebab_pelupusan: sebab,
        nilai_semasa: parseFloat(nilaiSemasa) || 0,
        tarikh_pelupusan: tarikhPelupusan,
        lokasi_pelupusan: lokasi,
        pegawai_saksi_1: saksi1,
        pegawai_saksi_2: saksi2,
        catatan: catatan,
        tindakan_inventori: tindakanInventori,
      });

      if (!res.success) {
        setError(res.error || 'Gagal memproses pelupusan aset.');
      } else if (res.pelupusan_id && res.no_rujukan) {
        const createdRecord: PelupusanRecord = {
          pelupusan_id: res.pelupusan_id,
          aset_id: assetId,
          no_rujukan: res.no_rujukan,
          aset_kod_kewpa: kodKewpa,
          aset_nama: namaAset,
          aset_kategori: kategori as 'Harta Modal' | 'Aset Bernilai Rendah',
          aset_harga_asal: harga,
          unit_penempatan: unitNama,
          kaedah_pelupusan: kaedah,
          sebab_pelupusan: sebab,
          nilai_semasa: parseFloat(nilaiSemasa) || 0,
          tarikh_pelupusan: tarikhPelupusan,
          lokasi_pelupusan: lokasi,
          pegawai_pelupus_nama: 'Pentadbir Sistem',
          pegawai_saksi_1: saksi1,
          pegawai_saksi_2: saksi2,
          catatan: catatan,
          tindakan_inventori: tindakanInventori,
        };

        setSuccessData({
          pelupusan_id: res.pelupusan_id,
          no_rujukan: res.no_rujukan,
          record: createdRecord,
        });

        router.refresh();
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
        title="Lupus / Padam Aset"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {/* Main Disposal & Deletion Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="bg-gradient-to-r from-red-700 to-rose-800 text-white p-4 sm:p-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-amber-300">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm sm:text-base">Borang Pelupusan Aset Alih</h3>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-amber-400 text-slate-900 rounded-md">
                      KEW.PA-19
                    </span>
                  </div>
                  <p className="text-xs text-rose-100">
                    Penjanaan laporan & perakuan rasmi Tatacara Pengurusan Aset Alih Kerajaan (TPA)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="text-rose-200 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Success State Screen */}
            {successData ? (
              <div className="p-6 sm:p-8 space-y-6 text-center">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle2 className="w-9 h-9" />
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-lg font-bold text-slate-900">
                    Laporan Pelupusan Aset Berjaya Dijana!
                  </h4>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Aset <strong>{kodKewpa}</strong> ({namaAset}) telah didaftarkan ke dalam sistem pelupusan dengan status{' '}
                    <strong className="text-slate-800">{tindakanInventori}</strong>.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl max-w-md mx-auto text-xs space-y-2 text-left">
                  <div className="flex justify-between">
                    <span className="text-slate-500">No. Rujukan Rasmi:</span>
                    <span className="font-mono font-bold text-blue-900">{successData.no_rujukan}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Kaedah Pelupusan:</span>
                    <span className="font-semibold text-slate-800">{kaedah}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Nilai Sisa Diperolehi:</span>
                    <span className="font-bold text-emerald-700">{formatRM(parseFloat(nilaiSemasa) || 0)}</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCertificate(true)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-700/20 transition-all"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Cetak Sijil Pelupusan (KEW.PA-19)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      router.push('/admin/laporan-pelupusan');
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all border border-slate-300"
                  >
                    <Archive className="w-4 h-4" />
                    <span>Lihat Arkib Pelupusan</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full sm:w-auto px-4 py-2.5 text-xs text-slate-500 hover:text-slate-800"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-5 sm:p-6 space-y-5">
                {/* Mode Switcher: Official Disposal (KEW.PA-19) vs Direct Delete */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setModalMode('lupus');
                      setError(null);
                    }}
                    className={`py-2 px-3 rounded-lg font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      modalMode === 'lupus'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Lupus Aset (KEW.PA-19)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalMode('padam');
                      setError(null);
                    }}
                    className={`py-2 px-3 rounded-lg font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      modalMode === 'padam'
                        ? 'bg-slate-800 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Padam Rekod Sahaja</span>
                  </button>
                </div>

                {modalMode === 'padam' ? (
                  <div className="space-y-4 text-xs">
                    {error && (
                      <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <span>{error}</span>
                      </div>
                    )}

                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Padam Kekal Tanpa Rekod Pelupusan (Contoh: Salah Daftar / Ujian):
                      </span>
                      <h4 className="font-bold text-slate-900 text-sm">{namaAset}</h4>
                      <p className="font-mono text-blue-900 font-semibold text-[11px]">
                        {kodKewpa} &bull; {unitNama} &bull; {formatRM(harga)}
                      </p>
                    </div>

                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        Tindakan ini akan <strong>memadam terus rekod aset ini tanpa memasukkannya ke dalam Laporan Pelupusan (KEW.PA-19)</strong>. Jika aset benar-benar dilupuskan secara rasmi, gunakan tab <strong>Lupus Aset (KEW.PA-19)</strong>.
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={handleClose}
                        disabled={isPending}
                        className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleDirectDelete}
                        disabled={isPending || status === 'Dipinjam'}
                        className="px-5 py-2.5 bg-slate-900 hover:bg-black disabled:bg-slate-400 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>{isPending ? 'Memadam...' : 'Sahkan Padam Rekod'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
              /* Disposal Form Screen */
              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Target Asset Information Banner */}
                <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Aset Untuk Dilupuskan / Dibuang:
                      </span>
                      <h4 className="font-bold text-slate-900 text-sm mt-0.5">{namaAset}</h4>
                      <p className="font-mono text-blue-900 font-semibold text-[11px] mt-0.5">
                        {kodKewpa}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-slate-200 text-slate-800">
                      {status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-slate-600">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Kategori:</span>
                      <span className="font-semibold text-slate-700">{kategori}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Harga Perolehan Asal:</span>
                      <span className="font-bold text-slate-900">{formatRM(harga)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Penempatan:</span>
                      <span className="font-medium text-slate-700">{unitNama}</span>
                    </div>
                  </div>
                </div>

                {status === 'Dipinjam' && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Aset sedang dipinjam. Anda mesti menyelesaikan pemulangan pinjaman sebelum aset boleh dilupuskan.
                    </span>
                  </div>
                )}

                {/* Form Fields Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  {/* Kaedah Pelupusan */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Kaedah Pelupusan <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={kaedah}
                      onChange={(e) => setKaedah(e.target.value)}
                      required
                      className="w-full py-2 px-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-none bg-white text-xs font-semibold"
                    >
                      <option value="Musnah / Buang">Musnah / Buang (Tapak Pelupusan Berlesen)</option>
                      <option value="Jualan Sisa / Besi Buruk">Jualan Sisa / Besi Buruk (Scrap/Kitar Semula)</option>
                      <option value="Pindahan / Hadiah">Pindahan / Hadiah (Agensi/Sekolah/Institusi)</option>
                      <option value="Tukar Ganti / Kanibalisasi">Tukar Ganti / Kanibalisasi (Alat Ganti)</option>
                      <option value="Tender / Sebut Harga Awam">Tender / Sebut Harga Awam</option>
                    </select>
                  </div>

                  {/* Sebab Pelupusan */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Sebab & Justifikasi Pelupusan <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={sebab}
                      onChange={(e) => setSebab(e.target.value)}
                      required
                      className="w-full py-2 px-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-none bg-white text-xs font-semibold"
                    >
                      <option value="Rosak dan tidak ekonomik untuk dibaiki">Rosak dan tidak ekonomik untuk dibaiki</option>
                      <option value="Usang dan telah melebihi jangka hayat ekonomi">Usang dan melebihi jangka hayat ekonomi</option>
                      <option value="Teknologi lapuk dan tiada lagi sokongan pembekal">Teknologi lapuk dan tiada sokongan alat ganti</option>
                      <option value="Pecah / Terbakar / Musnah fizikal sepenuhnya">Pecah / Terbakar / Musnah fizikal sepenuhnya</option>
                      <option value="Tidak diperlukan lagi oleh jabatan / Unit bertindih">Tidak diperlukan lagi / Pertindihan fungsi</option>
                    </select>
                  </div>

                  {/* Nilai Semasa / Nilai Sisa Terhasil */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Anggaran Nilai Semasa / Nilai Sisa (RM)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">
                        RM
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        value={nilaiSemasa}
                        onChange={(e) => setNilaiSemasa(e.target.value)}
                        placeholder="0.00"
                        className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl font-mono text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Tarikh Pelupusan */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Tarikh Pelupusan
                    </label>
                    <input
                      type="date"
                      value={tarikhPelupusan}
                      onChange={(e) => setTarikhPelupusan(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
                    />
                  </div>

                  {/* Pegawai Saksi 1 */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Pegawai Saksi 1 (Lembaga Pemeriksa)
                    </label>
                    <input
                      type="text"
                      value={saksi1}
                      onChange={(e) => setSaksi1(e.target.value)}
                      placeholder="Nama Saksi 1"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
                    />
                  </div>

                  {/* Pegawai Saksi 2 */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Pegawai Saksi 2 (Lembaga Pemeriksa)
                    </label>
                    <input
                      type="text"
                      value={saksi2}
                      onChange={(e) => setSaksi2(e.target.value)}
                      placeholder="Nama Saksi 2"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
                    />
                  </div>

                  {/* Lokasi Pelupusan */}
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      Lokasi Pelupusan Dijalankan
                    </label>
                    <input
                      type="text"
                      value={lokasi}
                      onChange={(e) => setLokasi(e.target.value)}
                      placeholder="Cth: Tapak Pelupusan Berlesen / Stor Pelupusan SUK Johor"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
                    />
                  </div>

                  {/* Catatan Tambahan */}
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">
                      Catatan / Kelulusan Mesyuarat
                    </label>
                    <textarea
                      rows={2}
                      value={catatan}
                      onChange={(e) => setCatatan(e.target.value)}
                      placeholder="Cth: Diluluskan dalam Mesyuarat Lembaga Pelupusan Aset Kerajaan Bil. 3/2026..."
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Tindakan Inventori Selection */}
                <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl space-y-2 text-xs">
                  <span className="font-bold text-slate-800 block">
                    Tindakan Pada Pangkalan Data Inventori:
                  </span>
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="tindakan_inventori"
                        value="Dilupuskan"
                        checked={tindakanInventori === 'Dilupuskan'}
                        onChange={() => setTindakanInventori('Dilupuskan')}
                        className="text-rose-600 focus:ring-rose-500"
                      />
                      <span className="text-slate-800 font-medium">
                        <strong>Tukar Status ke &apos;Dilupuskan&apos; (Disyorkan)</strong> &bull; Memelihara sejarah audit dan transaksi lampau.
                      </span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="tindakan_inventori"
                        value="Dipadam"
                        checked={tindakanInventori === 'Dipadam'}
                        onChange={() => setTindakanInventori('Dipadam')}
                        className="text-rose-600 focus:ring-rose-500"
                      />
                      <span className="text-slate-600">
                        <strong>Padam Rekod Sepenuhnya dari Inventori Aktif</strong> &bull; Data aset kekal disimpan dalam Arkib Sijil Pelupusan.
                      </span>
                    </label>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={isPending}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={isPending || status === 'Dipinjam'}
                    className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-400 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-600/20 flex items-center gap-2"
                  >
                    {isPending ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Memproses Pelupusan...</span>
                      </>
                    ) : (
                      <>
                        <FileCheck2 className="w-4 h-4" />
                        <span>Sahkan Pelupusan & Jana KEW.PA-19</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sijil Pelupusan Modal (Viewer/Printer) */}
      {successData && (
        <SijilPelupusanModal
          record={successData.record}
          isOpen={showCertificate}
          onClose={() => setShowCertificate(false)}
        />
      )}
    </>
  );
}
