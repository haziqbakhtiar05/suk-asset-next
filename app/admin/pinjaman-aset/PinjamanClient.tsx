'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { AssetRecord, LoanRecord, UnitRecord } from '@/lib/db';
import { createLoanAction, returnLoanAction } from '@/app/actions/loans';
import { formatTarikh } from '@/lib/format';
import { 
  ArrowLeftRight, 
  PlusCircle, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  User, 
  Building2, 
  Calendar, 
  FileText, 
  RotateCcw, 
  Archive, 
  X,
  Search,
  ChevronDown,
  ChevronUp,
  MapPin
} from 'lucide-react';

interface PinjamanClientProps {
  activeLoans: LoanRecord[];
  completedLoans: LoanRecord[];
  availableAssets: AssetRecord[];
  units: UnitRecord[];
  initialAssetId?: string;
}

export default function PinjamanClient({
  activeLoans,
  completedLoans,
  availableAssets,
  units,
  initialAssetId = '',
}: PinjamanClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Collapsible Form Toggle (auto-open if navigated with ?aset_id=...)
  const [showNewForm, setShowNewForm] = useState(Boolean(initialAssetId));

  // Return Modal State
  const [returnTarget, setReturnTarget] = useState<LoanRecord | null>(null);
  const [returnCondition, setReturnCondition] = useState<'Sedia' | 'Rosak'>('Sedia');
  const [returnNotes, setReturnNotes] = useState('Dipulangkan dalam keadaan baik dan sempurna.');

  // Form Fields for new loan
  const [selectedAssetId, setSelectedAssetId] = useState<string>(initialAssetId);
  const [borrowerName, setBorrowerName] = useState('');
  const [borrowerUnitId, setBorrowerUnitId] = useState<string>('');
  const [destinationInput, setDestinationInput] = useState<string>('');
  const [showDestMenu, setShowDestMenu] = useState<boolean>(false);
  const [loanDate, setLoanDate] = useState(new Date().toISOString().split('T')[0]);
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [loanNotes, setLoanNotes] = useState('');

  const filteredUnits = units.filter((u) => {
    const q = destinationInput.trim().toLowerCase();
    if (!q) return true;
    return (
      u.unit_kod.toLowerCase().includes(q) ||
      u.unit_nama.toLowerCase().includes(q) ||
      `${u.unit_kod} - ${u.unit_nama}`.toLowerCase().includes(q)
    );
  });

  const handleDestinationChange = (val: string) => {
    setDestinationInput(val);
    setShowDestMenu(true);
    const trimmed = val.trim().toLowerCase();
    const exactUnit = units.find(
      (u) =>
        `${u.unit_kod} - ${u.unit_nama}`.toLowerCase() === trimmed ||
        u.unit_nama.toLowerCase() === trimmed ||
        u.unit_kod.toLowerCase() === trimmed
    );
    setBorrowerUnitId(exactUnit ? String(exactUnit.unit_id) : '');
  };

  const handleSelectUnit = (u: UnitRecord) => {
    setDestinationInput(`${u.unit_kod} - ${u.unit_nama}`);
    setBorrowerUnitId(String(u.unit_id));
    setShowDestMenu(false);
  };

  // Search & Filter
  const [activeTab, setActiveTab] = useState<'aktif' | 'arkib'>('aktif');
  const [searchQuery, setSearchQuery] = useState('');

  // Feedback states
  const [feedback, setFeedback] = useState<{ success?: boolean; message?: string; error?: string } | null>(null);

  // Calculate statistics
  const totalActive = activeLoans.length;
  const overdueCount = activeLoans.filter((l) => (l.hari_lewat || 0) > 0).length;
  const totalArchived = completedLoans.length;

  const handleCreateLoan = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createLoanAction(null, formData);
      if (res?.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: true, message: res?.message });
        setShowNewForm(false);
        // Reset form
        setSelectedAssetId('');
        setBorrowerName('');
        setBorrowerUnitId('');
        setDestinationInput('');
        setShowDestMenu(false);
        setExpectedReturnDate('');
        setLoanNotes('');
        router.refresh();
      }
    });
  };

  const handleReturnLoan = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!returnTarget) return;
    setFeedback(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await returnLoanAction(null, formData);
      if (res?.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: true, message: res?.message });
        setReturnTarget(null);
        router.refresh();
      }
    });
  };

  const filteredActiveLoans = activeLoans.filter((l) => {
    const q = searchQuery.toLowerCase();
    return (
      (l.aset_kod_kewpa && l.aset_kod_kewpa.toLowerCase().includes(q)) ||
      (l.aset_nama && l.aset_nama.toLowerCase().includes(q)) ||
      (l.peminjam_nama && l.peminjam_nama.toLowerCase().includes(q)) ||
      (l.unit_nama && l.unit_nama.toLowerCase().includes(q))
    );
  });

  const filteredCompletedLoans = completedLoans.filter((l) => {
    const q = searchQuery.toLowerCase();
    return (
      (l.aset_kod_kewpa && l.aset_kod_kewpa.toLowerCase().includes(q)) ||
      (l.aset_nama && l.aset_nama.toLowerCase().includes(q)) ||
      (l.peminjam_nama && l.peminjam_nama.toLowerCase().includes(q)) ||
      (l.unit_nama && l.unit_nama.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* 1. Header Banner & Action */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 text-blue-700 rounded-xl">
              <ArrowLeftRight className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                Pengurusan & Transaksi Pinjaman Aset
              </h2>
              <p className="text-sm text-slate-500">
                Rekod peminjaman dan pemulangan aset alih antara jabatan SUK Johor
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowNewForm(!showNewForm)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-700/20 transition-all self-start md:self-auto"
        >
          {showNewForm ? <ChevronUp className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
          <span>{showNewForm ? 'Tutup Borang Pinjaman' : 'Daftar Pinjaman Baru'}</span>
        </button>
      </div>

      {/* 2. Feedback Notification */}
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

      {/* 3. Collapsible New Loan Form */}
      {showNewForm && (
        <form
          onSubmit={handleCreateLoan}
          className="bg-white rounded-2xl border-2 border-blue-200 p-6 shadow-md space-y-5 animate-in fade-in duration-200"
        >
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-blue-600" />
                Borang Transaksi Pinjaman Aset Baharu
              </h3>
              <p className="text-xs text-slate-500">
                Hanya aset berstatus &apos;Sedia&apos; sahaja boleh didaftarkan untuk pinjaman
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Asset Selector */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Pilih Aset (Status: Sedia) <span className="text-rose-500">*</span>
              </label>
              <select
                name="aset_id"
                value={selectedAssetId}
                onChange={(e) => setSelectedAssetId(e.target.value)}
                required
                className="w-full py-2.5 px-3 border border-slate-300 rounded-xl text-sm font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-slate-50/50"
              >
                <option value="">-- Pilih Aset Daripada Inventori Sedia ({availableAssets.length} aset) --</option>
                {availableAssets.map((a) => (
                  <option key={a.aset_id} value={a.aset_id}>
                    {a.aset_kod_kewpa} - {a.aset_nama} ({a.unit_nama || 'Tiada Unit'})
                  </option>
                ))}
              </select>
            </div>

            {/* Borrower Name */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Nama Peminjam <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="peminjam_nama"
                  value={borrowerName}
                  onChange={(e) => setBorrowerName(e.target.value)}
                  placeholder="Cth: Encik Ahmad Zaki (Pegawai Penyelaras)"
                  required
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Borrower Unit or Custom Destination */}
            <div className="relative">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Unit Peminjam / Lokasi Aset Dibawa <span className="text-rose-500">*</span>
              </label>
              <input type="hidden" name="unit_peminjam_id" value={borrowerUnitId} />
              <input
                type="hidden"
                name="lokasi_destinasi"
                value={borrowerUnitId ? '' : destinationInput.trim()}
              />
              <div className="relative">
                {borrowerUnitId ? (
                  <Building2 className="w-4 h-4 text-blue-600 absolute left-3 top-1/2 -translate-y-1/2" />
                ) : (
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                )}
                <input
                  type="text"
                  value={destinationInput}
                  onFocus={() => setShowDestMenu(true)}
                  onBlur={() => setTimeout(() => setShowDestMenu(false), 160)}
                  onChange={(e) => handleDestinationChange(e.target.value)}
                  placeholder="Pilih unit SUK Johor atau taip lokasi (cth: Dewan Jubli Intan)"
                  required
                  autoComplete="off"
                  className="w-full pl-9 pr-9 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setShowDestMenu((prev) => !prev);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  aria-label="Papar senarai unit"
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${showDestMenu ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {showDestMenu && (
                <div className="absolute z-30 mt-1.5 w-full max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-100">
                  {destinationInput.trim() && !borrowerUnitId && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setShowDestMenu(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 text-xs bg-blue-50/70 hover:bg-blue-50 text-blue-800 flex items-center gap-2 font-semibold"
                    >
                      <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>Guna lokasi destinasi: &ldquo;{destinationInput.trim()}&rdquo;</span>
                    </button>
                  )}
                  {filteredUnits.map((u) => (
                    <button
                      key={u.unit_id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectUnit(u);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs hover:bg-slate-50 flex items-center justify-between gap-2 ${
                        borrowerUnitId === String(u.unit_id) ? 'bg-blue-50 text-blue-800 font-bold' : 'text-slate-700'
                      }`}
                    >
                      <span>
                        <span className="font-mono font-bold text-[#002B7F] mr-1.5">{u.unit_kod}</span>
                        {u.unit_nama}
                      </span>
                    </button>
                  ))}
                  {filteredUnits.length === 0 && (
                    <div className="px-3.5 py-2 text-[11px] text-slate-500">
                      Tiada unit sepadan &mdash; lokasi yang ditaip akan direkodkan terus sebagai destinasi aset.
                    </div>
                  )}
                </div>
              )}

              <p className="text-[11px] text-slate-500 mt-1">
                {borrowerUnitId ? (
                  <span className="text-blue-700 font-medium">Unit rasmi SUK Johor dipilih.</span>
                ) : destinationInput.trim() ? (
                  <span className="text-emerald-700 font-medium">
                    Direkod sebagai destinasi khas: {destinationInput.trim()}
                  </span>
                ) : (
                  'Klik untuk pilih daripada 13 unit SUK Johor atau taip terus ke mana aset dibawa.'
                )}
              </p>
            </div>

            {/* Loan Date */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Tarikh Pinjam <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  name="tarikh_pinjam"
                  value={loanDate}
                  onChange={(e) => setLoanDate(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            {/* Expected Return Date */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Tarikh Jangka Pulang <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  name="tarikh_pulang_dijangka"
                  value={expectedReturnDate}
                  onChange={(e) => setExpectedReturnDate(e.target.value)}
                  required
                  min={loanDate}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            {/* Notes */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Tujuan Pinjaman / Lokasi Acara
              </label>
              <textarea
                name="nota_pinjaman"
                rows={2}
                value={loanNotes}
                onChange={(e) => setLoanNotes(e.target.value)}
                placeholder="Cth: Digunakan untuk Majlis Perasmian Dewan Jubli Intan..."
                className="w-full p-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800"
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
                  <span>Merekod...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Daftar Pinjaman</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* 4. Stats Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Pinjaman Aktif
            </span>
            <p className="text-2xl font-black text-blue-700 mt-1">{totalActive}</p>
          </div>
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
            <ArrowLeftRight className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Lewat Tarikh Pulang
            </span>
            <p className={`text-2xl font-black mt-1 ${overdueCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {overdueCount}
            </p>
          </div>
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              overdueCount > 0 ? 'bg-rose-50 text-rose-600 animate-pulse' : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Selesai (Arkib)
            </span>
            <p className="text-2xl font-black text-slate-700 mt-1">{totalArchived}</p>
          </div>
          <div className="w-12 h-12 bg-slate-50 text-slate-600 rounded-xl flex items-center justify-center">
            <Archive className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 5. Loans Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Tab & Search Bar */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('aktif')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'aktif'
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Pinjaman Aktif ({activeLoans.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('arkib')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'arkib'
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Arkib Selesai ({completedLoans.length})</span>
            </button>
          </div>

          <div className="w-full sm:w-64 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari peminjam / aset..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Tab 1: Pinjaman Aktif Table */}
        {activeTab === 'aktif' && (
          <div className="overflow-x-auto">
            {filteredActiveLoans.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-xs">
                Tiada transaksi pinjaman aktif ditemui.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Aset Kerajaan</th>
                    <th className="py-3 px-4">Peminjam & Lokasi</th>
                    <th className="py-3 px-4">Tarikh Pinjam</th>
                    <th className="py-3 px-4">Jangka Pulang</th>
                    <th className="py-3 px-4">Status & Tempoh</th>
                    <th className="py-3 px-4 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredActiveLoans.map((loan) => {
                    const isOverdue = (loan.hari_lewat || 0) > 0;
                    return (
                      <tr key={loan.pinjaman_id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-800">{loan.aset_nama}</p>
                          <span className="font-mono text-[11px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded inline-block mt-0.5">
                            {loan.aset_kod_kewpa}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            {loan.peminjam_nama}
                          </p>
                          <span className="text-slate-500 text-[11px] flex items-center gap-1 mt-0.5">
                            <Building2 className="w-3 h-3 text-slate-400" />
                            {loan.unit_nama || 'Unit SUK'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-600">
                          {formatTarikh(loan.tarikh_pinjam)}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-700">
                          {formatTarikh(loan.tarikh_pulang_dijangka)}
                        </td>
                        <td className="py-3 px-4">
                          {isOverdue ? (
                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200 animate-pulse">
                              <AlertTriangle className="w-3 h-3 text-rose-600" />
                              <span>LEWAT {loan.hari_lewat} HARI</span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Dalam Tempoh</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setReturnTarget(loan);
                              setReturnCondition('Sedia');
                              setReturnNotes('Dipulangkan dalam keadaan baik dan sempurna.');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Pulangkan</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Tab 2: Arkib Pinjaman Selesai Table */}
        {activeTab === 'arkib' && (
          <div className="overflow-x-auto">
            {filteredCompletedLoans.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-xs">
                Tiada rekod arkib pinjaman selesai.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Aset Kerajaan</th>
                    <th className="py-3 px-4">Peminjam</th>
                    <th className="py-3 px-4">Tarikh Pinjam</th>
                    <th className="py-3 px-4">Tarikh Dipulangkan</th>
                    <th className="py-3 px-4">Status & Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCompletedLoans.map((loan) => (
                    <tr key={loan.pinjaman_id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-800">{loan.aset_nama}</p>
                        <span className="font-mono text-[11px] font-semibold text-slate-500">
                          {loan.aset_kod_kewpa}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-800">{loan.peminjam_nama}</p>
                        <span className="text-slate-500 text-[11px]">{loan.unit_nama}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {formatTarikh(loan.tarikh_pinjam)}
                      </td>
                      <td className="py-3 px-4 text-emerald-700 font-medium">
                        {formatTarikh(loan.tarikh_pulang_sebenar)}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-sm">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 mr-2">
                          Selesai
                        </span>
                        <span className="text-xs text-slate-500">{loan.nota_pinjaman || '-'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* 6. Return Asset Confirmation Modal */}
      {returnTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-emerald-700">
                <RotateCcw className="w-5 h-5" />
                <h3 className="font-bold text-slate-800 text-base">
                  Pengesahan Pemulangan Aset
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Aset:</span>
                <span className="font-bold text-slate-800">{returnTarget.aset_nama}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">No. Siri Pendaftaran:</span>
                <span className="font-mono font-semibold text-blue-700">{returnTarget.aset_kod_kewpa}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Peminjam:</span>
                <span className="font-medium text-slate-700">{returnTarget.peminjam_nama} ({returnTarget.unit_nama})</span>
              </div>
            </div>

            <form onSubmit={handleReturnLoan} className="space-y-4">
              <input type="hidden" name="pinjaman_id" value={returnTarget.pinjaman_id} />
              <input type="hidden" name="aset_id" value={returnTarget.aset_id} />

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
                  Status Keadaan Fizikal Semasa Pemulangan <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setReturnCondition('Sedia')}
                    className={`p-3 rounded-xl border text-xs font-bold transition-all text-center flex items-center justify-center gap-2 ${
                      returnCondition === 'Sedia'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-200'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Baik & Sedia Digunakan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReturnCondition('Rosak')}
                    className={`p-3 rounded-xl border text-xs font-bold transition-all text-center flex items-center justify-center gap-2 ${
                      returnCondition === 'Rosak'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-200'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Ada Kerosakan</span>
                  </button>
                </div>
                <input type="hidden" name="status_fizikal" value={returnCondition} />
              </div>

              {returnCondition === 'Rosak' && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                  <strong>Peringatan:</strong> Memilih &apos;Ada Kerosakan&apos; akan menukar status aset kepada <strong>Rosak</strong> dan merekodkan transaksi ke dalam buku log pembaikan secara automatik.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                  Catatan Semakan Pemulangan
                </label>
                <textarea
                  name="catatan_pulang"
                  rows={2}
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="Cth: Semua aksesori lengkap, bateri berfungsi sempurna..."
                  className="w-full p-2.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReturnTarget(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2"
                >
                  {isPending ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Sahkan Pemulangan</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
