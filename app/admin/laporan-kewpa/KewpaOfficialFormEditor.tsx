'use client';

import React, { useEffect, useRef, useState, useTransition } from 'react';
import type { AssetRecord } from '@/lib/db';
import {
  buildDefaultKewpaForm,
  createEmptyBahagianBRow,
  createEmptyPelupusanRow,
  type KewpaOfficialFormData,
  type KewpaOfficialJenis,
} from '@/lib/kewpa-form';
import {
  getSavedKewpaFormAction,
  saveKewpaOfficialFormAction,
  saveKewpaReportAction,
} from '@/app/actions/reports';
import {
  Save,
  Printer,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Search,
  FileEdit,
  Sparkles,
  Loader2,
} from 'lucide-react';

interface KewpaOfficialFormEditorProps {
  allAssets: AssetRecord[];
  initialAssetId?: number;
  currentUserNama: string;
  onArchived?: () => void;
}

export default function KewpaOfficialFormEditor({
  allAssets,
  initialAssetId,
  currentUserNama,
  onArchived,
}: KewpaOfficialFormEditorProps) {
  const [filterJenis, setFilterJenis] = useState<KewpaOfficialJenis>(() => {
    if (initialAssetId) {
      const found = allAssets.find((a) => a.aset_id === initialAssetId);
      if (found) {
        return found.aset_kategori === 'Aset Bernilai Rendah' ? 'KEW.PA-3' : 'KEW.PA-2';
      }
    }
    return 'KEW.PA-2';
  });

  const [assetSearch, setAssetSearch] = useState('');

  const matchingAssets = allAssets.filter((a) => {
    const matchesCategory =
      filterJenis === 'KEW.PA-2'
        ? a.aset_kategori === 'Harta Modal'
        : a.aset_kategori === 'Aset Bernilai Rendah';
    if (!matchesCategory) return false;
    const q = assetSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      a.aset_kod_kewpa.toLowerCase().includes(q) ||
      a.aset_nama.toLowerCase().includes(q) ||
      (a.unit_nama || '').toLowerCase().includes(q)
    );
  });

  const [selectedAssetId, setSelectedAssetId] = useState<number>(() => {
    if (initialAssetId && allAssets.some((a) => a.aset_id === initialAssetId)) {
      return initialAssetId;
    }
    const firstHartaModal = allAssets.find((a) => a.aset_kategori === 'Harta Modal');
    return firstHartaModal?.aset_id || allAssets[0]?.aset_id || 0;
  });

  const selectedAsset = allAssets.find((a) => a.aset_id === selectedAssetId) || null;

  const [form, setForm] = useState<KewpaOfficialFormData>(() =>
    buildDefaultKewpaForm(selectedAsset, filterJenis, currentUserNama)
  );
  const [isSavedRecord, setIsSavedRecord] = useState(false);
  const [loadedAssetId, setLoadedAssetId] = useState<number>(0);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const dirtyRef = useRef(false);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ success?: boolean; message?: string; error?: string } | null>(null);
  const loadingForm = Boolean(selectedAsset) && loadedAssetId !== selectedAssetId;

  // Load saved form from MySQL whenever selected asset changes
  useEffect(() => {
    let active = true;
    dirtyRef.current = false;
    const asset = allAssets.find((a) => a.aset_id === selectedAssetId) || null;
    if (!asset) return;

    const targetJenis: KewpaOfficialJenis =
      asset.aset_kategori === 'Aset Bernilai Rendah' ? 'KEW.PA-3' : 'KEW.PA-2';

    getSavedKewpaFormAction(asset.aset_id)
      .then((res) => {
        if (!active) return;
        dirtyRef.current = false;
        setAutoSaveStatus('idle');
        if (res.form) {
          setForm({ ...res.form, borangJenis: targetJenis });
          setIsSavedRecord(true);
        } else {
          setForm(buildDefaultKewpaForm(asset, targetJenis, currentUserNama));
          setIsSavedRecord(false);
        }
        setLoadedAssetId(asset.aset_id);
      })
      .catch(() => {
        if (!active) return;
        dirtyRef.current = false;
        setAutoSaveStatus('idle');
        setForm(buildDefaultKewpaForm(asset, targetJenis, currentUserNama));
        setIsSavedRecord(false);
        setLoadedAssetId(asset.aset_id);
      });

    return () => {
      active = false;
    };
  }, [selectedAssetId, allAssets, currentUserNama]);

  // Debounced auto-save whenever user edits any field on the form
  useEffect(() => {
    if (!dirtyRef.current || loadingForm || !selectedAssetId) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled || !dirtyRef.current) return;
      setAutoSaveStatus('saving');
      saveKewpaOfficialFormAction({
        asetId: selectedAssetId,
        borangJenis: form.borangJenis,
        formData: form,
      })
        .then((res) => {
          if (cancelled) return;
          if (res.error) {
            setAutoSaveStatus('error');
          } else {
            dirtyRef.current = false;
            setIsSavedRecord(true);
            setAutoSaveStatus('saved');
          }
        })
        .catch(() => {
          if (!cancelled) setAutoSaveStatus('error');
        });
    }, 1200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form, selectedAssetId, loadingForm]);

  const handleSwitchJenis = (nextJenis: KewpaOfficialJenis) => {
    dirtyRef.current = false;
    setFilterJenis(nextJenis);
    setAssetSearch('');
    setFeedback(null);
    const firstMatch = allAssets.find((a) =>
      nextJenis === 'KEW.PA-2'
        ? a.aset_kategori === 'Harta Modal'
        : a.aset_kategori === 'Aset Bernilai Rendah'
    );
    if (firstMatch) {
      setSelectedAssetId(firstMatch.aset_id);
    } else {
      setForm((prev) => ({ ...prev, borangJenis: nextJenis }));
    }
  };

  const updateField = <K extends keyof KewpaOfficialFormData>(
    key: K,
    value: KewpaOfficialFormData[K]
  ) => {
    dirtyRef.current = true;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveForm = () => {
    if (!selectedAssetId) {
      setFeedback({ error: 'Sila pilih aset terlebih dahulu.' });
      return;
    }
    setFeedback(null);
    startTransition(async () => {
      const res = await saveKewpaOfficialFormAction({
        asetId: selectedAssetId,
        borangJenis: form.borangJenis,
        formData: form,
      });
      if (res.error) {
        setFeedback({ error: res.error });
        return;
      }

      dirtyRef.current = false;
      setIsSavedRecord(true);
      setAutoSaveStatus('saved');

      const hargaNum = parseFloat(form.hargaPerolehanAsal.replace(/,/g, '')) || 0;
      await saveKewpaReportAction({
        tahun: new Date().getFullYear(),
        jenis: form.borangJenis,
        unit_id: selectedAsset?.unit_id_penempatan || 0,
        jumlah_aset: 1,
        jumlah_nilai: hargaNum,
        no_siri: form.noSiriPendaftaran,
      });
      onArchived?.();

      setFeedback({
        success: true,
        message: `Borang rasmi ${form.borangJenis} (${form.noSiriPendaftaran}) berjaya disimpan dan direkodkan dalam arkib!`,
      });
    });
  };

  const handleResetDefaults = () => {
    if (!selectedAsset) return;
    dirtyRef.current = false;
    setAutoSaveStatus('idle');
    const targetJenis: KewpaOfficialJenis =
      selectedAsset.aset_kategori === 'Aset Bernilai Rendah' ? 'KEW.PA-3' : 'KEW.PA-2';
    setForm(buildDefaultKewpaForm(selectedAsset, targetJenis, currentUserNama));
    setFeedback({
      success: true,
      message: 'Borang telah diisi semula dengan data asal inventori.',
    });
  };

  const isHartaModal = form.borangJenis === 'KEW.PA-2';
  const cellInputClass =
    'w-full bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1.5 py-0.5 text-[11px] text-slate-900 focus:outline-hidden rounded transition-colors';

  return (
    <div className="space-y-5">
      {/* Control Bar (No Print) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSwitchJenis('KEW.PA-2')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterJenis === 'KEW.PA-2'
                  ? 'bg-[#002B7F] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              KEW.PA-2 — Daftar Harta Modal ({allAssets.filter((a) => a.aset_kategori === 'Harta Modal').length})
            </button>
            <button
              type="button"
              onClick={() => handleSwitchJenis('KEW.PA-3')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterJenis === 'KEW.PA-3'
                  ? 'bg-[#002B7F] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              KEW.PA-3 — Daftar Aset Bernilai Rendah (
              {allAssets.filter((a) => a.aset_kategori === 'Aset Bernilai Rendah').length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveForm}
              disabled={isPending || loadingForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white rounded-xl text-xs font-bold shadow-sm transition-all whitespace-nowrap cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isPending ? 'Menyimpan...' : 'Simpan Borang'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold shadow-sm transition-all whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / PDF</span>
            </button>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer"
              title="Isi semula dari data inventori"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Asset Selector Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Tapis Aset ({filterJenis})
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={assetSearch}
                onChange={(e) => setAssetSearch(e.target.value)}
                placeholder="Cari kod SUKJ / nama aset / unit..."
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="md:col-span-6">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Pilih Rekod Aset SUK Johor ({matchingAssets.length} aset)
            </label>
            <select
              value={selectedAssetId}
              onChange={(e) => {
                setFeedback(null);
                setSelectedAssetId(Number(e.target.value));
              }}
              className="w-full py-2 px-3 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            >
              {matchingAssets.length === 0 ? (
                <option value={selectedAssetId}>Tiada aset sepadan dengan carian</option>
              ) : (
                <>
                  {selectedAsset && !matchingAssets.some((a) => a.aset_id === selectedAssetId) && (
                    <option value={selectedAsset.aset_id}>
                      [Semasa] {selectedAsset.aset_kod_kewpa} — {selectedAsset.aset_nama}
                    </option>
                  )}
                  {matchingAssets.map((a) => (
                    <option key={a.aset_id} value={a.aset_id}>
                      {a.aset_kod_kewpa} — {a.aset_nama} ({a.unit_kod || a.unit_nama || 'SUK'})
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>

          <div className="md:col-span-2 flex items-center justify-end">
            {autoSaveStatus === 'saving' ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold whitespace-nowrap">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Auto-Simpan...
              </span>
            ) : autoSaveStatus === 'saved' || isSavedRecord ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold whitespace-nowrap">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {autoSaveStatus === 'saved' ? 'Disimpan Automatik' : 'Suntingan Disimpan'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-bold whitespace-nowrap">
                <Sparkles className="w-3.5 h-3.5" />
                Auto-Simpan Aktif
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-600 bg-amber-50/70 border border-amber-200/80 rounded-xl px-3.5 py-2">
          <FileEdit className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>Mod Suntingan Langsung &amp; Auto-Simpan Aktif:</strong> Klik mana-mana petak pada borang di bawah untuk mengedit — perubahan disimpan secara automatik. Tekan <strong>Simpan Borang</strong> untuk rekodkan ke arkib, atau terus tekan <strong>Cetak / PDF</strong>.
          </span>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl text-xs flex items-start gap-2.5 border ${
              feedback.error
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            {feedback.error ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            )}
            <span className="font-medium">{feedback.error || feedback.message}</span>
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* OFFICIAL PRINTABLE & EDITABLE SHEET — BAHAGIAN A                    */}
      {/* =================================================================== */}
      <div className="kewpa-sheet bg-white rounded-2xl border border-slate-300 shadow-md p-6 sm:p-8 text-slate-900 space-y-4">
        {/* Top Code & Registration Serial */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b-2 border-slate-900 pb-3">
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
                Bahagian Khidmat Pengurusan (BKP)
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="text-sm font-black tracking-wider text-slate-900">
              {form.borangJenis}
            </div>
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-800 mt-0.5">
              <span>(No. Siri Pendaftaran:</span>
              <input
                type="text"
                value={form.noSiriPendaftaran}
                onChange={(e) => updateField('noSiriPendaftaran', e.target.value)}
                className="w-44 border-b border-slate-400 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 text-[11px] font-mono font-bold text-blue-900 focus:outline-hidden text-center"
              />
              <span>)</span>
            </div>
          </div>
        </div>

        {/* Centered Form Title */}
        <div className="text-center pt-1">
          <h3 className="text-base font-black uppercase tracking-wider text-slate-900">
            {isHartaModal ? 'DAFTAR HARTA MODAL' : 'DAFTAR ASET ALIH BERNILAI RENDAH'}
          </h3>
        </div>

        {/* Ministry & Division */}
        <div className="grid grid-cols-1 gap-1 text-xs max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="w-40 font-semibold text-slate-800 shrink-0">Kementerian / Jabatan :</span>
            <input
              type="text"
              value={form.kementerianJabatan}
              onChange={(e) => updateField('kementerianJabatan', e.target.value)}
              className="flex-1 border-b border-dotted border-slate-400 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 text-xs font-semibold text-slate-900 focus:outline-hidden"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="w-40 font-semibold text-slate-800 shrink-0">
              {isHartaModal ? 'Bahagian / Cawangan :' : 'Bahagian :'}
            </span>
            <input
              type="text"
              value={form.bahagianCawangan}
              onChange={(e) => updateField('bahagianCawangan', e.target.value)}
              className="flex-1 border-b border-dotted border-slate-400 bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 text-xs font-semibold text-slate-900 focus:outline-hidden"
            />
          </div>
        </div>

        <div className="text-center font-black text-xs uppercase tracking-widest pt-1">
          BAHAGIAN A
        </div>

        {/* BAHAGIAN A MAIN TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-slate-900 text-[11px]">
            <tbody>
              <tr>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70 w-[23%]">
                  Kod Nasional
                </td>
                <td colSpan={3} className="border border-slate-900 px-1.5 py-0.5">
                  <input
                    type="text"
                    value={form.kodNasional}
                    onChange={(e) => updateField('kodNasional', e.target.value)}
                    placeholder="Isi Kod Nasional (jika ada)"
                    className={cellInputClass}
                  />
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70">
                  Keterangan Aset
                </td>
                <td colSpan={3} className="border border-slate-900 px-1.5 py-0.5">
                  <input
                    type="text"
                    value={form.keteranganAset}
                    onChange={(e) => updateField('keteranganAset', e.target.value)}
                    className={`${cellInputClass} font-bold`}
                  />
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70">
                  Kategori
                </td>
                <td colSpan={3} className="border border-slate-900 px-1.5 py-0.5">
                  <input
                    type="text"
                    value={form.kategori}
                    onChange={(e) => updateField('kategori', e.target.value)}
                    className={cellInputClass}
                  />
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70">
                  Sub Kategori
                </td>
                <td colSpan={3} className="border border-slate-900 px-1.5 py-0.5">
                  <input
                    type="text"
                    value={form.subKategori}
                    onChange={(e) => updateField('subKategori', e.target.value)}
                    placeholder="Cth: Komputer / Perabot / Peralatan Pejabat"
                    className={cellInputClass}
                  />
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70">
                  Jenis / Jenama / Model
                </td>
                <td colSpan={3} className="border border-slate-900 px-1.5 py-0.5">
                  <input
                    type="text"
                    value={form.jenisJenamaModel}
                    onChange={(e) => updateField('jenisJenamaModel', e.target.value)}
                    className={cellInputClass}
                  />
                </td>
              </tr>

              {/* 4-column split rows */}
              <tr>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70 w-[23%]">
                  Buatan
                </td>
                <td className="border border-slate-900 px-1.5 py-0.5 w-[27%]">
                  <input
                    type="text"
                    value={form.buatan}
                    onChange={(e) => updateField('buatan', e.target.value)}
                    className={cellInputClass}
                  />
                </td>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70 w-[25%]">
                  Harga Perolehan Asal (RM)
                </td>
                <td className="border border-slate-900 px-1.5 py-0.5 w-[25%]">
                  <input
                    type="text"
                    value={form.hargaPerolehanAsal}
                    onChange={(e) => updateField('hargaPerolehanAsal', e.target.value)}
                    className={`${cellInputClass} font-bold`}
                  />
                </td>
              </tr>

              <tr>
                <td rowSpan={2} className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70 align-top">
                  Jenis Dan No. Enjin
                </td>
                <td rowSpan={2} className="border border-slate-900 px-1.5 py-0.5 align-top">
                  <input
                    type="text"
                    value={form.jenisNoEnjin}
                    onChange={(e) => updateField('jenisNoEnjin', e.target.value)}
                    className={cellInputClass}
                  />
                </td>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70">
                  Tarikh Perolehan
                </td>
                <td className="border border-slate-900 px-1.5 py-0.5">
                  <input
                    type="text"
                    value={form.tarikhPerolehan}
                    onChange={(e) => updateField('tarikhPerolehan', e.target.value)}
                    placeholder="DD/MM/YYYY"
                    className={cellInputClass}
                  />
                </td>
              </tr>

              <tr>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70">
                  Tarikh Diterima
                </td>
                <td className="border border-slate-900 px-1.5 py-0.5">
                  <input
                    type="text"
                    value={form.tarikhDiterima}
                    onChange={(e) => updateField('tarikhDiterima', e.target.value)}
                    placeholder="DD/MM/YYYY"
                    className={cellInputClass}
                  />
                </td>
              </tr>

              <tr>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70">
                  No. Casis / Siri Pembuat
                </td>
                <td className="border border-slate-900 px-1.5 py-0.5">
                  <input
                    type="text"
                    value={form.noCasisSiriPembuat}
                    onChange={(e) => updateField('noCasisSiriPembuat', e.target.value)}
                    className={`${cellInputClass} font-mono`}
                  />
                </td>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70">
                  No. Pesanan Rasmi Kerajaan / Kontrak
                </td>
                <td className="border border-slate-900 px-1.5 py-0.5">
                  <input
                    type="text"
                    value={form.noPesananKontrak}
                    onChange={(e) => updateField('noPesananKontrak', e.target.value)}
                    placeholder="No. LO / Kontrak"
                    className={cellInputClass}
                  />
                </td>
              </tr>

              <tr>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70">
                  No. Pendaftaran (Bagi Kenderaan)
                </td>
                <td className="border border-slate-900 px-1.5 py-0.5">
                  <input
                    type="text"
                    value={form.noPendaftaranKenderaan}
                    onChange={(e) => updateField('noPendaftaranKenderaan', e.target.value)}
                    className={cellInputClass}
                  />
                </td>
                <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70">
                  Tempoh Jaminan
                </td>
                <td className="border border-slate-900 px-1.5 py-0.5">
                  <input
                    type="text"
                    value={form.tempohJaminan}
                    onChange={(e) => updateField('tempohJaminan', e.target.value)}
                    className={cellInputClass}
                  />
                </td>
              </tr>

              {/* Specifications & Supplier */}
              <tr>
                <td colSpan={2} className="border border-slate-900 p-2 align-top">
                  <div className="font-semibold text-slate-800 mb-1">Spesifikasi / Catatan:</div>
                  <textarea
                    rows={3}
                    value={form.spesifikasiCatatan}
                    onChange={(e) => updateField('spesifikasiCatatan', e.target.value)}
                    placeholder="Spesifikasi teknikal atau catatan aset..."
                    className={`${cellInputClass} resize-y`}
                  />
                </td>
                <td colSpan={2} className="border border-slate-900 p-2 align-top">
                  <div className="font-semibold text-slate-800 mb-1">Nama Pembekal Dan Alamat:</div>
                  <textarea
                    rows={3}
                    value={form.namaPembekalAlamat}
                    onChange={(e) => updateField('namaPembekalAlamat', e.target.value)}
                    placeholder="Nama syarikat pembekal & alamat lengkap..."
                    className={`${cellInputClass} resize-y`}
                  />
                </td>
              </tr>

              {/* Signature Block */}
              <tr>
                <td colSpan={2} className="border border-slate-900 p-2 align-bottom text-[10px] text-slate-500">
                  <div className="italic">
                    *Nota: Tandatangan Ketua Jabatan boleh ditandatangani oleh Ketua Jabatan / Bahagian / Seksyen / Unit.
                  </div>
                </td>
                <td colSpan={2} className="border border-slate-900 p-2.5 align-top space-y-1">
                  <div className="pt-5 border-b border-dotted border-slate-700 w-3/4 mb-1" />
                  <div className="font-bold text-[11px] text-slate-900 mb-1.5">
                    {isHartaModal ? '*Tandatangan Ketua Jabatan' : 'Pengesahan Ketua Jabatan'}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-16 font-semibold shrink-0">Nama :</span>
                    <input
                      type="text"
                      value={form.ketuaNama}
                      onChange={(e) => updateField('ketuaNama', e.target.value)}
                      placeholder="Nama Ketua Jabatan / Unit"
                      className={cellInputClass}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-16 font-semibold shrink-0">Jawatan :</span>
                    <input
                      type="text"
                      value={form.ketuaJawatan}
                      onChange={(e) => updateField('ketuaJawatan', e.target.value)}
                      className={cellInputClass}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-16 font-semibold shrink-0">Tarikh :</span>
                    <input
                      type="text"
                      value={form.ketuaTarikh}
                      onChange={(e) => updateField('ketuaTarikh', e.target.value)}
                      className={cellInputClass}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-16 font-semibold shrink-0">Cap :</span>
                    <input
                      type="text"
                      value={form.ketuaCap}
                      onChange={(e) => updateField('ketuaCap', e.target.value)}
                      className={cellInputClass}
                    />
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* PENEMPATAN */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-slate-900 text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th colSpan={7} className="border border-slate-900 py-1 text-center font-black uppercase tracking-wider">
                  PENEMPATAN
                </th>
              </tr>
            </thead>
            <tbody>
              {(['lokasi', 'tarikh', 'namaPegawai'] as const).map((field) => (
                <tr key={field}>
                  <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70 w-[18%]">
                    {field === 'lokasi' ? 'Lokasi' : field === 'tarikh' ? 'Tarikh' : 'Nama Pegawai'}
                  </td>
                  {form.penempatan.map((col, idx) => (
                    <td key={idx} className="border border-slate-900 px-1 py-0.5">
                      <input
                        type="text"
                        value={col[field]}
                        onChange={(e) => {
                          const next = form.penempatan.map((item, i) =>
                            i === idx ? { ...item, [field]: e.target.value } : item
                          );
                          updateField('penempatan', next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* PEMERIKSAAN */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-slate-900 text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th colSpan={7} className="border border-slate-900 py-1 text-center font-black uppercase tracking-wider">
                  PEMERIKSAAN
                </th>
              </tr>
            </thead>
            <tbody>
              {(['tarikh', 'statusAset', 'namaPemeriksa'] as const).map((field) => (
                <tr key={field}>
                  <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70 w-[18%]">
                    {field === 'tarikh'
                      ? 'Tarikh'
                      : field === 'statusAset'
                      ? 'Status Aset'
                      : 'Nama Pemeriksa'}
                  </td>
                  {form.pemeriksaan.map((col, idx) => (
                    <td key={idx} className="border border-slate-900 px-1 py-0.5">
                      <input
                        type="text"
                        value={col[field]}
                        onChange={(e) => {
                          const next = form.pemeriksaan.map((item, i) =>
                            i === idx ? { ...item, [field]: e.target.value } : item
                          );
                          updateField('pemeriksaan', next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* USIA GUNA DAN NILAI SEMASA */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-slate-900 text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th colSpan={7} className="border border-slate-900 py-1 text-center font-black uppercase tracking-wider">
                  USIA GUNA DAN NILAI SEMASA
                </th>
              </tr>
            </thead>
            <tbody>
              {(['tarikh', 'usiaGuna', 'nilaiSemasa', 'namaPegawai'] as const).map((field) => (
                <tr key={field}>
                  <td className="border border-slate-900 px-2 py-1 font-semibold bg-slate-50/70 w-[18%]">
                    {field === 'tarikh'
                      ? 'Tarikh'
                      : field === 'usiaGuna'
                      ? 'Usia Guna'
                      : field === 'nilaiSemasa'
                      ? 'Nilai Semasa (RM)'
                      : 'Nama Pegawai'}
                  </td>
                  {form.usiaGuna.map((col, idx) => (
                    <td key={idx} className="border border-slate-900 px-1 py-0.5">
                      <input
                        type="text"
                        value={col[field]}
                        onChange={(e) => {
                          const next = form.usiaGuna.map((item, i) =>
                            i === idx ? { ...item, [field]: e.target.value } : item
                          );
                          updateField('usiaGuna', next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* PINDAHAN / PELUPUSAN / HAPUS KIRA */}
        <div className="overflow-x-auto space-y-1.5">
          <table className="w-full border-collapse border border-slate-900 text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th colSpan={5} className="border border-slate-900 py-1 text-center font-black uppercase tracking-wider">
                  PINDAHAN / PELUPUSAN / HAPUS KIRA
                </th>
              </tr>
              <tr className="bg-slate-50 text-center font-bold">
                <th className="border border-slate-900 py-1 px-2">Perkara</th>
                <th className="border border-slate-900 py-1 px-2">Rujukan Kelulusan</th>
                <th className="border border-slate-900 py-1 px-2">Tarikh Kelulusan</th>
                <th className="border border-slate-900 py-1 px-2">Nama Pegawai</th>
                <th className="no-print border border-slate-900 py-1 px-1 w-8" />
              </tr>
            </thead>
            <tbody>
              {form.pelupusanRows.map((row, idx) => (
                <tr key={idx}>
                  <td className="border border-slate-900 px-1 py-0.5">
                    <input
                      type="text"
                      value={row.perkara}
                      onChange={(e) => {
                        const next = form.pelupusanRows.map((r, i) =>
                          i === idx ? { ...r, perkara: e.target.value } : r
                        );
                        updateField('pelupusanRows', next);
                      }}
                      className={cellInputClass}
                    />
                  </td>
                  <td className="border border-slate-900 px-1 py-0.5">
                    <input
                      type="text"
                      value={row.rujukanKelulusan}
                      onChange={(e) => {
                        const next = form.pelupusanRows.map((r, i) =>
                          i === idx ? { ...r, rujukanKelulusan: e.target.value } : r
                        );
                        updateField('pelupusanRows', next);
                      }}
                      className={cellInputClass}
                    />
                  </td>
                  <td className="border border-slate-900 px-1 py-0.5">
                    <input
                      type="text"
                      value={row.tarikhKelulusan}
                      onChange={(e) => {
                        const next = form.pelupusanRows.map((r, i) =>
                          i === idx ? { ...r, tarikhKelulusan: e.target.value } : r
                        );
                        updateField('pelupusanRows', next);
                      }}
                      className={cellInputClass}
                    />
                  </td>
                  <td className="border border-slate-900 px-1 py-0.5">
                    <input
                      type="text"
                      value={row.namaPegawai}
                      onChange={(e) => {
                        const next = form.pelupusanRows.map((r, i) =>
                          i === idx ? { ...r, namaPegawai: e.target.value } : r
                        );
                        updateField('pelupusanRows', next);
                      }}
                      className={cellInputClass}
                    />
                  </td>
                  <td className="no-print border border-slate-900 text-center">
                    {form.pelupusanRows.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'pelupusanRows',
                            form.pelupusanRows.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-slate-400 hover:text-rose-600 p-0.5"
                        title="Padam baris"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="no-print flex justify-end">
            <button
              type="button"
              onClick={() =>
                updateField('pelupusanRows', [...form.pelupusanRows, createEmptyPelupusanRow()])
              }
              className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:text-blue-900 px-2 py-1 rounded-lg hover:bg-blue-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Baris Pindahan / Pelupusan</span>
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* BAHAGIAN B — KOMPONEN / AKSESORI (PAGE 2 ON PRINT)                */}
        {/* ================================================================= */}
        <div className="kewpa-print-break pt-6 mt-6 border-t-2 border-dashed border-slate-300 print:border-t-0 space-y-3">
          <div className="flex justify-between items-start gap-3 border-b-2 border-slate-900 pb-3">
            <div className="flex items-center gap-3">
              <img
                src="/logosuk.jpg"
                alt="Logo Rasmi SUK Johor"
                className="w-14 h-14 object-contain shrink-0"
              />
              <div className="leading-snug">
                <div className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
                  KERAJAAN NEGERI JOHOR
                </div>
                <div className="text-[11px] font-semibold text-slate-700">
                  Pejabat Setiausaha Kerajaan Negeri Johor
                </div>
                <div className="text-[10px] font-mono font-bold text-blue-900">
                  No. Siri: {form.noSiriPendaftaran}
                </div>
              </div>
            </div>
            <div className="text-sm font-black tracking-wider text-slate-900">
              {form.borangJenis}
            </div>
          </div>

          <div className="text-center space-y-0.5">
            <h4 className="text-sm font-black uppercase tracking-wider text-slate-900">
              {isHartaModal ? 'DAFTAR HARTA MODAL' : 'ASET ALIH BERNILAI RENDAH'}
            </h4>
            <p className="text-xs font-bold uppercase text-slate-800">
              BUTIR-BUTIR ASAL / PENAMBAHAN / NAIK TARAF / PENGGANTIAN
            </p>
            <p className="text-xs font-black uppercase tracking-widest pt-0.5">
              BAHAGIAN B
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-900 text-[10px]">
              <thead>
                <tr className="bg-slate-100 text-center font-bold">
                  <th rowSpan={2} className="border border-slate-900 px-1 py-1 w-8">Bil.</th>
                  <th rowSpan={2} className="border border-slate-900 px-1.5 py-1">No. Siri Pendaftaran Komponen</th>
                  <th rowSpan={2} className="border border-slate-900 px-1.5 py-1">Jenis / Jenama / Model</th>
                  <th rowSpan={2} className="border border-slate-900 px-1 py-1 w-16">Kos (RM)</th>
                  <th rowSpan={2} className="border border-slate-900 px-1 py-1 w-16">Tempoh Jaminan</th>
                  <th rowSpan={2} className="border border-slate-900 px-1 py-1 w-20">
                    Asal / Tambah / Naik Taraf / Penggantian
                  </th>
                  <th colSpan={3} className="border border-slate-900 px-1 py-1">Tarikh</th>
                  <th rowSpan={2} className="border border-slate-900 px-1.5 py-1">Catatan</th>
                  <th rowSpan={2} className="border border-slate-900 px-1.5 py-1">Nama Pegawai</th>
                  <th rowSpan={2} className="no-print border border-slate-900 w-7" />
                </tr>
                <tr className="bg-slate-50 text-center font-bold">
                  <th className="border border-slate-900 px-1 py-0.5 w-16">Dipasang</th>
                  <th className="border border-slate-900 px-1 py-0.5 w-16">Dikeluarkan</th>
                  <th className="border border-slate-900 px-1 py-0.5 w-16">
                    {isHartaModal ? 'Dilupus / Dihapus Kira' : 'Dilupus'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {form.bahagianB.map((row, idx) => (
                  <tr key={idx}>
                    <td className="border border-slate-900 text-center font-semibold py-1">
                      {idx + 1}
                    </td>
                    {(
                      [
                        'noSiriKomponen',
                        'jenisJenamaModel',
                        'kos',
                        'tempohJaminan',
                        'statusKomponen',
                        'tarikhDipasang',
                        'tarikhDikeluarkan',
                        'tarikhDilupus',
                        'catatan',
                        'namaPegawai',
                      ] as const
                    ).map((field) => (
                      <td key={field} className="border border-slate-900 px-0.5 py-0.5">
                        <input
                          type="text"
                          value={row[field]}
                          onChange={(e) => {
                            const next = form.bahagianB.map((r, i) =>
                              i === idx ? { ...r, [field]: e.target.value } : r
                            );
                            updateField('bahagianB', next);
                          }}
                          className="w-full bg-transparent hover:bg-blue-50/70 focus:bg-blue-50 px-1 py-0.5 text-[10px] text-slate-900 focus:outline-hidden"
                        />
                      </td>
                    ))}
                    <td className="no-print border border-slate-900 text-center">
                      {form.bahagianB.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'bahagianB',
                              form.bahagianB.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-slate-400 hover:text-rose-600 p-0.5"
                          title="Padam baris"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="no-print flex justify-end">
            <button
              type="button"
              onClick={() =>
                updateField('bahagianB', [...form.bahagianB, createEmptyBahagianBRow()])
              }
              className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:text-blue-900 px-2 py-1 rounded-lg hover:bg-blue-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Baris Komponen (Bahagian B)</span>
            </button>
          </div>

          <p className="text-[10px] text-slate-500 italic pt-1">
            Nota: Ruangan PENEMPATAN / PEMERIKSAAN / PINDAHAN / PELUPUSAN / HAPUS KIRA hendaklah dijadikan sebagai lampiran jika ruangan sedia ada tidak mencukupi.
          </p>
        </div>
      </div>
    </div>
  );
}
