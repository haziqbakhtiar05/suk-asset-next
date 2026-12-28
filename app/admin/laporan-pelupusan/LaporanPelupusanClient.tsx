'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { PelupusanRecord } from '@/lib/db';
import { formatTarikh, formatRM } from '@/lib/format';
import SijilPelupusanModal from '@/components/SijilPelupusanModal';
import { 
  FileCheck2, 
  Printer, 
  Search, 
  Filter, 
  RotateCw, 
  ShieldCheck, 
  Coins, 
  Archive, 
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Tag
} from 'lucide-react';

interface LaporanPelupusanClientProps {
  records: PelupusanRecord[];
  stats: {
    total: number;
    nilai_asal: number;
    nilai_semasa: number;
    tahun_ini: number;
  };
  availableYears: number[];
  currentYear: number;
  currentKaedah: string;
  currentQ: string;
}

export default function LaporanPelupusanClient({
  records,
  stats,
  availableYears,
  currentYear,
  currentKaedah,
  currentQ,
}: LaporanPelupusanClientProps) {
  const router = useRouter();

  const [tahun, setTahun] = useState<number>(currentYear);
  const [kaedah, setKaedah] = useState<string>(currentKaedah);
  const [searchQuery, setSearchQuery] = useState<string>(currentQ);

  // Selected record for KEW.PA-19 Certificate Modal
  const [activeRecord, setActiveRecord] = useState<PelupusanRecord | null>(null);

  const handleFilter = (newTahun = tahun, newKaedah = kaedah, newQ = searchQuery) => {
    setTahun(newTahun);
    setKaedah(newKaedah);
    setSearchQuery(newQ);

    const params = new URLSearchParams();
    if (newTahun > 0) params.set('tahun', String(newTahun));
    if (newKaedah && newKaedah !== 'Semua') params.set('kaedah', newKaedah);
    if (newQ.trim()) params.set('q', newQ.trim());

    router.push(`/admin/laporan-pelupusan?${params.toString()}`);
  };

  const handlePrintSummary = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* 1. Page Header (No Print) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-50 text-rose-700 rounded-xl">
              <FileCheck2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-800">
                  Laporan & Arkib Pelupusan Aset Kerajaan
                </h2>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-amber-400 text-slate-900 rounded-md">
                  KEW.PA-19
                </span>
              </div>
              <p className="text-sm text-slate-500">
                Perekodan perakuan dan sijil pelupusan aset mengikut Tatacara Pengurusan Aset Alih (TPA) Negeri Johor
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handlePrintSummary}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-md transition-all self-start md:self-auto"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak Senarai Pelupusan</span>
        </button>
      </div>

      {/* 2. KPI Summary Cards (No Print) */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Jumlah Dilupuskan
            </span>
            <p className="text-2xl font-black text-rose-600 mt-1">{stats.total} unit</p>
          </div>
          <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center">
            <Archive className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Nilai Perolehan Asal
            </span>
            <p className="text-xl font-black text-slate-800 mt-1">{formatRM(stats.nilai_asal)}</p>
          </div>
          <div className="w-12 h-12 bg-blue-50 text-blue-700 rounded-xl flex items-center justify-center">
            <Coins className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Nilai Sisa / Hasil
            </span>
            <p className="text-xl font-black text-emerald-600 mt-1">{formatRM(stats.nilai_semasa)}</p>
          </div>
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Pelupusan Tahun Ini
            </span>
            <p className="text-2xl font-black text-amber-600 mt-1">{stats.tahun_ini} unit</p>
          </div>
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
            <Calendar className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 3. Search & Filter Bar (No Print) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Carian Penuh
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari No. Rujukan, No. Siri Pendaftaran, Nama Aset..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleFilter(tahun, kaedah, searchQuery)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Tahun Pelupusan
            </label>
            <select
              value={tahun}
              onChange={(e) => handleFilter(Number(e.target.value), kaedah, searchQuery)}
              className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-rose-500 focus:outline-none bg-white"
            >
              <option value={0}>-- Semua Tahun --</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Kaedah Pelupusan
            </label>
            <select
              value={kaedah}
              onChange={(e) => handleFilter(tahun, e.target.value, searchQuery)}
              className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-rose-500 focus:outline-none bg-white"
            >
              <option value="Semua">-- Semua Kaedah --</option>
              <option value="Musnah / Buang">Musnah / Buang</option>
              <option value="Jualan Sisa / Besi Buruk">Jualan Sisa / Besi Buruk</option>
              <option value="Pindahan / Hadiah">Pindahan / Hadiah</option>
              <option value="Tukar Ganti / Kanibalisasi">Tukar Ganti / Kanibalisasi</option>
              <option value="Tender / Sebut Harga Awam">Tender / Sebut Harga Awam</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={() => handleFilter()}
              className="w-full py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold border border-rose-200 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
              title="Tapis"
            >
              <Filter className="w-3.5 h-3.5 shrink-0" />
              <span>Tapis</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Official Report Table / Printable Sheet */}
      <div className="kewpa-sheet bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Printable Header */}
        <div className="p-6 border-b border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <img
                src="/logosuk.jpg"
                alt="Logo Rasmi SUK Johor"
                className="w-14 h-14 object-contain shrink-0"
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900 text-sm tracking-wide">
                    KERAJAAN NEGERI JOHOR
                  </span>
                  <span className="text-slate-400">&bull;</span>
                  <span className="text-xs text-slate-600 font-semibold">
                    REKOD DAFTAR PELUPUSAN ASET ALIH (KEW.PA-19)
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Jumlah Rekod: <strong>{records.length} aset</strong>
                  {tahun > 0 && <> &bull; Tahun: <strong>{tahun}</strong></>}
                  {kaedah !== 'Semua' && <> &bull; Kaedah: <strong>{kaedah}</strong></>}
                </p>
              </div>
            </div>
            <div className="text-right text-xs text-slate-400 font-mono">
              Dicetak: {new Date().toLocaleDateString('ms-MY')}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {records.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
                <Archive className="w-6 h-6" />
              </div>
              <p className="text-slate-600 font-bold text-sm">Tiada Rekod Pelupusan Ditemui</p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Tiada aset yang telah dilupuskan atau memenuhi syarat penapis carian ini. Apabila aset dipadam atau dilupuskan, laporan KEW.PA-19 akan diarkibkan di sini secara automatik.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">No. Rujukan & Tarikh</th>
                  <th className="py-3 px-4">Aset Kerajaan</th>
                  <th className="py-3 px-4">Kaedah & Sebab Pelupusan</th>
                  <th className="py-3 px-4 text-right">Nilai Asal (RM)</th>
                  <th className="py-3 px-4 text-right">Nilai Sisa (RM)</th>
                  <th className="py-3 px-4">Pegawai Pelupus</th>
                  <th className="py-3 px-4 text-right no-print">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec.pelupusan_id} className="hover:bg-slate-50 transition-colors">
                    {/* No Rujukan & Tarikh */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-mono font-bold text-blue-900 text-xs block">
                        {rec.no_rujukan}
                      </span>
                      <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {formatTarikh(rec.tarikh_pelupusan)}
                      </span>
                    </td>

                    {/* Aset Info */}
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{rec.aset_nama}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono text-[11px] font-semibold text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded">
                          {rec.aset_kod_kewpa}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          &bull; {rec.unit_penempatan || 'SUK Johor'}
                        </span>
                      </div>
                    </td>

                    {/* Kaedah & Sebab */}
                    <td className="py-3 px-4">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                        {rec.kaedah_pelupusan}
                      </span>
                      <p className="text-[11px] text-slate-600 mt-1 italic max-w-xs">
                        {rec.sebab_pelupusan}
                      </p>
                    </td>

                    {/* Nilai Asal */}
                    <td className="py-3 px-4 text-right font-semibold text-slate-800 whitespace-nowrap">
                      {formatRM(rec.aset_harga_asal)}
                    </td>

                    {/* Nilai Sisa */}
                    <td className="py-3 px-4 text-right font-bold text-emerald-700 whitespace-nowrap">
                      {formatRM(rec.nilai_semasa)}
                    </td>

                    {/* Pegawai Pelupus & Saksi */}
                    <td className="py-3 px-4 text-slate-600">
                      <p className="font-semibold text-slate-800">{rec.pegawai_pelupus_nama}</p>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Saksi: {rec.pegawai_saksi_1 || '-'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right no-print whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setActiveRecord(rec)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-bold transition-all shadow-xs"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Sijil KEW.PA-19</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-bold border-t border-slate-200">
                <tr>
                  <td colSpan={3} className="py-3 px-4 text-right uppercase text-slate-600">
                    Jumlah Keseluruhan ({records.length} unit):
                  </td>
                  <td className="py-3 px-4 text-right text-slate-900">
                    {formatRM(records.reduce((sum, r) => sum + Number(r.aset_harga_asal || 0), 0))}
                  </td>
                  <td className="py-3 px-4 text-right text-emerald-800">
                    {formatRM(records.reduce((sum, r) => sum + Number(r.nilai_semasa || 0), 0))}
                  </td>
                  <td colSpan={2} className="no-print"></td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>

      {/* Sijil Modal */}
      {activeRecord && (
        <SijilPelupusanModal
          record={activeRecord}
          isOpen={Boolean(activeRecord)}
          onClose={() => setActiveRecord(null)}
        />
      )}
    </div>
  );
}
