'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { AssetRecord, UnitRecord } from '@/lib/db';
import type { KewpaArchiveRecord } from '@/lib/data';
import { formatRM, formatTarikh } from '@/lib/format';
import { saveKewpaReportAction } from '@/app/actions/reports';
import { 
  FileText, 
  Printer, 
  Box, 
  Archive, 
  Building2, 
  Calendar, 
  CheckCircle2, 
  AlertTriangle,
  RotateCw,
  Coins
} from 'lucide-react';

interface LaporanKewpaClientProps {
  jenis: 'KEW.PA-2' | 'KEW.PA-3';
  tahun: number;
  unitId: number;
  items: AssetRecord[];
  units: UnitRecord[];
  availableYears: number[];
  archiveRecords: KewpaArchiveRecord[];
  currentUserNama: string;
}

export default function LaporanKewpaClient({
  jenis,
  tahun,
  unitId,
  items,
  units,
  availableYears,
  archiveRecords,
  currentUserNama,
}: LaporanKewpaClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [selectedJenis, setSelectedJenis] = useState<'KEW.PA-2' | 'KEW.PA-3'>(jenis);
  const [selectedTahun, setSelectedTahun] = useState<number>(tahun);
  const [selectedUnitId, setSelectedUnitId] = useState<number>(unitId);

  const [feedback, setFeedback] = useState<{ success?: boolean; message?: string; error?: string } | null>(null);

  const totalAset = items.length;
  const totalNilai = items.reduce((sum, it) => sum + Number(it.aset_harga || 0), 0);

  const handleFilterChange = (newJenis = selectedJenis, newTahun = selectedTahun, newUnit = selectedUnitId) => {
    setSelectedJenis(newJenis);
    setSelectedTahun(newTahun);
    setSelectedUnitId(newUnit);
    router.push(`/admin/laporan-kewpa?jenis=${encodeURIComponent(newJenis)}&tahun=${newTahun}&unit_id=${newUnit}`);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSaveArchive = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await saveKewpaReportAction({
        tahun: selectedTahun,
        jenis: selectedJenis,
        unit_id: selectedUnitId,
        jumlah_aset: totalAset,
        jumlah_nilai: totalNilai,
      });

      if (res?.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: true, message: res.message });
        router.refresh();
      }
    });
  };

  const currentUnitName = units.find((u) => u.unit_id === selectedUnitId)?.unit_nama;

  return (
    <div className="space-y-6">
      {/* 1. Page Header (No Print) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 text-blue-700 rounded-xl">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                Penjanaan Laporan Rasmi KEW.PA
              </h2>
              <p className="text-sm text-slate-500">
                Pematuhan Tatacara Pengurusan Aset Alih Kerajaan (TPA) Negeri Johor
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold shadow-md transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Laporan (PDF)</span>
          </button>

          <button
            type="button"
            onClick={handleSaveArchive}
            disabled={isPending}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-700/20 transition-all"
          >
            <Box className="w-4 h-4" />
            <span>{isPending ? 'Menyimpan...' : 'Simpan ke Arkib'}</span>
          </button>
        </div>
      </div>

      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`no-print p-4 rounded-xl text-sm flex items-start gap-3 border ${
            feedback.error
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          {feedback.error ? (
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <span className="font-medium">{feedback.error || feedback.message}</span>
        </div>
      )}

      {/* 2. Interactive Filter Form (No Print) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Jenis Laporan KEW.PA
            </label>
            <select
              value={selectedJenis}
              onChange={(e) => handleFilterChange(e.target.value as 'KEW.PA-2' | 'KEW.PA-3', selectedTahun, selectedUnitId)}
              className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
            >
              <option value="KEW.PA-2">KEW.PA-2: Daftar Harta Modal</option>
              <option value="KEW.PA-3">KEW.PA-3: Daftar Aset Bernilai Rendah</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Tahun Kewangan
            </label>
            <select
              value={selectedTahun}
              onChange={(e) => handleFilterChange(selectedJenis, Number(e.target.value), selectedUnitId)}
              className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Penempatan Unit / Bahagian
            </label>
            <select
              value={selectedUnitId}
              onChange={(e) => handleFilterChange(selectedJenis, selectedTahun, Number(e.target.value))}
              className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
            >
              <option value={0}>-- Semua Unit Pejabat ({units.length} Unit) --</option>
              {units.map((u) => (
                <option key={u.unit_id} value={u.unit_id}>
                  {u.unit_kod} - {u.unit_nama}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={() => handleFilterChange()}
              className="w-full py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold border border-blue-200 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
              title="Muat Semula"
            >
              <RotateCw className="w-3.5 h-3.5 shrink-0" />
              <span>Muat Semula</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Official Printable Sheet (KEW.PA Sheet) */}
      <div className="kewpa-sheet bg-white rounded-2xl border border-slate-200 shadow-md p-8 sm:p-10 space-y-6">
        {/* Letterhead */}
        <div className="border-b-2 border-slate-900 pb-5 text-center relative">
          <div className="flex justify-between items-start mb-2">
            <div className="text-left text-xs leading-snug">
              <span className="font-extrabold text-slate-900 text-sm tracking-wide">
                KERAJAAN NEGERI JOHOR
              </span>
              <br />
              <span className="text-slate-600 font-medium">
                Pejabat Setiausaha Kerajaan Johor
              </span>
            </div>
            <div className="text-right">
              <span className="inline-block border-2 border-slate-900 px-3.5 py-1 text-xs font-black uppercase tracking-wider bg-slate-50 text-slate-900">
                {selectedJenis}
              </span>
            </div>
          </div>

          <h3 className="text-base sm:text-lg font-black uppercase tracking-wider text-slate-900 mt-3">
            {selectedJenis === 'KEW.PA-2' ? 'DAFTAR HARTA MODAL' : 'DAFTAR ASET ALIH BERNILAI RENDAH'}
          </h3>
          <p className="text-xs text-slate-600 mt-1">
            Tatacara Pengurusan Aset Alih Kerajaan (TPA) &bull; Tahun Penilaian:{' '}
            <strong className="text-slate-900 font-bold">{selectedTahun}</strong>
            {selectedUnitId > 0 && currentUnitName && (
              <>
                {' '}&bull; Unit: <strong className="text-slate-900 font-bold">{currentUnitName}</strong>
              </>
            )}
          </p>
        </div>

        {/* Official Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border border-slate-900">
            <thead className="bg-slate-100 border-b border-slate-900 text-slate-900 font-bold text-center">
              <tr>
                <th className="py-2.5 px-2 border-r border-slate-900 w-10">Bil</th>
                <th className="py-2.5 px-3 border-r border-slate-900 w-36">
                  No. Siri Pendaftaran<br />
                  <span className="text-[10px] font-normal text-slate-500">(Format SUKJ/SUKP1)</span>
                </th>
                <th className="py-2.5 px-3 border-r border-slate-900">
                  Keterangan Aset<br />
                  <span className="text-[10px] font-normal text-slate-500">(Nama, Jenama & Model)</span>
                </th>
                <th className="py-2.5 px-2 border-r border-slate-900 w-28">No. Siri Pembuat</th>
                <th className="py-2.5 px-2 border-r border-slate-900 w-24">Tarikh Beli</th>
                <th className="py-2.5 px-3 border-r border-slate-900 w-28 text-right">Harga Asal (RM)</th>
                <th className="py-2.5 px-2 border-r border-slate-900 w-20">Unit</th>
                <th className="py-2.5 px-2 w-20">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500 italic">
                    Tiada rekod aset ditemui untuk parameter laporan ini.
                  </td>
                </tr>
              ) : (
                items.map((item, index) => (
                  <tr key={item.aset_id} className="hover:bg-slate-50/80">
                    <td className="py-2 px-2 text-center border-r border-slate-300 font-medium text-slate-700">
                      {index + 1}
                    </td>
                    <td className="py-2 px-3 border-r border-slate-300 font-mono font-bold text-blue-900">
                      {item.aset_kod_kewpa}
                    </td>
                    <td className="py-2 px-3 border-r border-slate-300">
                      <div className="font-bold text-slate-900">{item.aset_nama}</div>
                      <div className="text-[11px] text-slate-500">
                        {(item.aset_jenama || '-') + ' / ' + (item.aset_model || '-')}
                      </div>
                    </td>
                    <td className="py-2 px-2 border-r border-slate-300 font-mono text-[11px] text-slate-700">
                      {item.aset_nosiri || '-'}
                    </td>
                    <td className="py-2 px-2 text-center border-r border-slate-300 text-slate-700">
                      {formatTarikh(item.aset_tarikh_beli)}
                    </td>
                    <td className="py-2 px-3 text-right border-r border-slate-300 font-bold text-slate-900">
                      {Number(item.aset_harga).toLocaleString('ms-MY', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2 px-2 text-center border-r border-slate-300 text-slate-700 font-medium">
                      {item.unit_kod || '-'}
                    </td>
                    <td className="py-2 px-2 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.aset_status === 'Sedia'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.aset_status === 'Dipinjam'
                            ? 'bg-blue-100 text-blue-800'
                            : item.aset_status === 'Rosak'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-neutral-800 text-white'
                        }`}
                      >
                        {item.aset_status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-slate-100 border-t-2 border-slate-900 font-bold">
              <tr>
                <td colSpan={5} className="py-2.5 px-3 text-right border-r border-slate-900 uppercase">
                  JUMLAH KESELURUHAN (RM):
                </td>
                <td className="py-2.5 px-3 text-right border-r border-slate-900 text-blue-900 text-sm">
                  {totalNilai.toLocaleString('ms-MY', { minimumFractionDigits: 2 })}
                </td>
                <td colSpan={2} className="py-2.5 px-3 text-center text-slate-700">
                  {totalAset} Unit Aset
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Signatures Block */}
        <div className="grid grid-cols-3 gap-6 pt-8 mt-6 text-center border-t border-slate-300 text-xs">
          <div>
            <p className="text-slate-500 mb-8">Disediakan Oleh:</p>
            <div className="border-b border-dotted border-slate-900 w-4/5 mx-auto mb-2" />
            <p className="font-bold text-slate-900 uppercase">{currentUserNama || 'Pegawai Aset'}</p>
            <p className="text-slate-500 text-[11px]">Pegawai Aset / Pengesah</p>
            <p className="text-slate-500 text-[11px]">Tarikh: {new Date().toLocaleDateString('ms-MY')}</p>
          </div>

          <div>
            <p className="text-slate-500 mb-3">Cop Rasmi Jabatan:</p>
            <div className="w-28 h-20 border-2 border-dashed border-slate-300 rounded-lg mx-auto flex items-center justify-center text-slate-300 text-[10px]">
              Cop Rasmi
            </div>
          </div>

          <div>
            <p className="text-slate-500 mb-8">Disahkan & Diluluskan Oleh:</p>
            <div className="border-b border-dotted border-slate-900 w-4/5 mx-auto mb-2" />
            <p className="font-bold text-slate-900 uppercase">DATO&apos; SETIAUSAHA KERAJAAN JOHOR</p>
            <p className="text-slate-500 text-[11px]">Pegawai Pengawal</p>
            <p className="text-slate-500 text-[11px]">Tarikh: .....................................</p>
          </div>
        </div>
      </div>

      {/* 4. Past Reports Archive (No Print) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Archive className="w-5 h-5 text-slate-600" />
            <h3 className="font-bold text-slate-800 text-sm">
              Arkib Laporan KEW.PA Terdahulu ({archiveRecords.length})
            </h3>
          </div>
          <span className="text-xs text-slate-400">Rekod Arkib Rasmi</span>
        </div>

        {archiveRecords.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            Tiada laporan disimpan dalam arkib setakat ini. Tekan &apos;Simpan ke Arkib&apos; di atas untuk merekod salinan rasmi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th className="py-2.5 px-3">Tarikh Dijana</th>
                  <th className="py-2.5 px-3">Jenis Laporan</th>
                  <th className="py-2.5 px-3">Tahun</th>
                  <th className="py-2.5 px-3">Dijana Oleh</th>
                  <th className="py-2.5 px-3 text-right">Ringkasan Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {archiveRecords.map((rec) => {
                  let parsed: { jumlah_aset?: number; jumlah_nilai?: number } = {};
                  try {
                    parsed = JSON.parse(rec.laporan_data);
                  } catch {
                    parsed = {};
                  }

                  return (
                    <tr key={rec.laporan_id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                        {formatTarikh(rec.generated_at)}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-blue-900">
                        {rec.laporan_jenis}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-700">
                        {rec.laporan_tahun}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {rec.user_nama || 'Pegawai Sistem'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-slate-800">
                        {parsed.jumlah_aset ? `${parsed.jumlah_aset} aset` : '-'}
                        {parsed.jumlah_nilai ? ` • ${formatRM(parsed.jumlah_nilai)}` : ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
