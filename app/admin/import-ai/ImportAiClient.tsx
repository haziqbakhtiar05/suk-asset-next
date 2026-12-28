'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LabelList,
} from 'recharts';
import {
  UploadCloud,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  MapPinOff,
  ArrowRight,
  Database,
  BarChart3,
  Repeat,
  Trash2,
  Loader2,
  Target,
  Cpu,
  ChevronDown,
  ChevronUp,
  Search,
  Sparkles,
  ClipboardCheck,
  MapPin,
} from 'lucide-react';
import {
  analyzeReportMlAction,
  deleteReportBatchAction,
  loadBaselineDemoMlAction,
  saveReportAndImportAction,
} from '@/app/actions/import-ai';
import type { LaporanPemeriksaanRecord } from '@/lib/db';
import type { ReportMlAnalyticsResult } from '@/lib/ml/placement-ml-engine';

interface RepeatOffenderRow {
  aset_kod_kewpa: string;
  aset_nama: string;
  unit_rekod_kod: string;
  kekerapan_tidak_selari: number;
  jumlah_laporan: number;
  lokasi_terkini: string;
  purata_risiko: number;
}

interface ImportAiClientProps {
  initialBatches: LaporanPemeriksaanRecord[];
  initialRepeatOffenders: RepeatOffenderRow[];
}

const ZONE_COLORS: Record<string, string> = {
  'Selari di Unit Rekod': '#10b981',
  'Stor / Simpanan Pusat': '#002B7F',
  'Simpanan Pegawai / Bilik Individu': '#f59e0b',
  'Serahan / Agensi Luar': '#8b5cf6',
  'Ruang Gunasama / Fasiliti': '#06b6d4',
  'Unit SUK Lain': '#ec4899',
  'Tidak Ditemui / Berisiko Hilang': '#ef4444',
};

interface TopAssetChartRow {
  namaPenuh: string;
  labelPendek: string;
  jumlahBerubah: number;
  jumlahSemua: number;
  kadarBerubah: number;
  unitDominan: string;
  lokasiDominan: string;
  kategori: string;
}

function AssetRelocTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: TopAssetChartRow }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-sky-50 border-2 border-sky-400 rounded-xl shadow-lg p-3 text-xs max-w-xs">
      <div className="font-bold text-slate-900">{item.namaPenuh}</div>
      <div className="mt-1 text-slate-700">
        Berubah lokasi:{' '}
        <strong className="text-[#002B7F]">
          {item.jumlahBerubah} / {item.jumlahSemua} unit ({item.kadarBerubah}%)
        </strong>
      </div>
      <div className="mt-1 text-[11px] text-slate-600">
        Aliran utama: <strong className="font-mono text-[#002B7F]">{item.unitDominan}</strong>{' '}
        &rarr; <strong className="text-slate-900">{item.lokasiDominan}</strong>
      </div>
      <div className="text-[10px] text-slate-500 mt-0.5">{item.kategori}</div>
    </div>
  );
}

export default function ImportAiClient({
  initialBatches,
  initialRepeatOffenders,
}: ImportAiClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const [result, setResult] = useState<ReportMlAnalyticsResult | null>(null);
  const [syncToInventory, setSyncToInventory] = useState(false);

  // Collapsible ML technical evaluation panel state
  const [showMlPanel, setShowMlPanel] = useState(false);
  const [predRiskFilter, setPredRiskFilter] = useState<'Semua' | 'Kritikal' | 'Tinggi' | 'Sederhana' | 'Rendah'>('Semua');
  const [predSearch, setPredSearch] = useState('');

  const handleRunBaseline = async () => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    setSaveMessage(null);
    try {
      const res = await loadBaselineDemoMlAction();
      if (!res.success) {
        setErrorMsg(res.error || 'Gagal menjalankan analisis data rasmi 2025.');
        setResult(null);
      } else {
        setResult(res);
      }
    } catch {
      setErrorMsg('Ralat pelayan semasa menjalankan enjin ML.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    setSelectedFiles(files);
    setErrorMsg(null);
    setSaveMessage(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter((f) =>
      /\.(xlsx|xls|csv)$/i.test(f.name)
    );
    if (files.length === 0) {
      setErrorMsg('Sila lepaskan fail berformat Excel (.xlsx / .xls) atau CSV (.csv) sahaja.');
      return;
    }
    setSelectedFiles(files);
    setErrorMsg(null);
    setSaveMessage(null);
  };

  const handleAnalyzeUpload = async () => {
    if (selectedFiles.length === 0) {
      setErrorMsg('Sila pilih sekurang-kurangnya satu fail Laporan Pemeriksaan Excel/CSV terlebih dahulu.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMsg(null);
    setSaveMessage(null);

    try {
      const fd = new FormData();
      for (const f of selectedFiles) {
        fd.append('file', f);
      }
      const res = await analyzeReportMlAction(fd);
      if (!res.success) {
        setErrorMsg(res.error || 'Gagal menganalisis fail.');
        setResult(null);
      } else {
        setResult(res);
      }
    } catch {
      setErrorMsg('Ralat pelayan semasa memproses fail laporan.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveSnapshot = async () => {
    if (!result) return;
    setIsSaving(true);
    setErrorMsg(null);
    setSaveMessage(null);
    try {
      const rfAcc = result.evaluasiModel.perbandinganModel[0]?.accuracy || 0;
      const res = await saveReportAndImportAction({
        fileName: result.fileName,
        tahunPemeriksaan: result.tahunPemeriksaan,
        ringkasanMl: result.ringkasanEksekutif,
        ketepatanModelCv: rfAcc,
        statistik: result.statistik,
        predictions: result.predictions,
        syncToInventory,
      });

      if (!res.success) {
        setErrorMsg(res.error || 'Gagal menyimpan rekod laporan.');
      } else {
        setSaveMessage(res.message || 'Rekod laporan berjaya disimpan.');
        router.refresh();
      }
    } catch {
      setErrorMsg('Ralat semasa menyimpan rekod ke pangkalan data.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteBatch = async (laporanId: number) => {
    if (!confirm('Padam rekod sejarah laporan pemeriksaan ini daripada pangkalan data?')) return;
    setDeletingId(laporanId);
    try {
      const res = await deleteReportBatchAction(laporanId);
      if (res.success) {
        router.refresh();
      } else {
        setErrorMsg(res.error || 'Gagal memadam rekod.');
      }
    } finally {
      setDeletingId(null);
    }
  };

  // Top 8 most frequently relocated asset types from uploaded report
  const topRelocatedAssets = useMemo<TopAssetChartRow[]>(() => {
    if (!result) return [];
    const groups = new Map<
      string,
      {
        nama: string;
        kategori: string;
        semua: number;
        berubah: number;
        unitCounts: Map<string, number>;
        locCounts: Map<string, number>;
      }
    >();

    for (const p of result.predictions) {
      const key = p.namaAset.toLowerCase();
      const g = groups.get(key) || {
        nama: p.namaAset,
        kategori: p.kategoriKewpa,
        semua: 0,
        berubah: 0,
        unitCounts: new Map(),
        locCounts: new Map(),
      };
      g.semua++;
      if (p.statusLokasi !== 'Selari') {
        g.berubah++;
        g.unitCounts.set(p.unitRekodKod, (g.unitCounts.get(p.unitRekodKod) || 0) + 1);
        g.locCounts.set(p.lokasiSebenarBersih, (g.locCounts.get(p.lokasiSebenarBersih) || 0) + 1);
      }
      groups.set(key, g);
    }

    return Array.from(groups.values())
      .filter((g) => g.berubah > 0)
      .sort((a, b) => b.berubah - a.berubah || b.semua - a.semua)
      .slice(0, 8)
      .map((g) => {
        const topUnit = Array.from(g.unitCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
        const topLoc = Array.from(g.locCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
        return {
          namaPenuh: g.nama,
          labelPendek: g.nama.length > 24 ? g.nama.slice(0, 23) + '…' : g.nama,
          jumlahBerubah: g.berubah,
          jumlahSemua: g.semua,
          kadarBerubah: Math.round((g.berubah / g.semua) * 100),
          unitDominan: topUnit,
          lokasiDominan: topLoc,
          kategori: g.kategori,
        };
      });
  }, [result]);

  // Unit chart comparing actual relocated count vs Random Forest forecast count
  const unitChartData = useMemo(() => {
    if (!result) return [];
    return result.pecahanUnit.map((u) => ({
      unit: u.unitKod,
      namaPenuh: u.unitNama,
      'Berubah Semasa (Unit)': u.tidakSelari + u.berisikoHilang,
      'Ramalan Seterusnya (Unit)': u.ramalanAsetBermasalah,
    }));
  }, [result]);

  const zonePieData = useMemo(() => {
    if (!result) return [];
    return result.pecahanZonDestinasi.map((z) => ({
      name: z.zon,
      value: z.bilangan,
      peratus: z.peratus,
      color: ZONE_COLORS[z.zon] || '#64748b',
    }));
  }, [result]);

  const filteredPredictions = useMemo(() => {
    if (!result) return [];
    const q = predSearch.trim().toLowerCase();
    return result.predictions
      .filter((p) => {
        if (predRiskFilter !== 'Semua' && p.tahapRisiko !== predRiskFilter) return false;
        if (!q) return true;
        return (
          p.kodKewpa.toLowerCase().includes(q) ||
          p.namaAset.toLowerCase().includes(q) ||
          p.unitRekodKod.toLowerCase().includes(q) ||
          p.lokasiSebenarBersih.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.skorRisiko - a.skorRisiko);
  }, [result, predRiskFilter, predSearch]);

  return (
    <div className="space-y-6">
      {/* Top Hero Banner */}
      <div className="bg-gradient-to-r from-[#002B7F] via-blue-900 to-indigo-950 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="flex items-start gap-4 relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <BarChart3 className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight">
              Analitik Laporan &amp; Ramalan Perubahan Lokasi Aset
            </h1>
            <p className="text-xs text-blue-100 mt-1 max-w-2xl leading-relaxed">
              Muat naik fail laporan pemeriksaan aset SUK Johor (.xlsx / .xls / .csv) untuk
              mengenal pasti <strong>aset yang paling kerap berubah lokasi</strong>, aliran
              perpindahan antara unit, serta ramalan bilangan aset berubah bagi pemeriksaan
              seterusnya.
            </p>
          </div>
        </div>
        <div className="h-1 bg-amber-400 absolute bottom-0 left-0 right-0" />
      </div>

      {/* Upload Dropzone Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-slate-300 hover:border-[#002B7F] hover:bg-blue-50/30 transition-all rounded-2xl p-6 text-center cursor-pointer"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#002B7F] flex items-center justify-center mx-auto mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>
          <h2 className="text-sm font-bold text-slate-800">
            Muat Naik Fail Laporan Pemeriksaan Aset (Excel / CSV)
          </h2>

          {selectedFiles.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {selectedFiles.map((f, i) => (
                <span
                  key={`${f.name}-${i}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold bg-blue-50 text-[#002B7F] border border-blue-200 px-3 py-1.5 rounded-xl"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{f.name}</span>
                  <span className="text-[10px] text-slate-500">
                    ({(f.size / 1024).toFixed(1)} KB)
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRunBaseline}
              disabled={isAnalyzing}
              className="px-4 py-2.5 bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-[#002B7F] border border-blue-200 text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Analisis Data Rasmi 2025 (215 Aset)</span>
            </button>
            <Link
              href="/admin/laporan-kewpa?tab=pemeriksaan"
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Borang Pemeriksaan (KEW.PA-11)</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={handleAnalyzeUpload}
            disabled={isAnalyzing || selectedFiles.length === 0}
            className="w-full sm:w-auto px-5 py-2.5 bg-[#002B7F] hover:bg-[#001f5c] disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menjalankan Analitik &amp; Ramalan...</span>
              </>
            ) : (
              <>
                <BarChart3 className="w-4 h-4" />
                <span>Jana Dashboard Analitik &amp; Ramalan</span>
              </>
            )}
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Pengesahan / Analisis Gagal</p>
              <p className="mt-0.5">{errorMsg}</p>
            </div>
          </div>
        )}

        {saveMessage && (
          <div className="mt-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Berjaya Disimpan ke Pangkalan Data</p>
              <p className="mt-0.5">{saveMessage}</p>
            </div>
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* LIVE ANALYTICS & ML FORECAST DASHBOARD                              */}
      {/* =================================================================== */}
      {result && (
        <div className="space-y-6">
          {/* Row 1: 4 Clean KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
              <p className="text-xs font-semibold text-slate-500">Jumlah Rekod Laporan</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">
                {result.statistik.jumlahRekod}
              </h3>
              <p className="text-[11px] text-slate-500 mt-1">
                {result.statistik.hartaModal} Harta Modal &bull; {result.statistik.asetBernilaiRendah} Nilai Rendah
              </p>
              {result.jumlahTypoDibetulkan > 0 && (
                <p className="text-[10px] text-[#002B7F] font-semibold mt-0.5">
                  {result.jumlahTypoDibetulkan} ejaan/varian lokasi dibersihkan
                </p>
              )}
              <div className="h-1 bg-[#002B7F] absolute bottom-0 left-0 right-0" />
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
              <p className="text-xs font-semibold text-slate-500">Kekal di Lokasi Rekod</p>
              <h3 className="text-2xl font-bold text-emerald-600 mt-1">
                {result.statistik.selari}
              </h3>
              <p className="text-[11px] text-emerald-700 font-medium mt-1">
                {(100 - result.statistik.kadarKetidakselarasan).toFixed(1)}% selari dengan daftar asal
              </p>
              <div className="h-1 bg-emerald-500 absolute bottom-0 left-0 right-0" />
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
              <p className="text-xs font-semibold text-slate-500">Berubah Lokasi / Tiada Rekod</p>
              <h3 className="text-2xl font-bold text-amber-600 mt-1">
                {result.statistik.beradaDiTempatLain + result.statistik.berisikoHilang}
              </h3>
              <p className="text-[11px] text-amber-700 font-semibold mt-1">
                {result.statistik.kadarKetidakselarasan}% berada di luar unit asal
              </p>
              <div className="h-1 bg-amber-500 absolute bottom-0 left-0 right-0" />
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
              <p className="text-xs font-semibold text-slate-500">Ramalan (Pemeriksaan Seterusnya)</p>
              <h3 className="text-2xl font-bold text-indigo-700 mt-1">
                ~{result.statistik.ramalanJumlahBermasalah} Aset
              </h3>
              <p className="text-[11px] text-slate-600 mt-1">
                Jangkaan aset berkemungkinan berubah lokasi
              </p>
              <div className="h-1 bg-indigo-600 absolute bottom-0 left-0 right-0" />
            </div>
          </div>

          {/* Row 2: Executive Summary + Save to Database Action */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
              <div className="flex-1 space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#002B7F]">
                    Ringkasan Eksekutif &amp; Cadangan Semakan
                  </span>
                  <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                    {result.formatDikesan} &bull; Tahun {result.tahunPemeriksaan}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{result.ringkasanEksekutif}</p>
                <ul className="space-y-1.5">
                  {result.cadanganTindakan.map((c, idx) => (
                    <li key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:w-80 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 shrink-0">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-[#002B7F]" />
                  <span>Simpan Rekod &amp; Jejak Kekerapan</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Menyimpan laporan ini membolehkan sistem menjejak kekerapan aset yang sama berulang
                  kali berubah lokasi merentas pemeriksaan.
                </p>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncToInventory}
                    onChange={(e) => setSyncToInventory(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-[#002B7F]"
                  />
                  <span>
                    Turut daftar / kemaskini rekod ke inventori utama aset
                  </span>
                </label>
                <button
                  type="button"
                  onClick={handleSaveSnapshot}
                  disabled={isSaving}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Database className="w-4 h-4" />
                  )}
                  <span>Simpan Laporan ke Pangkalan Data</span>
                </button>
              </div>
            </div>
          </div>

          {/* Row 3: Top Relocated Assets Chart + Destination Zone Pie Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Horizontal Bar Chart: Most Frequently Relocated Assets */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
              <div className="mb-4">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Aset Paling Kerap Berubah Lokasi (Top 8)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Jenis aset yang paling banyak ditemui di lokasi berbeza daripada daftar asal.
                </p>
              </div>
              {topRelocatedAssets.length === 0 ? (
                <div className="h-72 flex items-center justify-center text-xs text-slate-400">
                  Semua aset dalam laporan ini kekal di lokasi asal.
                </div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={topRelocatedAssets}
                      layout="vertical"
                      margin={{ top: 6, right: 56, left: 6, bottom: 6 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                      <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis
                        type="category"
                        dataKey="labelPendek"
                        width={155}
                        tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 600 }}
                      />
                      <Tooltip
                        content={<AssetRelocTooltip />}
                        cursor={{ fill: 'rgba(59, 130, 246, 0.08)' }}
                      />
                      <Bar
                        dataKey="jumlahBerubah"
                        fill="#2563eb"
                        radius={[0, 6, 6, 0]}
                        barSize={20}
                        minPointSize={10}
                      >
                        <LabelList
                          dataKey="jumlahBerubah"
                          position="right"
                          formatter={(val: unknown) => `${val} unit`}
                          style={{ fontSize: '11px', fontWeight: 700, fill: '#0f172a' }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Pie Chart: Destination Zone Distribution */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
              <div className="mb-4">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Taburan Zon Lokasi Sebenar Aset
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Ke mana aset SUK Johor paling kerap berada semasa pemeriksaan fizikal.
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={zonePieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {zonePieData.map((entry, idx) => (
                        <Cell key={`cell-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => [`${val} aset`, 'Bilangan']}
                      contentStyle={{
                        backgroundColor: '#f0f9ff',
                        borderColor: '#38bdf8',
                        borderWidth: '2px',
                        fontSize: '12px',
                        borderRadius: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Row 4: Unit Relocation Comparison (Actual vs ML Forecast) + Dominant Flows */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Bar Chart: Actual vs Forecast Relocations per Unit */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
              <div className="mb-4">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Bilangan Aset Berubah Lokasi Mengikut Unit (Semasa vs Ramalan)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Perbandingan bilangan aset berubah lokasi semasa dengan jangkaan pemeriksaan seterusnya.
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={unitChartData} margin={{ top: 12, right: 12, left: -12, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="unit" tick={{ fontSize: 11, fill: '#334155' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#f0f9ff',
                        borderColor: '#38bdf8',
                        borderWidth: '2px',
                        fontSize: '12px',
                        borderRadius: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="Berubah Semasa (Unit)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Ramalan Seterusnya (Unit)" fill="#002B7F" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Top Movement Flows */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 px-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2">
                  <MapPinOff className="w-4 h-4 text-amber-600" />
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Aliran Pergerakan Dominan
                  </h3>
                </div>
                <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                  Top {result.aliranPergerakan.length}
                </span>
              </div>
              <div className="p-4 space-y-3 max-h-80 overflow-y-auto">
                {result.aliranPergerakan.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    Semua aset berada selari di unit rekod.
                  </p>
                ) : (
                  result.aliranPergerakan.map((flow, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono font-bold text-[#002B7F] bg-blue-50 px-1.5 py-0.5 rounded shrink-0">
                            {flow.dariUnitKod}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-semibold text-slate-800 truncate" title={flow.keLokasi}>
                            {flow.keLokasi}
                          </span>
                        </div>
                        <span className="font-bold text-slate-700 shrink-0">
                          {flow.bilangan} ({flow.peratus}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#002B7F] rounded-full"
                          style={{ width: `${Math.min(100, Math.max(4, flow.peratus))}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-400">Zon: {flow.zonDestinasi}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Row 5: Clean Unit Forecast Summary Table (No Kritikal/Tinggi Risk Badges) */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 px-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-[#002B7F]" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Ringkasan &amp; Ramalan Perubahan Lokasi Mengikut Unit
                </h3>
              </div>
              <span className="text-[10px] font-bold bg-blue-100 text-[#002B7F] px-2 py-0.5 rounded-full">
                {result.pecahanUnit.length} Unit
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-white border-b border-slate-200 text-[10px] uppercase text-slate-500 font-bold">
                  <tr>
                    <th className="py-2.5 px-4">Unit</th>
                    <th className="py-2.5 px-3 text-center">Jumlah Aset</th>
                    <th className="py-2.5 px-3 text-center">Kekal di Rekod</th>
                    <th className="py-2.5 px-3 text-center">Berubah Lokasi</th>
                    <th className="py-2.5 px-3 text-center">Ramalan Seterusnya</th>
                    <th className="py-2.5 px-4">Lokasi Tumpuan Utama</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {result.pecahanUnit.map((u) => (
                    <tr key={u.unitKod} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4">
                        <div className="font-mono font-bold text-[#002B7F]">{u.unitKod}</div>
                        <div className="text-[10px] text-slate-500">{u.unitNama}</div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-slate-800">
                        {u.jumlahAset}
                      </td>
                      <td className="py-2.5 px-3 text-center font-medium text-emerald-700">
                        {u.selari}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-amber-700">
                        {u.tidakSelari + u.berisikoHilang} ({u.kadarKetidakselarasan}%)
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-[#002B7F]">
                        ~{u.ramalanAsetBermasalah} aset
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-700">
                        {u.destinasiDominan}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Row 6: Collapsible Technical ML Evaluation & Per-Asset Predictions Panel */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowMlPanel((prev) => !prev)}
              className="w-full p-4 px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 hover:bg-blue-50/50 transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[#002B7F] text-amber-300 rounded-xl shrink-0">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Penilaian Model ML &amp; Ramalan Risiko Per Aset
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Perbandingan 3 model (5-Fold Stratified CV), kepentingan 6 ciri (Feature Importance), serta skor risiko &amp; Top-3 lokasi destinasi setiap aset.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-full bg-blue-100 text-[#002B7F] text-[10px] font-bold">
                  CV Accuracy: {result.evaluasiModel.perbandinganModel[0]?.accuracy ?? 0}%
                </span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  Top-3 Lokasi: {result.evaluasiModel.top3DestinasiAccuracy}%
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700">
                  <span>{showMlPanel ? 'Tutup' : 'Buka Panel ML'}</span>
                  {showMlPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </span>
              </div>
            </button>

            {showMlPanel && (
              <div className="p-5 border-t border-slate-200 space-y-6">
                {/* 1. Model Comparison & Feature Importance */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Model Comparison Table */}
                  <div className="lg:col-span-7 border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Perbandingan Model ({result.evaluasiModel.bilanganFold}-Fold Stratified CV &bull; {result.evaluasiModel.jumlahSampelLatihan} Sampel)
                      </h4>
                      <span className="text-[10px] font-semibold text-slate-500">
                        Top-1 Destinasi: <strong>{result.evaluasiModel.top1DestinasiAccuracy}%</strong> &bull; Top-3: <strong>{result.evaluasiModel.top3DestinasiAccuracy}%</strong>
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-white border-b border-slate-200 text-[10px] uppercase text-slate-500 font-bold">
                          <tr>
                            <th className="py-2.5 px-3">Algoritma Model</th>
                            <th className="py-2.5 px-2 text-center">Accuracy</th>
                            <th className="py-2.5 px-2 text-center">Precision</th>
                            <th className="py-2.5 px-2 text-center">Recall</th>
                            <th className="py-2.5 px-2 text-center">Macro-F1</th>
                            <th className="py-2.5 px-3 text-right">Latensi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {result.evaluasiModel.perbandinganModel.map((m) => (
                            <tr key={m.namaModel} className={m.utama ? 'bg-blue-50/60 font-semibold' : ''}>
                              <td className="py-2.5 px-3 text-slate-900">
                                <span>{m.namaModel}</span>
                                {m.utama && (
                                  <span className="ml-2 inline-block px-1.5 py-0.5 rounded bg-[#002B7F] text-white text-[9px] font-bold uppercase">
                                    Utama
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-2 text-center font-bold text-[#002B7F]">{m.accuracy}%</td>
                              <td className="py-2.5 px-2 text-center text-slate-700">{m.precision}%</td>
                              <td className="py-2.5 px-2 text-center text-slate-700">{m.recall}%</td>
                              <td className="py-2.5 px-2 text-center font-bold text-emerald-700">{m.macroF1}%</td>
                              <td className="py-2.5 px-3 text-right font-mono text-[11px] text-slate-500">
                                {m.purataLatensiMs} ms
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Feature Importance */}
                  <div className="lg:col-span-5 border border-slate-200 rounded-xl p-4 space-y-3">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Kepentingan Ciri (Feature Importance)
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Sumbangan setiap ciri terhadap keputusan pembahagian Gini Random Forest.
                      </p>
                    </div>
                    <div className="space-y-2.5">
                      {result.evaluasiModel.featureImportance.map((fi) => (
                        <div key={fi.feature} className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="font-semibold text-slate-700">{fi.label}</span>
                            <span className="font-bold text-[#002B7F]">{fi.peratusKepentingan}%</span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#002B7F] rounded-full"
                              style={{ width: `${Math.min(100, Math.max(4, fi.peratusKepentingan))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 2. Per-Asset Risk Score & Top-3 Destination Predictions */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="p-3.5 px-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Ramalan Risiko &amp; Top-3 Destinasi Per Aset ({filteredPredictions.length} / {result.predictions.length})
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Skor kebarangkalian Random Forest berserta 3 lokasi destinasi paling berkemungkinan (Empirical Bayes).
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={predSearch}
                          onChange={(e) => setPredSearch(e.target.value)}
                          placeholder="Cari aset / kod..."
                          className="pl-7 pr-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden w-44"
                        />
                      </div>
                      <select
                        value={predRiskFilter}
                        onChange={(e) =>
                          setPredRiskFilter(
                            e.target.value as 'Semua' | 'Kritikal' | 'Tinggi' | 'Sederhana' | 'Rendah'
                          )
                        }
                        className="py-1.5 px-2.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-700 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                      >
                        <option value="Semua">Semua Risiko</option>
                        <option value="Kritikal">Kritikal</option>
                        <option value="Tinggi">Tinggi</option>
                        <option value="Sederhana">Sederhana</option>
                        <option value="Rendah">Rendah</option>
                      </select>
                    </div>
                  </div>

                  <div className="overflow-x-auto max-h-96 overflow-y-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-white border-b border-slate-200 text-[10px] uppercase text-slate-500 font-bold sticky top-0 z-10">
                        <tr>
                          <th className="py-2.5 px-3">Aset &amp; Kod SUKJ</th>
                          <th className="py-2.5 px-3">Unit Asal &rarr; Lokasi Sebenar</th>
                          <th className="py-2.5 px-2 text-center">Skor ML</th>
                          <th className="py-2.5 px-3">Top-3 Ramalan Lokasi (Naive Bayes)</th>
                          <th className="py-2.5 px-3">Faktor Risiko (Explainable AI)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredPredictions.slice(0, 60).map((p) => (
                          <tr key={`${p.rowIndex}-${p.kodKewpa}`} className="hover:bg-slate-50/70 align-top">
                            <td className="py-2.5 px-3">
                              <div className="font-mono text-[11px] font-bold text-[#002B7F]">{p.kodKewpa}</div>
                              <div className="font-semibold text-slate-900">{p.namaAset}</div>
                              <div className="text-[10px] text-slate-400">{p.kelasBarang}</div>
                            </td>
                            <td className="py-2.5 px-3 text-[11px]">
                              <span className="font-mono font-bold text-slate-700">{p.unitRekodKod}</span>
                              <span className="mx-1 text-slate-400">&rarr;</span>
                              <span className="font-semibold text-slate-900">{p.lokasiSebenarBersih}</span>
                              <div className="mt-0.5">
                                <span
                                  className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                    p.statusLokasi === 'Selari'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : p.statusLokasi === 'Berisiko Hilang'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {p.statusLokasi}
                                </span>
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-center whitespace-nowrap">
                              <div className="text-sm font-black text-slate-900">{p.skorRisiko}%</div>
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  p.tahapRisiko === 'Kritikal'
                                    ? 'bg-rose-100 text-rose-800'
                                    : p.tahapRisiko === 'Tinggi'
                                    ? 'bg-amber-100 text-amber-800'
                                    : p.tahapRisiko === 'Sederhana'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {p.tahapRisiko}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              {p.destinasiRamalan.length === 0 ? (
                                <span className="text-[11px] text-slate-400">-</span>
                              ) : (
                                <div className="space-y-1">
                                  {p.destinasiRamalan.slice(0, 3).map((d, i) => (
                                    <div key={i} className="flex items-center gap-1.5 text-[11px]">
                                      <MapPin className="w-3 h-3 text-[#002B7F] shrink-0" />
                                      <span className="font-medium text-slate-800">{d.lokasi}</span>
                                      <span className="text-[10px] font-bold text-blue-700">({d.kebarangkalian}%)</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-[11px] text-slate-600 max-w-xs">
                              <ul className="list-disc pl-3.5 space-y-0.5">
                                {p.faktorRisiko.slice(0, 2).map((f, i) => (
                                  <li key={i}>{f}</li>
                                ))}
                              </ul>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {filteredPredictions.length > 60 && (
                    <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 text-center">
                      Memaparkan 60 aset berisiko tertinggi daripada {filteredPredictions.length} rekod sepadan. Gunakan kotak carian untuk tapis aset tertentu.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MULTI-REPORT HISTORY & REPEAT RELOCATION FREQUENCY (FROM MYSQL)     */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Saved Audit Report Batches */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 px-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#002B7F]" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Sejarah Laporan Pemeriksaan Disimpan (Multi-Laporan)
              </h3>
            </div>
            <span className="text-[10px] font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full">
              {initialBatches.length} Laporan
            </span>
          </div>

          <div className="overflow-x-auto">
            {initialBatches.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                Belum ada laporan pemeriksaan disimpan. Muat naik fail Excel/CSV dan klik{' '}
                <strong>Simpan Laporan ke Pangkalan Data</strong> untuk mula menjejak sejarah kekerapan.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="border-b border-slate-200 text-[10px] uppercase text-slate-500 font-bold bg-white">
                  <tr>
                    <th className="py-2.5 px-4">Fail Laporan</th>
                    <th className="py-2.5 px-2 text-center">Tahun</th>
                    <th className="py-2.5 px-2 text-center">Rekod</th>
                    <th className="py-2.5 px-2 text-center">Berubah Lokasi</th>
                    <th className="py-2.5 px-3 text-center">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {initialBatches.map((b) => (
                    <tr key={b.laporan_id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-slate-800 max-w-[240px] truncate" title={b.nama_fail}>
                          {b.nama_fail}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Oleh {b.uploaded_by_nama || 'Admin'}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-700">
                        {b.tahun_pemeriksaan}
                      </td>
                      <td className="py-2.5 px-2 text-center text-slate-700">{b.jumlah_rekod}</td>
                      <td className="py-2.5 px-2 text-center font-bold text-amber-700">
                        {b.jumlah_tidak_selari + b.jumlah_berisiko_hilang} ({b.kadar_ketidakselarasan}%)
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleDeleteBatch(b.laporan_id)}
                          disabled={deletingId === b.laporan_id}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Padam laporan sejarah"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Repeat Relocated Assets Across Reports */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 px-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <div className="flex items-center gap-2">
              <Repeat className="w-4 h-4 text-[#002B7F]" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Aset Berulang Kali Berubah Lokasi
              </h3>
            </div>
            <span className="text-[10px] font-bold bg-blue-100 text-[#002B7F] px-2 py-0.5 rounded-full">
              Top {initialRepeatOffenders.length}
            </span>
          </div>
          <div className="p-4 divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {initialRepeatOffenders.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-400">
                Simpan laporan pemeriksaan untuk mula menjejak kekerapan aset yang sama berubah lokasi.
              </div>
            ) : (
              initialRepeatOffenders.map((item) => (
                <div key={item.aset_kod_kewpa} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-bold text-[#002B7F]">
                      {item.aset_kod_kewpa}
                    </div>
                    <div className="text-xs font-semibold text-slate-800 truncate">{item.aset_nama}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {item.unit_rekod_kod} &rarr; <strong>{item.lokasi_terkini}</strong>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                      {item.kekerapan_tidak_selari}/{item.jumlah_laporan}x berubah
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
