'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Database,
  Download,
  TrendingUp,
  Layers,
  Coins,
  Building2,
  History,
  Info,
  X,
} from 'lucide-react';
import type { ImportAiLogRecord } from '@/lib/db';
import { formatRM, formatTarikh } from '@/lib/format';
import {
  analyzeSpreadsheetWithAIAction,
  confirmImportToDatabaseAction,
  type AiSummaryResult,
  type AnalyzedRow,
} from '@/app/actions/import-ai';

interface ImportAiClientProps {
  logs: ImportAiLogRecord[];
}

export default function ImportAiClient({ logs }: ImportAiClientProps) {
  const router = useRouter();
  const [isAnalyzing, startAnalyzeTransition] = useTransition();
  const [isImporting, startImportTransition] = useTransition();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [analysis, setAnalysis] = useState<AiSummaryResult | null>(null);
  const [rows, setRows] = useState<AnalyzedRow[]>([]);
  const [feedback, setFeedback] = useState<{ success?: boolean; message?: string; error?: string } | null>(null);

  const handleDownloadSample = () => {
    const csvContent = [
      'Kod KEW.PA,Nama Aset,Jenama,Model,No Siri,Tarikh Beli,Harga (RM),Unit Penempatan,Status,Nama Peminjam,Tarikh Pinjam,Tarikh Pulang Dijangka,Jenis Kerosakan,Kos Baiki',
      'KEWPA-AI-2026-01,Komputer Riba Dell Latitude 5440,Dell,Latitude 5440,DL-5440-991,2026-10-01,4850.00,Unit Teknologi Maklumat,Sedia,,,,,',
      'KEWPA-AI-2026-02,Kerusi Ergonomik Staf,Apex,ProMesh,APX-202,2026-10-05,680.00,Unit Kewangan,Sedia,,,,,',
      'KEWPA-AI-2026-03,Mesin Pengimbas Dokumen Fujitsu,Fujitsu,fi-8170,FJ-817-33,2026-10-12,3200.00,Unit Sumber Manusia,Sedia,,,,,',
      'KEWPA-001-2024,Komputer Desktop Dell Optiplex,Dell,Optiplex,,2026-11-10,0,Unit Teknologi Maklumat,Dipinjam,En. Hafizuddin,2026-11-10,2026-11-20,,',
      'KEWPA-003-2024,Projektor Epson EB-FH06,Epson,EB-FH06,,2026-11-12,0,Unit Pentadbiran,Rosak,,,,Lampu projektor terbakar & kipas rosak,350.00',
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'contoh_import_bercampur_suk.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setFeedback(null);
    const formData = new FormData();
    formData.append('file', selectedFile);

    startAnalyzeTransition(async () => {
      const res = await analyzeSpreadsheetWithAIAction(formData);
      if (!res.success) {
        setFeedback({ error: res.error || 'Gagal menganalisa fail.' });
        setAnalysis(null);
        setRows([]);
      } else {
        setAnalysis(res);
        setRows(res.rows || []);
      }
    });
  };

  const toggleRow = (rowIndex: number) => {
    setRows((prev) =>
      prev.map((r) => (r.rowIndex === rowIndex ? { ...r, selected: !r.selected } : r))
    );
  };

  const toggleAll = (checked: boolean) => {
    setRows((prev) => prev.map((r) => ({ ...r, selected: checked })));
  };

  const handleConfirmImport = () => {
    if (!analysis || rows.length === 0) return;
    setFeedback(null);

    startImportTransition(async () => {
      const res = await confirmImportToDatabaseAction({
        fileName: analysis.fileName || 'import.csv',
        modAnalisis: analysis.modAnalisis || 'Gemini 3.8 Flash AI',
        jenisDataUtama: analysis.jenisDataUtama || 'aset',
        ringkasanEksekutif: analysis.ringkasanEksekutif || '',
        rows,
      });

      if (!res.success) {
        setFeedback({ error: res.error || 'Gagal mengimport data.' });
      } else {
        setFeedback({ success: true, message: res.message });
        setAnalysis(null);
        setRows([]);
        setSelectedFile(null);
        router.refresh();
      }
    });
  };

  const selectedCount = rows.filter((r) => r.selected).length;

  return (
    <div className="space-y-6">
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-[#001A4D] via-[#002B7F] to-indigo-900 text-white rounded-2xl p-6 shadow-md border-b-4 border-amber-400 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-amber-300 shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight">
                Analisis & Import Pintar AI (CSV / Excel)
              </h1>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-amber-400 text-slate-900 rounded-md">
                ADMIN SAHAJA
              </span>
            </div>
            <p className="text-xs text-blue-100/90 mt-1 max-w-2xl">
              Muat naik fail CSV atau Excel (data aset, pinjaman, kerosakan atau bercampur). AI akan mengenal pasti jenis data, menjana ringkasan dashboard, dan meminta pengesahan anda sebelum dimasukkan ke pangkalan data.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadSample}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold transition-all self-start lg:self-auto shrink-0"
        >
          <Download className="w-4 h-4 text-amber-300" />
          <span>Muat Turun Contoh CSV</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm flex items-start gap-3 border ${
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

      {/* 3. File Upload Form */}
      <form
        onSubmit={handleAnalyze}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-blue-700" />
            <span>Langkah 1: Muat Naik Fail CSV atau Excel</span>
          </h2>
          <span className="text-[11px] text-slate-400">Sokongan: .csv, .xlsx, .xls (Maks 150 baris/batch)</span>
        </div>

        <label className="block border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-slate-50/50">
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              setSelectedFile(f);
              setFeedback(null);
            }}
          />
          <UploadCloud className="w-10 h-10 text-blue-600 mx-auto mb-2" />
          {selectedFile ? (
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-800">{selectedFile.name}</p>
              <p className="text-xs text-slate-500">
                Saiz: {(selectedFile.size / 1024).toFixed(1)} KB &bull; Klik untuk tukar fail lain
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-700">
                Klik untuk pilih fail CSV / Excel dari komputer anda
              </p>
              <p className="text-xs text-slate-400">
                Nama kolum tak perlu seragam — AI akan padankan secara automatik mengikut piawaian KEW.PA
              </p>
            </div>
          )}
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!selectedFile || isAnalyzing}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#002B7F] hover:bg-blue-900 disabled:bg-slate-400 text-white rounded-xl text-xs font-bold shadow-md transition-all"
          >
            {isAnalyzing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>AI Sedang Menganalisis & Meringkaskan...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Analisis & Jana Ringkasan Dashboard</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* 4. AI Summary Dashboard & Preview Confirmation */}
      {analysis && analysis.statistik && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Summary KPI Cards */}
          <div className="bg-white rounded-2xl border-2 border-blue-200 p-6 shadow-md space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-700" />
                    <span>Dashboard Ringkasan AI: {analysis.fileName}</span>
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900">
                    {analysis.modAnalisis}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 uppercase">
                    Jenis: {analysis.jenisDataUtama}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAnalysis(null);
                  setRows([]);
                }}
                className="text-xs text-slate-400 hover:text-slate-700 flex items-center gap-1 self-start sm:self-auto"
              >
                <X className="w-4 h-4" /> Tutup Pratonton
              </button>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 uppercase flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-blue-600" /> Jumlah Rekod
                </span>
                <p className="text-2xl font-black text-slate-900 mt-1">
                  {analysis.statistik.jumlahRekod}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {analysis.statistik.rekodAset} Aset &bull; {analysis.statistik.rekodPinjaman} Pinjam &bull; {analysis.statistik.rekodKerosakan} Rosak
                </p>
              </div>

              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200">
                <span className="text-[11px] font-semibold text-blue-800 uppercase flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-blue-700" /> Jumlah Nilai Aset
                </span>
                <p className="text-xl font-black text-[#002B7F] mt-1">
                  {formatRM(analysis.statistik.jumlahNilaiRM)}
                </p>
                <p className="text-[11px] text-blue-700 mt-0.5">
                  Anggaran kos baiki: {formatRM(analysis.statistik.jumlahKosBaikiRM)}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200">
                <span className="text-[11px] font-semibold text-indigo-800 uppercase">
                  Harta Modal (KEW.PA-2)
                </span>
                <p className="text-2xl font-black text-indigo-900 mt-1">
                  {analysis.statistik.hartaModal}
                </p>
                <p className="text-[11px] text-indigo-700 mt-0.5">Nilai &ge; RM 2,000.00</p>
              </div>

              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200">
                <span className="text-[11px] font-semibold text-amber-800 uppercase">
                  Bernilai Rendah (KEW.PA-3)
                </span>
                <p className="text-2xl font-black text-amber-900 mt-1">
                  {analysis.statistik.asetBernilaiRendah}
                </p>
                <p className="text-[11px] text-amber-700 mt-0.5">Nilai &lt; RM 2,000.00</p>
              </div>
            </div>

            {/* Executive Summary + Unit Breakdown + Warnings */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 p-4 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 text-white space-y-3">
                <div className="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wider">
                  <Sparkles className="w-4 h-4" />
                  <span>Ringkasan Eksekutif AI</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-100">
                  {analysis.ringkasanEksekutif}
                </p>

                {analysis.cadanganTindakan && analysis.cadanganTindakan.length > 0 && (
                  <div className="pt-2 border-t border-slate-700">
                    <span className="text-[11px] font-bold text-emerald-300 block mb-1">
                      Cadangan Tindakan Admin:
                    </span>
                    <ul className="list-disc list-inside text-[11px] text-slate-300 space-y-1">
                      {analysis.cadanganTindakan.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-blue-700" />
                  Pecahan Mengikut Unit
                </span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto text-xs">
                  {analysis.pecahanUnit?.map((u, idx) => (
                    <div key={idx} className="flex justify-between items-center py-1 border-b border-slate-200/70">
                      <span className="text-slate-700 font-medium truncate pr-2">{u.unit}</span>
                      <span className="font-bold text-slate-900 whitespace-nowrap">
                        {u.jumlah} rekod
                      </span>
                    </div>
                  ))}
                </div>

                {analysis.isuKualiti && analysis.isuKualiti.length > 0 && (
                  <div className="pt-2 border-t border-slate-200">
                    <span className="text-[11px] font-bold text-rose-700 flex items-center gap-1 mb-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Amaran Kualiti Data:
                    </span>
                    <ul className="list-disc list-inside text-[11px] text-rose-700 space-y-0.5">
                      {analysis.isuKualiti.map((isu, i) => (
                        <li key={i}>{isu}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 5. Preview Table & Admin Confirmation */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Info className="w-4 h-4 text-blue-700" />
                  <span>Langkah 2: Pratonton & Pengesahan Sebelum Masuk Database</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Semak pemetaan data di bawah. Anda boleh nyahpilih baris yang tidak mahu diimport. ({selectedCount} daripada {rows.length} dipilih)
                </p>
              </div>

              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={isImporting || selectedCount === 0}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition-all shrink-0"
              >
                {isImporting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Sedang Memasukkan ke Database...</span>
                  </>
                ) : (
                  <>
                    <Database className="w-4 h-4" />
                    <span>Sahkan & Import {selectedCount} Rekod</span>
                  </>
                )}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                  <tr>
                    <th className="py-3 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={selectedCount === rows.length && rows.length > 0}
                        onChange={(e) => toggleAll(e.target.checked)}
                        className="rounded text-blue-600"
                      />
                    </th>
                    <th className="py-3 px-3">Jenis</th>
                    <th className="py-3 px-3">Kod KEW.PA & Nama Aset</th>
                    <th className="py-3 px-3">Kategori (Auto)</th>
                    <th className="py-3 px-3 text-right">Harga (RM)</th>
                    <th className="py-3 px-3">Unit Penempatan</th>
                    <th className="py-3 px-3">Butiran Tambahan / Amaran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr
                      key={r.rowIndex}
                      className={`transition-colors ${r.selected ? 'hover:bg-slate-50' : 'bg-slate-100/60 opacity-50'}`}
                    >
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={r.selected}
                          onChange={() => toggleRow(r.rowIndex)}
                          className="rounded text-blue-600"
                        />
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            r.jenis_rekod === 'aset'
                              ? 'bg-blue-100 text-blue-800'
                              : r.jenis_rekod === 'pinjaman'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {r.jenis_rekod}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{r.aset_nama}</div>
                        <div className="font-mono text-[11px] text-blue-800 font-semibold">
                          {r.aset_kod_kewpa}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {r.jenis_rekod === 'aset' ? (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              r.aset_kategori === 'Harta Modal'
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {r.aset_kategori}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-900 whitespace-nowrap">
                        {r.jenis_rekod === 'aset'
                          ? formatRM(r.aset_harga)
                          : r.jenis_rekod === 'kerosakan'
                          ? `Baiki: ${formatRM(r.kos_baiki || 0)}`
                          : '-'}
                      </td>
                      <td className="py-3 px-3 text-slate-700">{r.unit_nama_atau_kod}</td>
                      <td className="py-3 px-3 max-w-xs">
                        {r.jenis_rekod === 'pinjaman' && (
                          <span className="block text-[11px] text-slate-700">
                            Peminjam: <strong>{r.peminjam_nama}</strong> ({r.tarikh_pulang_dijangka})
                          </span>
                        )}
                        {r.jenis_rekod === 'kerosakan' && (
                          <span className="block text-[11px] text-rose-700">
                            {r.jenis_kerosakan}
                          </span>
                        )}
                        {r.amaran && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 mt-0.5">
                            <AlertTriangle className="w-3 h-3" /> {r.amaran}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 6. Recent AI Import History */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <History className="w-4 h-4 text-slate-600" />
            <span>Sejarah Ringkasan & Import AI ({logs.length})</span>
          </h3>
          <span className="text-xs text-slate-400">tbl_import_ai_log</span>
        </div>

        {logs.length === 0 ? (
          <div className="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            Belum ada sejarah import AI setakat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                <tr>
                  <th className="py-2.5 px-3">Tarikh</th>
                  <th className="py-2.5 px-3">Nama Fail</th>
                  <th className="py-2.5 px-3">Jenis & Mod</th>
                  <th className="py-2.5 px-3">Rekod Berjaya</th>
                  <th className="py-2.5 px-3">Ringkasan AI</th>
                  <th className="py-2.5 px-3 text-right">Nilai Import</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.import_id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                      {formatTarikh(log.created_at)}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-800">{log.nama_fail}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold text-[10px] uppercase mr-1">
                        {log.jenis_data}
                      </span>
                      <span className="text-[10px] text-slate-500">{log.mod_analisis}</span>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-emerald-700 whitespace-nowrap">
                      {log.rekod_berjaya} / {log.jumlah_rekod}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 max-w-md">{log.ringkasan_ai}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900 whitespace-nowrap">
                      {formatRM(Number(log.jumlah_nilai || 0))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
