'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import type { AssetRecord, UnitRecord } from '@/lib/db';
import { formatRM } from '@/lib/format';
import AssetDeleteModal from '@/components/AssetDeleteModal';
import {
  Search,
  Filter,
  RotateCcw,
  PlusCircle,
  Building2,
  Edit3,
  ArrowLeftRight,
} from 'lucide-react';

interface CarianAsetClientProps {
  assets: AssetRecord[];
  units: UnitRecord[];
  isAdmin: boolean;
  userUnitId: number | null;
  userUnitKod?: string | null;
  userUnitNama?: string | null;
  initialQ?: string;
  initialKategori?: string;
  initialStatus?: string;
  initialUnitId?: string;
}

export default function CarianAsetClient({
  assets,
  units,
  isAdmin,
  userUnitId,
  userUnitKod,
  userUnitNama,
  initialQ = '',
  initialKategori = '',
  initialStatus = '',
  initialUnitId = '',
}: CarianAsetClientProps) {
  const [q, setQ] = useState(initialQ);
  const [kategori, setKategori] = useState(initialKategori);
  const [status, setStatus] = useState(initialStatus);
  const [unitId, setUnitId] = useState(initialUnitId);

  const filteredAssets = useMemo(() => {
    const query = q.trim().toLowerCase();
    const targetUnitId = unitId ? Number(unitId) : 0;

    return assets.filter((asset) => {
      if (kategori && asset.aset_kategori !== kategori) return false;
      if (status && status !== 'Semua' && asset.aset_status !== status) return false;
      if (isAdmin && targetUnitId > 0 && Number(asset.unit_id_penempatan) !== targetUnitId) {
        return false;
      }
      if (!query) return true;

      return (
        (asset.aset_kod_kewpa || '').toLowerCase().includes(query) ||
        (asset.aset_nama || '').toLowerCase().includes(query) ||
        (asset.aset_jenama || '').toLowerCase().includes(query) ||
        (asset.aset_model || '').toLowerCase().includes(query) ||
        (asset.unit_nama || '').toLowerCase().includes(query) ||
        (asset.unit_kod || '').toLowerCase().includes(query) ||
        (asset.aset_nota || '').toLowerCase().includes(query) ||
        (asset.peminjam_unit_nama || '').toLowerCase().includes(query)
      );
    });
  }, [assets, q, kategori, status, unitId, isAdmin]);

  const handleReset = () => {
    setQ('');
    setKategori('');
    setStatus('');
    setUnitId('');
  };

  return (
    <>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Search className="w-5 h-5 text-[#002B7F]" />
            <span>Carian &amp; Direktori Aset SUK Johor</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isAdmin
              ? 'Carian pantas pangkalan data aset mengikut No. Siri Pendaftaran, Nama, Jenama, atau Penempatan Unit.'
              : `Memaparkan aset di bawah ${userUnitNama || 'unit anda'} serta aset yang sedang dipinjam oleh unit anda sahaja.`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isAdmin ? (
            <Link
              href="/admin/daftar-aset"
              className="px-3.5 py-2 bg-[#002B7F] hover:bg-[#001f5c] text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PlusCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Daftar Aset Baharu</span>
            </Link>
          ) : (
            <div className="px-3.5 py-2 bg-blue-50 text-[#002B7F] border border-blue-200 text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>Skop Unit: {userUnitKod || 'PIC'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Filter Form Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 mb-6">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="space-y-4"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-xs font-bold text-slate-800">
            <Filter className="w-4 h-4 text-[#002B7F]" />
            <span>Penapis Carian Terperinci</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            {/* Keyword Search */}
            <div className={isAdmin ? 'lg:col-span-4' : 'lg:col-span-6'}>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Carian Kata Kunci</label>
              <input
                type="text"
                name="q"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="No. Siri Pendaftaran (SUKJ/...) / Nama / Unit"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-[#002B7F]"
              />
            </div>

            {/* Category */}
            <div className="lg:col-span-3">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Kategori Aset</label>
              <select
                name="kategori"
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-[#002B7F]"
              >
                <option value="">-- Semua Kategori --</option>
                <option value="Harta Modal">Harta Modal (KEW.PA-2)</option>
                <option value="Aset Bernilai Rendah">Aset Bernilai Rendah (KEW.PA-3)</option>
              </select>
            </div>

            {/* Status */}
            <div className={isAdmin ? 'lg:col-span-2' : 'lg:col-span-3'}>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Status Aset</label>
              <select
                name="status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-[#002B7F]"
              >
                <option value="">-- Semua Status --</option>
                <option value="Sedia">Sedia</option>
                <option value="Dipinjam">Dipinjam</option>
                <option value="Rosak">Rosak</option>
                <option value="Hilang">Hilang</option>
              </select>
            </div>

            {/* Unit Penempatan (Hanya untuk Admin) */}
            {isAdmin && (
              <div className="lg:col-span-3">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Penempatan Unit</label>
                <select
                  name="unit_id"
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-[#002B7F]"
                >
                  <option value="">-- Semua Unit Pejabat --</option>
                  {units.map((u) => (
                    <option key={u.unit_id} value={String(u.unit_id)}>
                      {u.unit_kod} - {u.unit_nama}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Set Semula</span>
            </button>
            <button
              type="submit"
              className="px-5 py-1.5 bg-[#002B7F] hover:bg-[#001f5c] text-white rounded-lg text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Lakukan Carian</span>
            </button>
          </div>
        </form>
      </div>

      {/* Results Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 px-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Keputusan Carian Aset
            </h2>
            <span className="text-[11px] font-mono bg-blue-100 text-[#002B7F] font-bold px-2 py-0.5 rounded-full">
              {filteredAssets.length} Rekod Ditemui
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
              <tr>
                <th className="py-3 px-4">No. Siri Pendaftaran</th>
                <th className="py-3 px-4">Nama Aset</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Jenama &amp; Model</th>
                <th className="py-3 px-4">Penempatan Unit</th>
                <th className="py-3 px-4 text-right">Harga (RM)</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAssets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400 text-xs">
                    Tiada rekod aset yang sepadan dengan parameter carian anda.
                  </td>
                </tr>
              ) : (
                filteredAssets.map((asset) => (
                  <tr key={asset.aset_id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#002B7F] whitespace-nowrap">
                      {asset.aset_kod_kewpa}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800 max-w-[220px] truncate">
                      {asset.aset_nama}
                      {asset.aset_nota && (
                        <span className="text-slate-400 block text-[10px] font-normal truncate">
                          {asset.aset_nota}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          asset.aset_kategori === 'Harta Modal'
                            ? 'bg-blue-100 text-blue-900 border border-blue-200'
                            : 'bg-amber-100 text-amber-900 border border-amber-200'
                        }`}
                      >
                        {asset.aset_kategori}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {asset.aset_jenama || '-'}
                      {asset.aset_model && asset.aset_model !== '-' && (
                        <span className="text-slate-400 block text-[10px]">{asset.aset_model}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">
                      <div className="flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{asset.unit_nama || 'Belum Ditetapkan'}</span>
                      </div>
                      {!isAdmin && asset.unit_id_penempatan !== userUnitId && asset.peminjam_unit_id === userUnitId && (
                        <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">
                          Dipinjam Oleh Unit Anda
                        </span>
                      )}
                      {asset.aset_status === 'Dipinjam' && asset.peminjam_unit_nama && (isAdmin || asset.unit_id_penempatan === userUnitId) && (
                        <span className="block mt-0.5 text-[10px] text-amber-700 font-semibold">
                          Dipinjam ke: {asset.peminjam_unit_nama}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800 whitespace-nowrap">
                      {formatRM(Number(asset.aset_harga))}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          asset.aset_status === 'Sedia'
                            ? 'bg-emerald-100 text-emerald-800'
                            : asset.aset_status === 'Dipinjam'
                            ? 'bg-amber-100 text-amber-800'
                            : asset.aset_status === 'Rosak'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-800 text-white'
                        }`}
                      >
                        {asset.aset_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/kemaskini-aset?id=${asset.aset_id}`}
                          className="p-1.5 text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
                          title="Kemaskini Status"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Link>

                        {isAdmin && asset.aset_status === 'Sedia' && (
                          <Link
                            href={`/admin/pinjaman-aset?aset_id=${asset.aset_id}`}
                            className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-md transition-colors"
                            title="Pinjam Aset"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                          </Link>
                        )}

                        {isAdmin && (
                          <AssetDeleteModal
                            assetId={asset.aset_id}
                            kodKewpa={asset.aset_kod_kewpa}
                            namaAset={asset.aset_nama}
                            status={asset.aset_status}
                            kategori={asset.aset_kategori}
                            harga={asset.aset_harga}
                            unitNama={asset.unit_nama}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
