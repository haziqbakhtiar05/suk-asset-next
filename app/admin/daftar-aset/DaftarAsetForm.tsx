'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { 
  createAssetAction 
} from '@/app/actions/assets';
import type { UnitRecord } from '@/lib/db';
import { 
  Save, 
  RotateCcw, 
  ArrowLeft, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  Lock, 
  Tag, 
  Gem, 
  FlaskConical 
} from 'lucide-react';

interface DaftarAsetFormProps {
  units: UnitRecord[];
  cadanganKod: string;
}

export default function DaftarAsetForm({ units, cadanganKod }: DaftarAsetFormProps) {
  const [state, formAction, isPending] = useActionState(createAssetAction, null);

  const [harga, setHarga] = useState<string>('');
  const [kodKewpa, setKodKewpa] = useState<string>(cadanganKod);

  // Auto-detection logic based strictly on price
  const numHarga = parseFloat(harga) || 0;
  const isSet = harga !== '' && !isNaN(numHarga);
  const isHartaModal = isSet && numHarga >= 2000.00;
  const isBernilaiRendah = isSet && numHarga > 0 && numHarga < 2000.00;

  const kategoriVal = isHartaModal 
    ? 'Harta Modal' 
    : isBernilaiRendah 
    ? 'Aset Bernilai Rendah' 
    : 'Harta Modal'; // default fallback for backend

  const displayKategori = isHartaModal 
    ? 'Harta Modal (Format KEW.PA-2)' 
    : isBernilaiRendah 
    ? 'Aset Bernilai Rendah (Format KEW.PA-3)' 
    : 'Menunggu nilai harga perolehan...';

  const handleTestPrice = (val: string) => {
    setHarga(val);
  };

  return (
    <form action={formAction} className="space-y-6">
      {/* Success Notification */}
      {state?.success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{state.message}</span>
          </div>
          <Link
            href="/carian-aset"
            className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-colors"
          >
            Lihat di Direktori &rarr;
          </Link>
        </div>
      )}

      {/* Error Notification */}
      {state?.error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span className="font-semibold">{state.error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 1. Kod Pendaftaran KEW.PA */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Kod Pendaftaran KEW.PA <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            name="aset_kod_kewpa"
            value={kodKewpa}
            onChange={(e) => setKodKewpa(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-[#002B7F] focus:outline-hidden focus:ring-2 focus:ring-[#002B7F]"
          />
          <p className="text-[11px] text-slate-400 mt-1">Cadangan format automatik mengikut turutan daftar.</p>
        </div>

        {/* 2. Kategori Aset (Non-Editable Automatic Display) */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Kategori Aset <span className="text-rose-500">*</span>
            </label>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
              isHartaModal ? 'bg-blue-100 text-[#002B7F]' :
              isBernilaiRendah ? 'bg-amber-100 text-amber-900' :
              'bg-slate-100 text-slate-500'
            }`}>
              <Sparkles className="w-3 h-3" />
              <span>
                {isHartaModal ? 'Harta Modal (≥ RM2,000)' :
                 isBernilaiRendah ? 'Aset Bernilai Rendah (< RM2,000)' :
                 'Auto-Detect Aktif'}
              </span>
            </span>
          </div>

          {/* Hidden input to submit valid category value */}
          <input type="hidden" name="aset_kategori" value={kategoriVal} />

          {/* Readonly Display Field */}
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2">
              {isHartaModal ? (
                <Gem className="w-4 h-4 text-[#002B7F]" />
              ) : isBernilaiRendah ? (
                <Tag className="w-4 h-4 text-amber-600" />
              ) : (
                <Lock className="w-4 h-4 text-slate-400" />
              )}
            </div>
            <input
              type="text"
              readOnly
              tabIndex={-1}
              value={displayKategori}
              className={`w-full pl-9 pr-3 py-2.5 bg-slate-100/90 border border-slate-200 rounded-xl text-xs font-bold cursor-not-allowed select-none ${
                isHartaModal ? 'text-[#002B7F] border-blue-200' :
                isBernilaiRendah ? 'text-amber-900 border-amber-200' :
                'text-slate-400'
              }`}
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            <span className="font-semibold text-slate-600">Peraturan KEW.PA:</span> Kategori ditentukan 100% automatik mengikut nilai harga perolehan.
          </p>
        </div>

        {/* 3. Nama Aset */}
        <div className="md:col-span-2">
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Nama Aset / Peralatan Kerajaan <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            name="aset_nama"
            placeholder="Contoh: Komputer Komputer Riba Dell Latitude 5430"
            required
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-[#002B7F]"
          />
        </div>

        {/* 4. Jenama */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Jenama</label>
          <input
            type="text"
            name="aset_jenama"
            placeholder="Contoh: Dell / Canon / HP"
            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-[#002B7F]"
          />
        </div>

        {/* 5. Model */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Model</label>
          <input
            type="text"
            name="aset_model"
            placeholder="Contoh: Optiplex 7090"
            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-[#002B7F]"
          />
        </div>

        {/* 6. No. Siri */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">No. Siri / Casis</label>
          <input
            type="text"
            name="aset_nosiri"
            placeholder="Contoh: SN-DL-98214"
            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-[#002B7F]"
          />
        </div>

        {/* 7. Tarikh Beli */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tarikh Pembelian</label>
          <input
            type="date"
            name="aset_tarikh_beli"
            defaultValue={new Date().toISOString().split('T')[0]}
            required
            className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-[#002B7F]"
          />
        </div>

        {/* 8. Harga Perolehan Asal (RM) with Instant Live Detection */}
        <div className="md:col-span-2 p-4 bg-slate-50/80 border border-slate-200 rounded-2xl">
          <label className="block text-xs font-bold text-slate-800 mb-1.5">
            Harga Perolehan Asal (RM) <span className="text-rose-500">*</span>
          </label>
          <div className="relative max-w-md">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-sm text-slate-500">RM</span>
            <input
              type="number"
              step="0.01"
              name="aset_harga"
              value={harga}
              onChange={(e) => setHarga(e.target.value)}
              placeholder="0.00"
              required
              className="w-full pl-12 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-[#002B7F]"
            />
          </div>

          {/* Dynamic Detection Alert Banner */}
          {isSet && (
            <div className={`mt-3 p-3 rounded-xl text-xs border ${
              isHartaModal 
                ? 'bg-blue-50 border-blue-200 text-[#002B7F]' 
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}>
              <div className="flex items-center gap-2 font-bold">
                {isHartaModal ? <Gem className="w-4 h-4 text-[#002B7F]" /> : <Tag className="w-4 h-4 text-amber-700" />}
                <span>
                  {isHartaModal 
                    ? `Dikesan Automatik: HARTA MODAL (KEW.PA-2)` 
                    : `Dikesan Automatik: ASET BERNILAI RENDAH (KEW.PA-3)`}
                </span>
              </div>
              <p className="text-[11px] mt-1 text-slate-600">
                {isHartaModal 
                  ? `Nilai RM ${numHarga.toLocaleString('ms-MY', { minimumFractionDigits: 2 })} adalah RM2,000 ke atas (Kad Harta Modal).`
                  : `Nilai RM ${numHarga.toLocaleString('ms-MY', { minimumFractionDigits: 2 })} adalah di bawah RM2,000 (Kad Inventori).`}
              </p>
            </div>
          )}

          {/* Quick Example Price Chips */}
          <div className="mt-3 flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-slate-500 flex items-center gap-1">
              <FlaskConical className="w-3 h-3 text-slate-400" />
              Contoh Nilai Pantas:
            </span>
            <button
              type="button"
              onClick={() => handleTestPrice('450.00')}
              className="px-2 py-0.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded text-[11px] font-medium transition-colors"
            >
              RM 450 (Rendah)
            </button>
            <button
              type="button"
              onClick={() => handleTestPrice('1200.00')}
              className="px-2 py-0.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded text-[11px] font-medium transition-colors"
            >
              RM 1,200 (Rendah)
            </button>
            <button
              type="button"
              onClick={() => handleTestPrice('2500.00')}
              className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#002B7F] rounded text-[11px] font-bold transition-colors"
            >
              RM 2,500 (Modal)
            </button>
            <button
              type="button"
              onClick={() => handleTestPrice('6800.00')}
              className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#002B7F] rounded text-[11px] font-bold transition-colors"
            >
              RM 6,800 (Modal)
            </button>
          </div>
        </div>

        {/* 9. Penempatan Unit Pejabat */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Penempatan Unit Pejabat <span className="text-rose-500">*</span>
          </label>
          <select
            name="unit_id_penempatan"
            required
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-[#002B7F]"
          >
            {units.map((u) => (
              <option key={u.unit_id} value={u.unit_id}>
                {u.unit_kod} - {u.unit_nama} ({u.unit_lokasi})
              </option>
            ))}
          </select>
        </div>

        {/* 10. Status Awal */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">Status Awal</label>
          <select
            name="aset_status"
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-[#002B7F]"
          >
            <option value="Sedia">Sedia (Telah Disahkan & Beroperasi)</option>
            <option value="Rosak">Rosak</option>
            <option value="Dipinjam">Dipinjam</option>
            <option value="Hilang">Hilang</option>
          </select>
        </div>

        {/* 11. Nota Tambahan */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Nota Tambahan / Lokasi Terperinci Pejabat
          </label>
          <textarea
            name="aset_nota"
            rows={3}
            placeholder="Contoh: Diletakkan di bilik mesyuarat utama tingkat 2 untuk kegunaan taklimat harian."
            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-[#002B7F]"
          />
        </div>
      </div>

      <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
        <Link
          href="/admin/dashboard"
          className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="reset"
            onClick={() => {
              setHarga('');
              setKodKewpa(cadanganKod);
            }}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Set Semula</span>
          </button>

          <button
            type="submit"
            disabled={isPending}
            className="px-6 py-2 bg-[#002B7F] hover:bg-[#001f5c] text-white rounded-xl text-xs font-bold shadow-md transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {isPending ? (
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{isPending ? 'Menyimpan...' : 'Simpan Pendaftaran Aset'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
