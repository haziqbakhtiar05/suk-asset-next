'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { AssetRecord, DamageHistoryRecord, LoanRecord, UnitRecord } from '@/lib/db';
import { updateAssetStatusAction } from '@/app/actions/assets';
import { 
  Wrench, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Tag, 
  Calendar, 
  Coins, 
  Building2, 
  FileText, 
  History, 
  ArrowRight,
  ArrowLeftRight,
  ShieldCheck,
  Search
} from 'lucide-react';

interface KemaskiniFormProps {
  asset: AssetRecord | null;
  damageHistory: DamageHistoryRecord[];
  activeLoan?: LoanRecord | null;
  units: UnitRecord[];
  allAssets: AssetRecord[];
  userUnitId: number | null;
  userRole: 'admin' | 'pic';
}

export default function KemaskiniForm({
  asset,
  damageHistory,
  activeLoan = null,
  units,
  allAssets,
  userUnitId,
  userRole,
}: KemaskiniFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedAssetId, setSelectedAssetId] = useState<number>(asset?.aset_id || 0);

  // Form states initialized with current asset (Dipinjam diurus khusus di modul Transaksi Pinjaman)
  const [status, setStatus] = useState<string>(
    asset?.aset_status && asset.aset_status !== 'Dipinjam' ? asset.aset_status : 'Sedia'
  );
  const [unitId, setUnitId] = useState<number>(asset?.unit_id_penempatan || (userUnitId || 1));
  const [nota, setNota] = useState<string>(asset?.aset_nota || '');

  // Damage subform states (pre-filled with latest reported damage if asset is currently Rosak)
  const latestDamage = damageHistory[0] || null;
  const formatDateValue = (raw?: string | null) => {
    if (!raw) return new Date().toISOString().split('T')[0];
    const str = String(raw);
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
    const dt = new Date(str);
    return Number.isNaN(dt.getTime()) ? new Date().toISOString().split('T')[0] : dt.toISOString().split('T')[0];
  };

  const [jenisKerosakan, setJenisKerosakan] = useState(
    asset?.aset_status === 'Rosak' && latestDamage?.jenis_kerosakan ? latestDamage.jenis_kerosakan : ''
  );
  const [kosBaiki, setKosBaiki] = useState(
    asset?.aset_status === 'Rosak' && latestDamage?.kos_baiki != null
      ? Number(latestDamage.kos_baiki).toFixed(2)
      : '250.00'
  );
  const [tempohBaiki, setTempohBaiki] = useState(
    asset?.aset_status === 'Rosak' && latestDamage?.tempoh_baikipulih != null
      ? String(latestDamage.tempoh_baikipulih)
      : '7'
  );
  const [tarikhKerosakan, setTarikhKerosakan] = useState(
    asset?.aset_status === 'Rosak' && latestDamage?.tarikh_kerosakan
      ? formatDateValue(latestDamage.tarikh_kerosakan)
      : new Date().toISOString().split('T')[0]
  );

  // Feedback states
  const [feedback, setFeedback] = useState<{ success?: boolean; message?: string; error?: string } | null>(null);

  // Asset search filter in selector
  const [searchQuery, setSearchQuery] = useState('');

  const handleSelectAsset = (id: number) => {
    setSelectedAssetId(id);
    setFeedback(null);
    router.push(`/kemaskini-aset?id=${id}`);
  };

  const filteredAssets = allAssets.filter((a) => {
    const q = searchQuery.toLowerCase();
    return (
      a.aset_kod_kewpa.toLowerCase().includes(q) ||
      a.aset_nama.toLowerCase().includes(q) ||
      (a.aset_jenama && a.aset_jenama.toLowerCase().includes(q))
    );
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateAssetStatusAction(null, formData);
      if (res?.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: true, message: res?.message });
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Asset Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Wrench className="w-6 h-6 text-blue-600" />
              Kemaskini Status Aset & Rekod Kerosakan
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Pilih aset untuk mengemaskini status fizikal, penempatan lokasi, atau melaporkan kerosakan.
            </p>
          </div>

          {/* Quick search input */}
          <div className="w-full lg:w-72 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tapis senarai aset..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Dropdown selector */}
        <div className="mt-4">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Pilih Aset Kerajaan (Format KEW.PA)
          </label>
          <select
            value={selectedAssetId}
            onChange={(e) => handleSelectAsset(Number(e.target.value))}
            className="w-full py-2.5 px-3 border-2 border-blue-200 rounded-xl bg-blue-50/40 text-slate-800 font-medium text-sm focus:border-blue-600 focus:outline-none"
          >
            <option value={0}>-- Sila Pilih Aset Untuk Dikemaskini --</option>
            {filteredAssets.map((a) => {
              const isBorrowedIn =
                userRole === 'pic' &&
                userUnitId &&
                a.unit_id_penempatan !== userUnitId &&
                a.peminjam_unit_id === userUnitId;
              return (
                <option key={a.aset_id} value={a.aset_id}>
                  {isBorrowedIn ? '[Dipinjam Unit Anda] ' : ''}
                  {a.aset_kod_kewpa} - {a.aset_nama} ({a.aset_status}) - {a.unit_nama || 'Tiada Unit'}
                </option>
              );
            })}
          </select>
        </div>
      </div>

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

      {asset ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 2. Left Column: Asset Profile & Specs */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Maklumat Terperinci
                  </span>
                  <h3 className="text-lg font-bold text-slate-800 mt-1">{asset.aset_nama}</h3>
                  <p className="text-xs font-mono font-semibold text-blue-700 bg-blue-50 inline-block px-2 py-0.5 rounded mt-1">
                    {asset.aset_kod_kewpa}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    asset.aset_status === 'Sedia'
                      ? 'bg-emerald-100 text-emerald-800'
                      : asset.aset_status === 'Dipinjam'
                      ? 'bg-blue-100 text-blue-800'
                      : asset.aset_status === 'Rosak'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-neutral-800 text-white'
                  }`}
                >
                  {asset.aset_status}
                </span>
              </div>

              <div className="divide-y divide-slate-100 text-sm">
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Tag className="w-4 h-4 text-slate-400" /> Kategori KEW.PA
                  </span>
                  <span className="font-semibold text-slate-800">{asset.aset_kategori}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-500">Jenama / Model</span>
                  <span className="font-semibold text-slate-800">
                    {asset.aset_jenama || '-'} {asset.aset_model ? `/ ${asset.aset_model}` : ''}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-slate-400" /> Penempatan Semasa
                  </span>
                  <span className="font-semibold text-slate-800 text-right">
                    {asset.unit_nama || 'SUK Johor'}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-slate-400" /> Tarikh Perolehan
                  </span>
                  <span className="font-medium text-slate-800">
                    {asset.aset_tarikh_beli ? new Date(asset.aset_tarikh_beli).toLocaleDateString('ms-MY') : '-'}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-slate-400" /> Harga Asal
                  </span>
                  <span className="font-bold text-blue-700">
                    RM {Number(asset.aset_harga).toLocaleString('ms-MY', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {asset.aset_status === 'Dipinjam' && activeLoan && (
                <div className="bg-blue-50 p-3.5 rounded-xl border border-blue-200 space-y-1">
                  <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                    <ArrowLeftRight className="w-3.5 h-3.5 text-blue-600" />
                    <span>Sedang Dipinjam Oleh Unit Lain</span>
                  </div>
                  <p className="text-xs text-blue-800 font-semibold">
                    {activeLoan.unit_kod ? `${activeLoan.unit_kod} - ` : ''}
                    {activeLoan.unit_nama || 'Unit Peminjam'}
                  </p>
                  <p className="text-[11px] text-blue-700">
                    Peminjam: <strong>{activeLoan.peminjam_nama}</strong> &bull; Jangka Pulang:{' '}
                    <strong>
                      {activeLoan.tarikh_pulang_dijangka
                        ? new Date(activeLoan.tarikh_pulang_dijangka).toLocaleDateString('ms-MY')
                        : '-'}
                    </strong>
                  </p>
                </div>
              )}

              {asset.aset_status === 'Rosak' && latestDamage && (
                <div className="bg-rose-50 p-3.5 rounded-xl border border-rose-200 space-y-1.5">
                  <div className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>Laporan Kerosakan Terkini</span>
                  </div>
                  <p className="text-xs text-rose-900 font-semibold">
                    Punca: {latestDamage.jenis_kerosakan}
                  </p>
                  <p className="text-[11px] text-rose-700">
                    Anggaran Kos: <strong>RM {Number(latestDamage.kos_baiki || 0).toFixed(2)}</strong> &bull; Tempoh:{' '}
                    <strong>{latestDamage.tempoh_baikipulih || 0} hari</strong>
                  </p>
                  <p className="text-[11px] text-rose-700">
                    Dilaporkan oleh: <strong>{latestDamage.user_nama || 'PIC Unit'}</strong> &bull;{' '}
                    {latestDamage.tarikh_kerosakan
                      ? new Date(latestDamage.tarikh_kerosakan).toLocaleDateString('ms-MY')
                      : '-'}
                  </p>
                </div>
              )}

              {asset.aset_nota && (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-xs font-semibold text-slate-500 block mb-1">Catatan Terakhir:</span>
                  <p className="text-xs text-slate-700 italic">{asset.aset_nota}</p>
                </div>
              )}
            </div>

            {/* Quick Action Hints */}
            <div className="bg-gradient-to-br from-blue-900 to-indigo-900 text-white rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <ShieldCheck className="w-5 h-5 text-amber-300" />
                <h4 className="font-bold text-sm">Tatacara Pengurusan Aset Alih</h4>
              </div>
              <p className="text-xs text-blue-100 leading-relaxed">
                Sebarang pertukaran status kepada <strong className="text-amber-200">Rosak</strong> atau <strong className="text-amber-200">Hilang</strong> akan menjana notifikasi secara automatik pada papan pemuka Pentadbir dan PIC berkaitan untuk tindakan audit.
              </p>
            </div>
          </div>

          {/* 3. Right Column: Update Form & Damage Subform */}
          <div className="lg:col-span-7 space-y-6">
            <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
              <input type="hidden" name="aset_id" value={asset.aset_id} />

              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  Borang Kemaskini Rekod Aset
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tukar status ketersediaan atau pindah lokasi unit penempatan
                </p>
              </div>

              {/* Status Selector */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Status Fizikal Aset <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['Sedia', 'Rosak', 'Hilang'] as const).map((st) => (
                    <button
                      type="button"
                      key={st}
                      onClick={() => setStatus(st)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all text-center flex flex-col items-center gap-1 ${
                        status === st
                          ? st === 'Sedia'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-200'
                            : st === 'Rosak'
                            ? 'bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-200'
                            : 'bg-neutral-900 text-white border-neutral-900 shadow-md ring-2 ring-neutral-300'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                      }`}
                    >
                      <span>{st}</span>
                    </button>
                  ))}
                </div>
                {asset.aset_status === 'Dipinjam' && (
                  <p className="text-[11px] text-blue-700 mt-2">
                    * Aset ini sedang dipinjam. Urusan pinjaman &amp; pemulangan diuruskan melalui modul <strong>Transaksi Pinjaman</strong>.
                  </p>
                )}
                {/* Hidden input to pass selected status to FormData */}
                <input type="hidden" name="aset_status" value={status} />
              </div>

              {/* Unit Penempatan */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Unit Penempatan <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    name="unit_id_penempatan"
                    value={unitId}
                    onChange={(e) => setUnitId(Number(e.target.value))}
                    disabled={userRole === 'pic'}
                    className={`w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none ${
                      userRole === 'pic' ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : 'bg-white'
                    }`}
                  >
                    {units.map((u) => (
                      <option key={u.unit_id} value={u.unit_id}>
                        {u.unit_kod} - {u.unit_nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dynamic Damage Section (only visible if status === 'Rosak') */}
              {status === 'Rosak' && (
                <div className="bg-rose-50/60 border-2 border-rose-200 rounded-2xl p-5 space-y-4 animate-in fade-in duration-200">
                  <div className="flex items-center gap-2 text-rose-800">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                    <div>
                      <h4 className="font-bold text-sm">Butiran Laporan Kerosakan</h4>
                      <p className="text-xs text-rose-700">
                        Maklumat ini akan direkodkan ke dalam buku log kerosakan dan amaran pentadbir.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Punca / Jenis Kerosakan <span className="text-rose-600">*</span>
                    </label>
                    <textarea
                      name="jenis_kerosakan"
                      rows={2}
                      value={jenisKerosakan}
                      onChange={(e) => setJenisKerosakan(e.target.value)}
                      placeholder="Cth: Skrin tidak menyala, motherboard rosak akibat lonjakan elektrik..."
                      className="w-full p-2.5 text-sm border border-rose-300 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-none bg-white"
                      required={status === 'Rosak'}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tarikh Kerosakan
                      </label>
                      <input
                        type="date"
                        name="tarikh_kerosakan"
                        value={tarikhKerosakan}
                        onChange={(e) => setTarikhKerosakan(e.target.value)}
                        className="w-full p-2 text-xs border border-rose-300 rounded-xl focus:outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Anggaran Kos Baiki (RM)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        name="kos_baiki"
                        value={kosBaiki}
                        onChange={(e) => setKosBaiki(e.target.value)}
                        className="w-full p-2 text-xs border border-rose-300 rounded-xl focus:outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tempoh Baiki (Hari)
                      </label>
                      <input
                        type="number"
                        name="tempoh_baikipulih"
                        value={tempohBaiki}
                        onChange={(e) => setTempohBaiki(e.target.value)}
                        className="w-full p-2 text-xs border border-rose-300 rounded-xl focus:outline-none bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Catatan / Nota */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Catatan Semasa / Nota Pemeriksaan
                </label>
                <textarea
                  name="aset_nota"
                  rows={2}
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder="Catatan keadaan fizikal atau arahan lanjut..."
                  className="w-full p-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Action Button */}
              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => router.push('/carian-aset')}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-6 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-700/20 transition-all flex items-center gap-2"
                >
                  {isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Sedang Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Simpan Kemaskini</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* 4. Damage History Table */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <History className="w-4 h-4 text-slate-500" />
                  Sejarah Kerosakan & Pembaikan ({damageHistory.length})
                </h4>
                <span className="text-xs text-slate-400">Rekod Penyelenggaraan &amp; Kerosakan</span>
              </div>

              {damageHistory.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  Tiada rekod kerosakan lampau bagi aset ini. Aset dalam keadaan baik.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                        <th className="py-2.5 px-3">Tarikh</th>
                        <th className="py-2.5 px-3">Punca / Kerosakan</th>
                        <th className="py-2.5 px-3">Kos Baiki</th>
                        <th className="py-2.5 px-3">Tempoh</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Pelapor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {damageHistory.map((d, idx) => (
                        <tr key={d.kerosakan_id ?? d.history_id ?? idx} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-medium text-slate-700 whitespace-nowrap">
                            {d.tarikh_kerosakan ? new Date(d.tarikh_kerosakan).toLocaleDateString('ms-MY') : '-'}
                          </td>
                          <td className="py-2.5 px-3 text-slate-800 max-w-xs">{d.jenis_kerosakan}</td>
                          <td className="py-2.5 px-3 font-semibold text-rose-700 whitespace-nowrap">
                            RM {Number(d.kos_baiki || 0).toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            {d.tempoh_baikipulih} hari
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                              {d.status_pembaikan || 'Dalam Pembaikan'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                            {d.user_nama || 'PIC Unit'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-800">Tiada Aset Dipilih</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Sila pilih salah satu aset kerajaan daripada menu dropdown di atas untuk melihat butiran lengkap dan mengemaskini statusnya.
          </p>
        </div>
      )}
    </div>
  );
}
