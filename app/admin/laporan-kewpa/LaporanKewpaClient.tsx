'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { AssetRecord, UnitRecord } from '@/lib/db';
import type { KewpaArchiveRecord } from '@/lib/data';
import { formatRM, formatTarikh } from '@/lib/format';
import { saveKewpaReportAction } from '@/app/actions/reports';
import KewpaOfficialFormEditor from './KewpaOfficialFormEditor';
import KewpaInspectionEditor from './KewpaInspectionEditor';
import {
  FileText,
  Printer,
  Box,
  Archive,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  FileEdit,
  Table2,
  ClipboardCheck,
} from 'lucide-react';

interface LaporanKewpaClientProps {
  jenis: 'KEW.PA-2' | 'KEW.PA-3';
  tahun: number;
  unitId: number;
  items: AssetRecord[];
  allAssets: AssetRecord[];
  initialAssetId?: number;
  initialTab?: 'borang' | 'pemeriksaan' | 'senarai';
  latestInspectionTahun: number | null;
  latestInspectionMap: Record<string, string>;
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
  allAssets,
  initialAssetId,
  initialTab = 'borang',
  latestInspectionTahun,
  latestInspectionMap,
  units,
  availableYears,
  archiveRecords,
  currentUserNama,
}: LaporanKewpaClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [activeTab, setActiveTab] = useState<'borang' | 'pemeriksaan' | 'senarai'>(initialTab);
  const [selectedFormAssetId, setSelectedFormAssetId] = useState<number | undefined>(initialAssetId);

  const [selectedJenis, setSelectedJenis] = useState<'KEW.PA-2' | 'KEW.PA-3'>(jenis);
  const [selectedTahun, setSelectedTahun] = useState<number>(tahun);
  const [selectedUnitId, setSelectedUnitId] = useState<number>(unitId);

  // Editable inline fields for Tab 2 (Senarai Ringkasan Daftar)
  const [summaryOrgName, setSummaryOrgName] = useState('KERAJAAN NEGERI JOHOR');
  const [summaryDeptName, setSummaryDeptName] = useState(
    'Pejabat Setiausaha Kerajaan Johor • Bahagian Khidmat Pengurusan (BKP)'
  );
  const [summaryTitle, setSummaryTitle] = useState(
    jenis === 'KEW.PA-2' ? 'SENARAI DAFTAR HARTA MODAL' : 'SENARAI DAFTAR ASET ALIH BERNILAI RENDAH'
  );
  const [summaryKodBadge, setSummaryKodBadge] = useState(
    jenis === 'KEW.PA-2' ? 'KEW.PA-3 (RINGKASAN)' : 'KEW.PA-4 (RINGKASAN)'
  );
  const [summarySubtitleNote, setSummarySubtitleNote] = useState('');
  const [prepNama, setPrepNama] = useState(currentUserNama || 'Pegawai Aset');
  const [prepJawatan, setPrepJawatan] = useState('Pegawai Aset / Pengesah (BKP)');
  const [prepTarikh, setPrepTarikh] = useState(() => new Date().toLocaleDateString('ms-MY'));
  const [approveNama, setApproveNama] = useState("DATO' SETIAUSAHA KERAJAAN JOHOR");
  const [approveJawatan, setApproveJawatan] = useState('Pegawai Pengawal');
  const [approveTarikh, setApproveTarikh] = useState('');

  const [feedback, setFeedback] = useState<{ success?: boolean; message?: string; error?: string } | null>(null);

  const totalAset = items.length;
  const totalNilai = items.reduce((sum, it) => sum + Number(it.aset_harga || 0), 0);

  const handleFilterChange = (newJenis = selectedJenis, newTahun = selectedTahun, newUnit = selectedUnitId) => {
    setSelectedJenis(newJenis);
    setSelectedTahun(newTahun);
    setSelectedUnitId(newUnit);
    if (newJenis !== selectedJenis) {
      setSummaryTitle(
        newJenis === 'KEW.PA-2' ? 'SENARAI DAFTAR HARTA MODAL' : 'SENARAI DAFTAR ASET ALIH BERNILAI RENDAH'
      );
      setSummaryKodBadge(newJenis === 'KEW.PA-2' ? 'KEW.PA-3 (RINGKASAN)' : 'KEW.PA-4 (RINGKASAN)');
    }
    router.push(
      `/admin/laporan-kewpa?tab=senarai&jenis=${encodeURIComponent(newJenis)}&tahun=${newTahun}&unit_id=${newUnit}`
    );
  };

  const handleOpenOfficialForm = (asetId: number) => {
    setSelectedFormAssetId(asetId);
    setActiveTab('borang');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSaveArchive = () => {
    setFeedback(null);
    startTransition(async () => {
      const archiveJenis = selectedJenis === 'KEW.PA-2' ? 'KEW.PA-3' : 'KEW.PA-4';
      const res = await saveKewpaReportAction({
        tahun: selectedTahun,
        jenis: archiveJenis,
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
                Pekeliling Perbendaharaan AM 2.3 &bull; Pejabat Setiausaha Kerajaan Negeri Johor
              </p>
            </div>
          </div>
        </div>

        {activeTab === 'senarai' && (
          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold shadow-md transition-all whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Laporan (PDF)</span>
            </button>

            <button
              type="button"
              onClick={handleSaveArchive}
              disabled={isPending}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-700/20 transition-all whitespace-nowrap"
            >
              <Box className="w-4 h-4" />
              <span>{isPending ? 'Menyimpan...' : 'Simpan ke Arkib'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Mode Switcher Tabs (No Print) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-2 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('borang')}
          className={`flex items-center justify-center gap-2 px-3.5 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'borang'
              ? 'bg-[#002B7F] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <FileEdit className="w-4 h-4 shrink-0" />
          <span>Borang Rasmi KEW.PA-3 &amp; KEW.PA-4</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pemeriksaan')}
          className={`flex items-center justify-center gap-2 px-3.5 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'pemeriksaan'
              ? 'bg-[#002B7F] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <ClipboardCheck className="w-4 h-4 shrink-0" />
          <span>Pemeriksaan Aset (KEW.PA-11)</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTab === 'pemeriksaan'
                ? 'bg-white/20 text-white'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {allAssets.length} Aset
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('senarai')}
          className={`flex items-center justify-center gap-2 px-3.5 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'senarai'
              ? 'bg-[#002B7F] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Table2 className="w-4 h-4 shrink-0" />
          <span>Senarai Ringkasan Daftar</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTab === 'senarai'
                ? 'bg-white/20 text-white'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {allAssets.length} Aset
          </span>
        </button>
      </div>

      {/* TAB 1: Official Editable KEW.PA-3 & KEW.PA-4 Form Editor */}
      {activeTab === 'borang' && (
        <KewpaOfficialFormEditor
          key={selectedFormAssetId ?? 'default'}
          allAssets={allAssets}
          initialAssetId={selectedFormAssetId}
          currentUserNama={currentUserNama}
          onArchived={() => router.refresh()}
        />
      )}

      {/* TAB 2: Full Online Physical Inspection Sheet (KEW.PA-11) */}
      {activeTab === 'pemeriksaan' && (
        <KewpaInspectionEditor
          allAssets={allAssets}
          units={units}
          currentUserNama={currentUserNama}
          latestInspectionTahun={latestInspectionTahun}
          latestInspectionMap={latestInspectionMap}
        />
      )}

      {/* TAB 2: Multi-Asset Summary Report (Also Inline Editable) */}
      {activeTab === 'senarai' && (
        <>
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
          <div className="no-print bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Kategori Daftar KEW.PA
                </label>
                <select
                  value={selectedJenis}
                  onChange={(e) =>
                    handleFilterChange(e.target.value as 'KEW.PA-2' | 'KEW.PA-3', selectedTahun, selectedUnitId)
                  }
                  className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                >
                  <option value="KEW.PA-2">KEW.PA-3: Daftar Harta Modal</option>
                  <option value="KEW.PA-3">KEW.PA-4: Daftar Aset Bernilai Rendah</option>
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

            <div className="flex items-center gap-2 text-[11px] text-slate-600 bg-blue-50/70 border border-blue-200/80 rounded-xl px-3.5 py-2">
              <FileEdit className="w-4 h-4 text-blue-700 shrink-0" />
              <span>
                Tajuk laporan, catatan rujukan, serta nama &amp; jawatan penandatangan di bawah boleh diklik dan <strong>diedit terus sebelum mencetak</strong>. Klik <strong>Buka Borang</strong> pada mana-mana aset untuk membuka kad rasmi KEW.PA-3 / KEW.PA-4 penuh aset tersebut.
              </span>
            </div>
          </div>

          {/* 3. Official Printable Sheet (Summary KEW.PA Sheet) */}
          <div className="kewpa-sheet bg-white rounded-2xl border border-slate-200 shadow-md p-8 sm:p-10 space-y-6">
            {/* Letterhead (Inline Editable) */}
            <div className="border-b-2 border-slate-900 pb-5 text-center relative">
              <div className="flex justify-between items-start gap-4 mb-2">
                <div className="flex items-center gap-3 text-left flex-1">
                  <img
                    src="/logosuk.jpg"
                    alt="Logo Rasmi SUK Johor"
                    className="w-16 h-16 object-contain shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      value={summaryOrgName}
                      onChange={(e) => setSummaryOrgName(e.target.value)}
                      className="w-full font-extrabold text-slate-900 text-sm tracking-wide bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 rounded focus:outline-hidden"
                    />
                    <input
                      type="text"
                      value={summaryDeptName}
                      onChange={(e) => setSummaryDeptName(e.target.value)}
                      className="w-full text-xs text-slate-600 font-medium bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 rounded focus:outline-hidden"
                    />
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="inline-block border-2 border-slate-900 px-3 py-1 bg-slate-50">
                    <input
                      type="text"
                      value={summaryKodBadge}
                      onChange={(e) => setSummaryKodBadge(e.target.value)}
                      className="text-xs font-black uppercase tracking-wider bg-transparent text-slate-900 text-center w-40 focus:outline-hidden focus:bg-blue-50"
                    />
                  </div>
                </div>
              </div>

              <input
                type="text"
                value={summaryTitle}
                onChange={(e) => setSummaryTitle(e.target.value)}
                className="w-full text-center text-base sm:text-lg font-black uppercase tracking-wider text-slate-900 mt-3 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-2 py-0.5 rounded focus:outline-hidden"
              />
              <p className="text-xs text-slate-600 mt-1">
                Tatacara Pengurusan Aset Alih Kerajaan (TPA) &bull; Tahun Penilaian:{' '}
                <strong className="text-slate-900 font-bold">{selectedTahun}</strong>
                {selectedUnitId > 0 && currentUnitName && (
                  <>
                    {' '}&bull; Unit: <strong className="text-slate-900 font-bold">{currentUnitName}</strong>
                  </>
                )}
              </p>
              <input
                type="text"
                value={summarySubtitleNote}
                onChange={(e) => setSummarySubtitleNote(e.target.value)}
                placeholder="Klik di sini untuk tambah no. rujukan fail / catatan tambahan (pilihan)..."
                className={`w-full text-center text-[11px] text-slate-600 mt-1 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-2 py-0.5 rounded focus:outline-hidden ${
                  !summarySubtitleNote ? 'no-print' : ''
                }`}
              />
            </div>

            {/* Official Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-900">
                <thead className="bg-slate-100 border-b border-slate-900 text-slate-900 font-bold text-center">
                  <tr>
                    <th className="py-2.5 px-2 border-r border-slate-900 w-10">Bil</th>
                    <th className="py-2.5 px-3 border-r border-slate-900 w-36">
                      No. Siri Pendaftaran
                      <br />
                      <span className="text-[10px] font-normal text-slate-500">(Format SUKJ/SUKP1)</span>
                    </th>
                    <th className="py-2.5 px-3 border-r border-slate-900">
                      Keterangan Aset
                      <br />
                      <span className="text-[10px] font-normal text-slate-500">(Nama, Jenama &amp; Model)</span>
                    </th>
                    <th className="py-2.5 px-2 border-r border-slate-900 w-28">No. Siri Pembuat</th>
                    <th className="py-2.5 px-2 border-r border-slate-900 w-24">Tarikh Beli</th>
                    <th className="py-2.5 px-3 border-r border-slate-900 w-28 text-right">Harga Asal (RM)</th>
                    <th className="py-2.5 px-2 border-r border-slate-900 w-20">Unit</th>
                    <th className="py-2.5 px-2 w-20">Status</th>
                    <th className="no-print py-2.5 px-2 border-l border-slate-900 w-28">Borang Rasmi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-500 italic">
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
                        <td className="no-print py-2 px-2 text-center border-l border-slate-300">
                          <button
                            type="button"
                            onClick={() => handleOpenOfficialForm(item.aset_id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap"
                          >
                            <FileEdit className="w-3 h-3" />
                            <span>Buka Borang</span>
                          </button>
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
                    <td className="no-print py-2.5 px-2 border-l border-slate-900" />
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Signatures Block (Inline Editable) */}
            <div className="grid grid-cols-3 gap-6 pt-8 mt-6 text-center border-t border-slate-300 text-xs">
              <div>
                <p className="text-slate-500 mb-8">Disediakan Oleh:</p>
                <div className="border-b border-dotted border-slate-900 w-4/5 mx-auto mb-2" />
                <input
                  type="text"
                  value={prepNama}
                  onChange={(e) => setPrepNama(e.target.value)}
                  className="w-full text-center font-bold text-slate-900 uppercase bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 rounded focus:outline-hidden"
                />
                <input
                  type="text"
                  value={prepJawatan}
                  onChange={(e) => setPrepJawatan(e.target.value)}
                  className="w-full text-center text-slate-500 text-[11px] bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 rounded focus:outline-hidden"
                />
                <div className="flex items-center justify-center gap-1 text-slate-500 text-[11px] mt-0.5">
                  <span>Tarikh:</span>
                  <input
                    type="text"
                    value={prepTarikh}
                    onChange={(e) => setPrepTarikh(e.target.value)}
                    className="w-28 text-center text-slate-700 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 rounded focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <p className="text-slate-500 mb-3">Cop Rasmi Jabatan:</p>
                <div className="w-28 h-20 border-2 border-dashed border-slate-300 rounded-lg mx-auto flex items-center justify-center text-slate-300 text-[10px]">
                  Cop Rasmi
                </div>
              </div>

              <div>
                <p className="text-slate-500 mb-8">Disahkan &amp; Diluluskan Oleh:</p>
                <div className="border-b border-dotted border-slate-900 w-4/5 mx-auto mb-2" />
                <input
                  type="text"
                  value={approveNama}
                  onChange={(e) => setApproveNama(e.target.value)}
                  className="w-full text-center font-bold text-slate-900 uppercase bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 rounded focus:outline-hidden"
                />
                <input
                  type="text"
                  value={approveJawatan}
                  onChange={(e) => setApproveJawatan(e.target.value)}
                  className="w-full text-center text-slate-500 text-[11px] bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 rounded focus:outline-hidden"
                />
                <div className="flex items-center justify-center gap-1 text-slate-500 text-[11px] mt-0.5">
                  <span>Tarikh:</span>
                  <input
                    type="text"
                    value={approveTarikh}
                    onChange={(e) => setApproveTarikh(e.target.value)}
                    placeholder="............................."
                    className="w-28 text-center text-slate-700 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 rounded focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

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
            Tiada laporan disimpan dalam arkib setakat ini. Tekan &apos;Arkib&apos; atau &apos;Simpan ke Arkib&apos; di atas untuk merekod salinan rasmi.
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
                  let parsed: { jumlah_aset?: number; jumlah_nilai?: number; no_siri?: string | null } = {};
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
                      <td className="py-2.5 px-3 font-bold text-blue-900 whitespace-nowrap">
                        {rec.laporan_jenis}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-700">
                        {rec.laporan_tahun}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {rec.user_nama || 'Pegawai Sistem'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-slate-800">
                        {parsed.no_siri && (
                          <span className="font-mono text-[11px] text-blue-800 mr-2">
                            {parsed.no_siri}
                          </span>
                        )}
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
