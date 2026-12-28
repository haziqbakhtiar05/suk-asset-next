'use client';

import React, { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { AssetRecord, UnitRecord } from '@/lib/db';
import { BASELINE_SUK_2025 } from '@/lib/ml/baseline-suk-2025';
import { submitOnlineInspectionAction } from '@/app/actions/import-ai';
import {
  ClipboardCheck,
  Download,
  Printer,
  RotateCcw,
  Search,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Check,
  FileEdit,
  ArrowRight,
  Loader2,
} from 'lucide-react';

interface KewpaInspectionEditorProps {
  allAssets: AssetRecord[];
  units: UnitRecord[];
  currentUserNama: string;
  latestInspectionTahun: number | null;
  latestInspectionMap: Record<string, string>;
}

interface InspectionRowState {
  id: string;
  kodKewpa: string;
  namaAset: string;
  kategori: 'Harta Modal' | 'Aset Bernilai Rendah';
  harga: number;
  tarikhBeli: string | null;
  unitKod: string;
  lokasiRekod: string;
  lokasiSebenar: string;
}

type InspectionStatus = 'Selari' | 'Berubah Lokasi' | 'Tidak Ditemui';

function normalizeLoc(text: string): string {
  return text
    .toLowerCase()
    .replace(/pej\.?\s*suk\s*bkp/g, '')
    .replace(/unir/g, 'unit')
    .replace(/[^a-z0-9]/g, '');
}

function detectRowStatus(rekod: string, sebenar: string): InspectionStatus {
  const s = sebenar.trim();
  if (!s || /^(tiada|hilang|tidak\s*ditemui|tidak\s*dijumpai|-)$/i.test(s)) {
    return 'Tidak Ditemui';
  }
  const nR = normalizeLoc(rekod);
  const nS = normalizeLoc(s);
  if (nR && nS && (nR === nS || nR.includes(nS) || nS.includes(nR))) {
    return 'Selari';
  }
  return 'Berubah Lokasi';
}

function extractTrailingNumber(kod: string): number {
  const match = kod.match(/(\d+)\s*$/);
  return match ? Number(match[1]) : 999999;
}

function buildInitialRows(
  allAssets: AssetRecord[],
  latestInspectionMap: Record<string, string>,
  useLatestSaved: boolean
): InspectionRowState[] {
  const baselineByKod = new Map<string, { rekod: string; sebenar: string; nama: string }>();
  for (const b of BASELINE_SUK_2025) {
    baselineByKod.set(b.kod.trim().toUpperCase(), {
      rekod: b.rekod,
      sebenar: b.sebenar,
      nama: b.nama,
    });
  }

  const rows: InspectionRowState[] = allAssets.map((asset) => {
    const key = asset.aset_kod_kewpa.trim().toUpperCase();
    const base = baselineByKod.get(key);
    const savedLoc = useLatestSaved ? latestInspectionMap[key] : undefined;
    const lokasiRekod = base?.rekod || asset.unit_nama || 'Pejabat Setiausaha Kerajaan Johor';
    const lokasiSebenar =
      savedLoc !== undefined && savedLoc !== ''
        ? savedLoc
        : base?.sebenar || asset.unit_nama || 'Pejabat Setiausaha Kerajaan Johor';

    return {
      id: `${asset.aset_id}-${asset.aset_kod_kewpa}`,
      kodKewpa: asset.aset_kod_kewpa,
      namaAset: asset.aset_nama,
      kategori: asset.aset_kategori,
      harga: Number(asset.aset_harga || 0),
      tarikhBeli: asset.aset_tarikh_beli || null,
      unitKod: asset.unit_kod || '-',
      lokasiRekod,
      lokasiSebenar,
    };
  });

  rows.sort((a, b) => {
    if (a.kategori !== b.kategori) {
      return a.kategori === 'Harta Modal' ? -1 : 1;
    }
    const numA = extractTrailingNumber(a.kodKewpa);
    const numB = extractTrailingNumber(b.kodKewpa);
    if (numA !== numB) return numA - numB;
    return a.kodKewpa.localeCompare(b.kodKewpa);
  });

  return rows;
}

function csvEscape(val: string | number): string {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function KewpaInspectionEditor({
  allAssets,
  units,
  currentUserNama,
  latestInspectionTahun,
  latestInspectionMap,
}: KewpaInspectionEditorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const hasSavedInspection = Object.keys(latestInspectionMap).length > 0;

  const [rows, setRows] = useState<InspectionRowState[]>(() =>
    buildInitialRows(allAssets, latestInspectionMap, hasSavedInspection)
  );

  // Editable Header & Signatory Metadata
  const [tahunPemeriksaan, setTahunPemeriksaan] = useState<number>(
    latestInspectionTahun || new Date().getFullYear()
  );
  const [kementerian, setKementerian] = useState('PEJABAT SETIAUSAHA KERAJAAN NEGERI JOHOR');
  const [bahagian, setBahagian] = useState('BAHAGIAN KHIDMAT PENGURUSAN (BKP)');
  const [pegawai1Nama, setPegawai1Nama] = useState(currentUserNama || 'Pegawai Pemeriksa 1');
  const [pegawai1Jawatan, setPegawai1Jawatan] = useState('Pegawai Pemeriksa Aset (BKP)');
  const [pegawai1Tarikh, setPegawai1Tarikh] = useState(() => new Date().toLocaleDateString('ms-MY'));
  const [pegawai2Nama, setPegawai2Nama] = useState('');
  const [pegawai2Jawatan, setPegawai2Jawatan] = useState('Pegawai Pemeriksa Aset 2');
  const [pegawai2Tarikh, setPegawai2Tarikh] = useState('');

  // Filters
  const [kategoriFilter, setKategoriFilter] = useState<'Semua' | 'Harta Modal' | 'Aset Bernilai Rendah'>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | InspectionStatus>('Semua');
  const [unitFilter, setUnitFilter] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [syncToInventory, setSyncToInventory] = useState(false);

  const [feedback, setFeedback] = useState<{
    success?: boolean;
    message?: string;
    error?: string;
    summary?: {
      jumlahRekod: number;
      selari: number;
      berubahLokasi: number;
      berisikoHilang: number;
      kadarKetidakselarasan: number;
      purataRisikoML: number;
      ramalanJumlahBermasalah: number;
      ketepatanModelCv: number;
    };
  } | null>(null);

  const stats = useMemo(() => {
    let selari = 0;
    let berubah = 0;
    let hilang = 0;
    let hm = 0;
    let abr = 0;
    for (const r of rows) {
      if (r.kategori === 'Harta Modal') hm++;
      else abr++;
      const st = detectRowStatus(r.lokasiRekod, r.lokasiSebenar);
      if (st === 'Selari') selari++;
      else if (st === 'Tidak Ditemui') hilang++;
      else berubah++;
    }
    const total = rows.length || 1;
    const kadar = Number((((berubah + hilang) / total) * 100).toFixed(1));
    return { total: rows.length, selari, berubah, hilang, hm, abr, kadar };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      if (kategoriFilter !== 'Semua' && r.kategori !== kategoriFilter) return false;
      if (unitFilter !== 'Semua' && r.unitKod !== unitFilter) return false;
      if (statusFilter !== 'Semua' && detectRowStatus(r.lokasiRekod, r.lokasiSebenar) !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.kodKewpa.toLowerCase().includes(q) ||
        r.namaAset.toLowerCase().includes(q) ||
        r.lokasiRekod.toLowerCase().includes(q) ||
        r.lokasiSebenar.toLowerCase().includes(q) ||
        r.unitKod.toLowerCase().includes(q)
      );
    });
  }, [rows, kategoriFilter, unitFilter, statusFilter, searchQuery]);

  const hartaModalRows = useMemo(
    () => filteredRows.filter((r) => r.kategori === 'Harta Modal'),
    [filteredRows]
  );
  const nilaiRendahRows = useMemo(
    () => filteredRows.filter((r) => r.kategori === 'Aset Bernilai Rendah'),
    [filteredRows]
  );

  const handleUpdateLokasi = (id: string, value: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, lokasiSebenar: value } : r)));
  };

  const handleResetBaseline = () => {
    setRows(buildInitialRows(allAssets, {}, false));
    setFeedback({
      success: true,
      message: 'Jadual pemeriksaan telah ditetapkan semula kepada data asal SUK Johor 2025.',
    });
  };

  const handleExportCsv = () => {
    const hmAll = rows.filter((r) => r.kategori === 'Harta Modal');
    const abrAll = rows.filter((r) => r.kategori === 'Aset Bernilai Rendah');

    const lines: string[] = [];
    lines.push([`LAPORAN PEMERIKSAAN HARTA MODAL ${tahunPemeriksaan}\n(Diisi oleh Pegawai Pemeriksa)`, '', '', '', ''].map(csvEscape).join(','));
    lines.push([`Kementerian/Jabatan  :  ${kementerian}`, '', '', '', ''].map(csvEscape).join(','));
    lines.push([`Bahagian/Unit        :  ${bahagian}`, '', '', '', ''].map(csvEscape).join(','));
    lines.push(',,,,');
    lines.push('Bil,No Siri Pendaftaran,Jenis Aset Alih,Lokasi,');
    lines.push(',,,Mengikut Rekod,Sebenar');
    lines.push(',,,,');
    hmAll.forEach((r, idx) => {
      lines.push(
        [idx + 1, r.kodKewpa, r.namaAset, r.lokasiRekod, r.lokasiSebenar].map(csvEscape).join(',')
      );
    });

    lines.push(',,,,');
    lines.push([`SENARAI ASET NILAI RENDAH TAHUN ${tahunPemeriksaan}`, '', '', '', ''].map(csvEscape).join(','));
    lines.push([`Kementerian/Jabatan  :  ${kementerian}`, '', '', '', ''].map(csvEscape).join(','));
    lines.push(',,,,');
    lines.push('Bil,No Siri Pendaftaran,Jenis Aset Alih,Lokasi,');
    lines.push(',,,Mengikut Rekod,Sebenar');
    lines.push(',,,,');
    abrAll.forEach((r, idx) => {
      lines.push(
        [idx + 1, r.kodKewpa, r.namaAset, r.lokasiRekod, r.lokasiSebenar].map(csvEscape).join(',')
      );
    });

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Pemeriksaan_Aset_SUK_Johor_${tahunPemeriksaan}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveAndRunMl = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await submitOnlineInspectionAction({
        tahunPemeriksaan,
        namaLaporan: `Laporan Pemeriksaan Aset SUK Johor ${tahunPemeriksaan} (KEW.PA-11)`,
        syncToInventory,
        rows: rows.map((r) => ({
          kodKewpa: r.kodKewpa,
          namaAset: r.namaAset,
          kategoriKewpa: r.kategori,
          hargaAnggaran: r.harga,
          tarikhBeli: r.tarikhBeli,
          lokasiRekod: r.lokasiRekod,
          lokasiSebenar: r.lokasiSebenar,
        })),
      });

      if (!res.success) {
        setFeedback({ error: res.error || 'Gagal menyimpan laporan pemeriksaan.' });
      } else {
        setFeedback({
          success: true,
          message: res.message,
          summary: res.summary,
        });
        router.refresh();
      }
    });
  };

  const renderInspectionTable = (
    sectionRows: InspectionRowState[],
    title: string,
    subtitle: string,
    pageBreakBefore = false
  ) => (
    <div className={pageBreakBefore ? 'kewpa-print-break pt-4 space-y-3' : 'space-y-3'}>
      <div className="text-center border-b border-slate-300 pb-2">
        <h4 className="text-sm sm:text-base font-black uppercase tracking-wider text-slate-900">
          {title}
        </h4>
        <p className="text-[11px] text-slate-600">{subtitle}</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-slate-900 text-xs">
          <thead>
            <tr className="bg-slate-100 text-slate-900 font-bold text-center">
              <th rowSpan={2} className="border border-slate-900 py-2 px-2 w-10">
                Bil
              </th>
              <th rowSpan={2} className="border border-slate-900 py-2 px-2.5 w-36">
                No. Siri Pendaftaran
              </th>
              <th rowSpan={2} className="border border-slate-900 py-2 px-2.5">
                Jenis Aset Alih
              </th>
              <th colSpan={2} className="border border-slate-900 py-1.5 px-2">
                Lokasi
              </th>
              <th rowSpan={2} className="border border-slate-900 py-2 px-2 w-28">
                Status Penemuan
              </th>
            </tr>
            <tr className="bg-slate-50 text-slate-800 font-bold text-center text-[11px]">
              <th className="border border-slate-900 py-1 px-2 w-56">Mengikut Rekod</th>
              <th className="border border-slate-900 py-1 px-2 w-64">Sebenar (Boleh Edit)</th>
            </tr>
          </thead>
          <tbody>
            {sectionRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="border border-slate-300 py-6 text-center text-slate-400 italic">
                  Tiada aset sepadan dengan tapisan semasa.
                </td>
              </tr>
            ) : (
              sectionRows.map((row, idx) => {
                const status = detectRowStatus(row.lokasiRekod, row.lokasiSebenar);
                return (
                  <tr
                    key={row.id}
                    className={
                      status === 'Tidak Ditemui'
                        ? 'bg-rose-50/60 print:bg-white'
                        : status === 'Berubah Lokasi'
                        ? 'bg-amber-50/40 print:bg-white'
                        : 'hover:bg-slate-50/70'
                    }
                  >
                    <td className="border border-slate-300 py-1.5 px-2 text-center font-medium text-slate-700">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-300 py-1.5 px-2.5 font-mono text-[11px] font-bold text-blue-900 whitespace-nowrap">
                      {row.kodKewpa}
                    </td>
                    <td className="border border-slate-300 py-1.5 px-2.5 font-semibold text-slate-900">
                      {row.namaAset}
                    </td>
                    <td className="border border-slate-300 py-1.5 px-2 text-[11px] text-slate-700">
                      {row.lokasiRekod}
                    </td>
                    <td className="border border-slate-300 py-1 px-1.5">
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={row.lokasiSebenar}
                          onChange={(e) => handleUpdateLokasi(row.id, e.target.value)}
                          placeholder="Taip lokasi sebenar / 'Tiada' jika hilang..."
                          className="w-full bg-white/80 hover:bg-blue-50/70 focus:bg-blue-50 border border-slate-200 focus:border-blue-400 rounded px-2 py-1 text-[11px] text-slate-900 focus:outline-hidden"
                        />
                        {status !== 'Selari' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateLokasi(row.id, row.lokasiRekod)}
                            className="no-print shrink-0 p-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200"
                            title="Sahkan sama seperti lokasi rekod (Selari)"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="border border-slate-300 py-1.5 px-2 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          status === 'Selari'
                            ? 'bg-emerald-100 text-emerald-800'
                            : status === 'Tidak Ditemui'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {status}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Control Bar (No Print) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 text-[#002B7F] rounded-xl">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Borang Pemeriksaan Fizikal Aset Penuh (KEW.PA-11)
              </h3>
              <p className="text-[11px] text-slate-500">
                Semak &amp; kemaskini Lokasi Sebenar bagi semua {stats.total} aset SUK Johor, eksport CSV/PDF, dan terus jalankan analisis AI.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveAndRunMl}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white rounded-xl text-xs font-bold shadow-sm transition-all whitespace-nowrap cursor-pointer"
            >
              {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{isPending ? 'Menyimpan & Menganalisis...' : 'Simpan & Analisis AI'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-sm transition-all whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Muat Turun CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold shadow-sm transition-all whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak PDF</span>
            </button>
            <button
              type="button"
              onClick={handleResetBaseline}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer"
              title="Tetap semula kepada data asal 2025"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset 2025</span>
            </button>
          </div>
        </div>

        {/* Live Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-slate-500">Jumlah Diperiksa</div>
            <div className="text-base font-black text-slate-900">
              {stats.total} <span className="text-[11px] font-medium text-slate-500">({stats.hm} HM / {stats.abr} ABR)</span>
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-emerald-700">Selari</div>
            <div className="text-base font-black text-emerald-800">{stats.selari} aset</div>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-amber-700">Berubah Lokasi</div>
            <div className="text-base font-black text-amber-800">{stats.berubah} aset</div>
          </div>
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-rose-700">Tidak Ditemui</div>
            <div className="text-base font-black text-rose-800">{stats.hilang} aset</div>
          </div>
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-2">
            <div className="text-[10px] font-bold uppercase text-blue-700">Kadar Ketidakselarasan</div>
            <div className="text-base font-black text-[#002B7F]">{stats.kadar}%</div>
          </div>
        </div>

        {/* Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Carian Aset / Lokasi
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kod SUKJ, nama aset, lokasi..."
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Kategori Aset
            </label>
            <select
              value={kategoriFilter}
              onChange={(e) => setKategoriFilter(e.target.value as 'Semua' | 'Harta Modal' | 'Aset Bernilai Rendah')}
              className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            >
              <option value="Semua">Semua Kategori ({stats.total})</option>
              <option value="Harta Modal">Harta Modal ({stats.hm})</option>
              <option value="Aset Bernilai Rendah">Aset Bernilai Rendah ({stats.abr})</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Unit Penempatan
            </label>
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            >
              <option value="Semua">-- Semua 13 Unit --</option>
              {units.map((u) => (
                <option key={u.unit_id} value={u.unit_kod}>
                  {u.unit_kod} - {u.unit_nama}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Status Penemuan
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Semua' | InspectionStatus)}
              className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            >
              <option value="Semua">Semua Status</option>
              <option value="Selari">Selari</option>
              <option value="Berubah Lokasi">Berubah Lokasi</option>
              <option value="Tidak Ditemui">Tidak Ditemui</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-600 bg-amber-50/70 border border-amber-200/80 rounded-xl px-3.5 py-2">
          <div className="flex items-center gap-2">
            <FileEdit className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Edit terus ruangan <strong>Lokasi Sebenar</strong> pada mana-mana baris di bawah (atau tekan ikon <Check className="w-3 h-3 inline text-emerald-700" /> untuk sahkan selari). Tekan <strong>Simpan &amp; Analisis AI</strong> untuk kemaskini enjin ML Random Forest &amp; Dashboard Admin.
            </span>
          </div>
          <label className="inline-flex items-center gap-1.5 shrink-0 font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={syncToInventory}
              onChange={(e) => setSyncToInventory(e.target.checked)}
              className="rounded border-slate-300 text-[#002B7F]"
            />
            <span>Selaraskan nota ke inventori utama</span>
          </label>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl text-xs space-y-2 border ${
              feedback.error
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-emerald-50 text-emerald-900 border-emerald-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {feedback.error ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <span className="font-semibold">{feedback.error || feedback.message}</span>
            </div>
            {feedback.summary && (
              <div className="flex flex-wrap items-center justify-between gap-2 pl-6 pt-1 border-t border-emerald-200/70">
                <div className="flex flex-wrap gap-3 text-[11px]">
                  <span>Selari: <strong>{feedback.summary.selari}</strong></span>
                  <span>Berubah Lokasi: <strong>{feedback.summary.berubahLokasi}</strong></span>
                  <span>Ramalan Audit Seterusnya: <strong>~{feedback.summary.ramalanJumlahBermasalah} aset</strong></span>
                  <span>Ketepatan Random Forest (5-Fold CV): <strong>{feedback.summary.ketepatanModelCv}%</strong></span>
                </div>
                <Link
                  href="/admin/import-ai"
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#002B7F] text-white rounded-lg text-[11px] font-bold hover:bg-blue-900"
                >
                  <span>Buka Analitik &amp; Ramalan</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* OFFICIAL PRINTABLE & EDITABLE KEW.PA-11 SHEET                       */}
      {/* =================================================================== */}
      <div className="kewpa-sheet bg-white rounded-2xl border border-slate-300 shadow-md p-6 sm:p-8 text-slate-900 space-y-6">
        {/* Letterhead with SUK Johor Logo Top-Left */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b-2 border-slate-900 pb-4">
          <div className="flex items-center gap-3">
            <img
              src="/logosuk.jpg"
              alt="Logo Rasmi SUK Johor"
              className="w-16 h-16 object-contain shrink-0"
            />
            <div className="leading-snug">
              <div className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
                KERAJAAN NEGERI JOHOR
              </div>
              <div className="text-xs font-semibold text-slate-700">
                Pejabat Setiausaha Kerajaan Negeri Johor
              </div>
              <div className="text-[11px] text-slate-500">
                Pekeliling Perbendaharaan AM 2.3 &bull; Pemeriksaan Aset Alih Kerajaan
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="inline-block border-2 border-slate-900 px-3 py-1 bg-slate-50 text-xs font-black uppercase tracking-wider">
              KEW.PA-11
            </div>
            <div className="mt-1.5 flex items-center justify-end gap-1.5 text-xs">
              <span className="font-semibold text-slate-600">Tahun Pemeriksaan:</span>
              <input
                type="number"
                value={tahunPemeriksaan}
                onChange={(e) => setTahunPemeriksaan(Number(e.target.value) || new Date().getFullYear())}
                className="w-20 border-b border-slate-400 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 text-center font-bold text-slate-900 focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        {/* Ministry & Division Editable Block */}
        <div className="grid grid-cols-1 gap-1.5 text-xs max-w-3xl">
          <div className="flex items-center gap-2">
            <span className="w-44 font-bold text-slate-800 shrink-0">Kementerian / Jabatan :</span>
            <input
              type="text"
              value={kementerian}
              onChange={(e) => setKementerian(e.target.value)}
              className="flex-1 border-b border-dotted border-slate-400 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 font-semibold text-slate-900 focus:outline-hidden"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="w-44 font-bold text-slate-800 shrink-0">Bahagian / Unit :</span>
            <input
              type="text"
              value={bahagian}
              onChange={(e) => setBahagian(e.target.value)}
              className="flex-1 border-b border-dotted border-slate-400 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 font-semibold text-slate-900 focus:outline-hidden"
            />
          </div>
        </div>

        {/* Section 1: Harta Modal */}
        {(kategoriFilter === 'Semua' || kategoriFilter === 'Harta Modal') &&
          renderInspectionTable(
            hartaModalRows,
            `LAPORAN PEMERIKSAAN HARTA MODAL ${tahunPemeriksaan}`,
            `(Diisi oleh Pegawai Pemeriksa • ${hartaModalRows.length} Rekod Dipaparkan)`,
            false
          )}

        {/* Section 2: Aset Nilai Rendah */}
        {(kategoriFilter === 'Semua' || kategoriFilter === 'Aset Bernilai Rendah') &&
          renderInspectionTable(
            nilaiRendahRows,
            `SENARAI ASET NILAI RENDAH TAHUN ${tahunPemeriksaan}`,
            `(Diisi oleh Pegawai Pemeriksa • ${nilaiRendahRows.length} Rekod Dipaparkan)`,
            kategoriFilter === 'Semua' && hartaModalRows.length > 0
          )}

        {/* Official Inspector Signatory Block (Inline Editable) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-8 mt-6 border-t-2 border-slate-900 text-xs">
          <div className="space-y-1.5">
            <p className="font-bold text-slate-800">Pegawai Pemeriksa 1:</p>
            <div className="pt-8 border-b border-dotted border-slate-900 w-4/5" />
            <div className="flex items-center gap-2 pt-1">
              <span className="w-16 text-slate-600 shrink-0">Nama :</span>
              <input
                type="text"
                value={pegawai1Nama}
                onChange={(e) => setPegawai1Nama(e.target.value)}
                className="flex-1 font-bold uppercase bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 rounded focus:outline-hidden"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="w-16 text-slate-600 shrink-0">Jawatan :</span>
              <input
                type="text"
                value={pegawai1Jawatan}
                onChange={(e) => setPegawai1Jawatan(e.target.value)}
                className="flex-1 text-slate-700 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 rounded focus:outline-hidden"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="w-16 text-slate-600 shrink-0">Tarikh :</span>
              <input
                type="text"
                value={pegawai1Tarikh}
                onChange={(e) => setPegawai1Tarikh(e.target.value)}
                className="flex-1 text-slate-700 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 rounded focus:outline-hidden"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="font-bold text-slate-800">Pegawai Pemeriksa 2:</p>
            <div className="pt-8 border-b border-dotted border-slate-900 w-4/5" />
            <div className="flex items-center gap-2 pt-1">
              <span className="w-16 text-slate-600 shrink-0">Nama :</span>
              <input
                type="text"
                value={pegawai2Nama}
                onChange={(e) => setPegawai2Nama(e.target.value)}
                placeholder="Nama Pegawai Pemeriksa 2..."
                className="flex-1 font-bold uppercase bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 rounded focus:outline-hidden"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="w-16 text-slate-600 shrink-0">Jawatan :</span>
              <input
                type="text"
                value={pegawai2Jawatan}
                onChange={(e) => setPegawai2Jawatan(e.target.value)}
                className="flex-1 text-slate-700 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 rounded focus:outline-hidden"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="w-16 text-slate-600 shrink-0">Tarikh :</span>
              <input
                type="text"
                value={pegawai2Tarikh}
                onChange={(e) => setPegawai2Tarikh(e.target.value)}
                placeholder="............................."
                className="flex-1 text-slate-700 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 rounded focus:outline-hidden"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
