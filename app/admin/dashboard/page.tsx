export const dynamic = 'force-dynamic';

import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import { 
  getSystemStats, 
  getOverdueLoans, 
  getSmartAlerts, 
  getUnitDistribution, 
  getAssets, 
  formatRM, 
  formatTarikh 
} from '@/lib/data';
import AdminCharts from './AdminCharts';
import AssetDeleteModal from '@/components/AssetDeleteModal';
import { 
  PlusCircle, 
  ArrowLeftRight, 
  FileText, 
  Boxes, 
  CheckCircle2, 
  Clock, 
  AlertOctagon, 
  Wrench, 
  Search, 
  Edit3 
} from 'lucide-react';

export default async function AdminDashboardPage() {
  const [stats, overdueLoans, alerts, unitDist, assets] = await Promise.all([
    getSystemStats(),
    getOverdueLoans(),
    getSmartAlerts(),
    getUnitDistribution(),
    getAssets(),
  ]);

  const statusData = [
    { name: 'Sedia', value: stats.sedia, color: '#10b981' },
    { name: 'Dipinjam', value: stats.dipinjam, color: '#f59e0b' },
    { name: 'Rosak', value: stats.rosak, color: '#ef4444' },
    { name: 'Hilang', value: stats.hilang, color: '#334155' },
  ];

  return (
    <AppLayout allowedRole="admin">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Papan Pemuka Utama Pentadbir</span>
            <span className="text-[10px] bg-amber-100 text-amber-800 font-mono px-2 py-0.5 rounded-full font-bold">
              ADMIN
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Ringkasan menyeluruh pengurusan dan pemantauan pergerakan aset SUK Johor.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/admin/daftar-aset"
            className="px-3.5 py-2 bg-[#002B7F] hover:bg-[#001f5c] text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Daftar Aset Baru</span>
          </Link>
          <Link
            href="/admin/pinjaman-aset"
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Rekod Pinjaman</span>
          </Link>
          <Link
            href="/admin/laporan-kewpa"
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>KEW.PA</span>
          </Link>
        </div>
      </div>

      {/* 1. Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Total Assets */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Jumlah Aset Keseluruhan</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</h3>
              <p className="text-[11px] text-slate-400 font-mono mt-1 font-medium">
                {formatRM(stats.total_nilai)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#002B7F] flex items-center justify-center">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div className="h-1 bg-[#002B7F] absolute bottom-0 left-0 right-0" />
        </div>

        {/* Ready / Good Condition */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Aset Sedia Digunakan</p>
              <h3 className="text-2xl font-bold text-emerald-600 mt-1">{stats.sedia}</h3>
              <p className="text-[11px] text-emerald-600 font-medium mt-1">
                Berkeadaan baik &amp; aktif
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="h-1 bg-emerald-500 absolute bottom-0 left-0 right-0" />
        </div>

        {/* Loaned Out */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Sedang Dipinjam</p>
              <h3 className="text-2xl font-bold text-amber-600 mt-1">{stats.dipinjam}</h3>
              <p className="text-[11px] text-rose-500 font-semibold mt-1">
                {stats.pinjaman_lewat} lewat dipulangkan
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="h-1 bg-amber-500 absolute bottom-0 left-0 right-0" />
        </div>

        {/* Action Required */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Perlu Tindakan (Rosak / Hilang)</p>
              <h3 className="text-2xl font-bold text-rose-600 mt-1">{stats.rosak + stats.hilang}</h3>
              <p className="text-[11px] text-slate-500 mt-1">
                {stats.rosak} rosak &bull; {stats.hilang} hilang
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Wrench className="w-5 h-5" />
            </div>
          </div>
          <div className="h-1 bg-rose-500 absolute bottom-0 left-0 right-0" />
        </div>
      </div>

      {/* 2. Overdue Loans & Smart Alerts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        {/* Overdue Loans Panel */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="bg-slate-900 text-white p-4 px-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Status Pinjaman Melebihi Tarikh (Terlewat)
              </h3>
            </div>
            <span className="text-[11px] font-bold bg-rose-600 text-white px-2 py-0.5 rounded-full">
              {overdueLoans.length} Terlewat
            </span>
          </div>

          <div className="p-4 divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {overdueLoans.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs">
                Tiada sebarang pinjaman yang melebihi tarikh. Semua aset terkawal.
              </div>
            ) : (
              overdueLoans.map((loan) => (
                <div key={loan.pinjaman_id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-[#002B7F]">
                      {loan.aset_kod_kewpa} - {loan.aset_nama}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${loan.tahap_badge}`}>
                      {loan.tahap_label}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mb-1.5">
                    Peminjam: <strong>{loan.peminjam_nama}</strong> ({loan.unit_nama || 'Unit'}) | Jangka: <strong className="text-rose-600">{formatTarikh(loan.tarikh_pulang_dijangka)}</strong>
                  </div>
                  <div className="p-2 bg-rose-50/60 border border-rose-200/60 rounded-lg text-[11px] text-rose-800 leading-relaxed">
                    {loan.explanation}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Smart Alerts Panel */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 px-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertOctagon className="w-4 h-4 text-rose-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Amaran Pintar &amp; Tindakan Segera
              </h3>
            </div>
            <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
              Sistem
            </span>
          </div>

          <div className="p-4 divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {alerts.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs">
                Semua aset dalam status baik.
              </div>
            ) : (
              alerts.map((alt) => (
                <div key={alt.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2.5">
                  <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${alt.badge}`} />
                  <div className="flex-1">
                    <div className="text-xs font-bold text-slate-800">{alt.title}</div>
                    <div className="text-[11px] text-slate-500 leading-snug mt-0.5">{alt.message}</div>
                    <div className="mt-1">
                      <Link
                        href={`/kemaskini-aset?id=${alt.aset_id}`}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-[#002B7F] hover:underline"
                      >
                        <span>Tindakan Pegawai &rarr;</span>
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 3. Graphical Analytics (Recharts) */}
      <AdminCharts unitData={unitDist} statusData={statusData} />

      {/* 4. Full Asset Directory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 px-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-[#002B7F]" />
            <h3 className="text-sm font-bold text-slate-800">Senarai Penuh Direktori Aset SUK Johor</h3>
            <span className="text-[11px] font-mono bg-blue-100 text-[#002B7F] font-bold px-2 py-0.5 rounded-full">
              {assets.length} Aset
            </span>
          </div>

          <Link
            href="/carian-aset"
            className="text-xs font-bold text-[#002B7F] hover:underline flex items-center gap-1"
          >
            <span>Buka Carian Terperinci &rarr;</span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
              <tr>
                <th className="py-3 px-4">Kod KEW.PA</th>
                <th className="py-3 px-4">Nama Aset</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Jenama / Model</th>
                <th className="py-3 px-4">Penempatan Unit</th>
                <th className="py-3 px-4 text-right">Harga (RM)</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assets.map((asset) => (
                <tr key={asset.aset_id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-[#002B7F]">
                    {asset.aset_kod_kewpa}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800 max-w-[200px] truncate">
                    {asset.aset_nama}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                      asset.aset_kategori === 'Harta Modal'
                        ? 'bg-blue-100 text-blue-900 border border-blue-200'
                        : 'bg-amber-100 text-amber-900 border border-amber-200'
                    }`}>
                      {asset.aset_kategori}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {asset.aset_jenama || '-'}
                    {asset.aset_model && <span className="text-slate-400 block text-[10px]">{asset.aset_model}</span>}
                  </td>
                  <td className="py-3 px-4 text-slate-700 font-medium">
                    {asset.unit_nama || 'Belum Ditetapkan'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800">
                    {formatRM(Number(asset.aset_harga))}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      asset.aset_status === 'Sedia' ? 'bg-emerald-100 text-emerald-800' :
                      asset.aset_status === 'Dipinjam' ? 'bg-amber-100 text-amber-800' :
                      asset.aset_status === 'Rosak' ? 'bg-rose-100 text-rose-800' :
                      'bg-slate-800 text-white'
                    }`}>
                      {asset.aset_status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        href={`/kemaskini-aset?id=${asset.aset_id}`}
                        className="p-1.5 text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
                        title="Kemaskini Status"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </Link>

                      {/* Delete / Dispose Modal Trigger */}
                      <AssetDeleteModal
                        assetId={asset.aset_id}
                        kodKewpa={asset.aset_kod_kewpa}
                        namaAset={asset.aset_nama}
                        status={asset.aset_status}
                        kategori={asset.aset_kategori}
                        harga={asset.aset_harga}
                        unitNama={asset.unit_nama}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
