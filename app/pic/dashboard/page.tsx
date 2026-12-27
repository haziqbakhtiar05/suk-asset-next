export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { redirect } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import { getSession } from '@/lib/auth';
import { 
  getSystemStats, 
  getActiveLoans, 
  getSmartAlerts, 
  getUnitById, 
  getAssets, 
  formatRM,
  formatTarikh
} from '@/lib/data';
import { 
  Building2, 
  MapPin, 
  UserCheck, 
  Boxes, 
  CheckCircle2, 
  Clock, 
  Wrench, 
  Search, 
  Edit3 
} from 'lucide-react';

export default async function PicDashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const unitId = session.unitId || 1;
  const [unit, stats, activeLoans, alerts, unitAssets] = await Promise.all([
    getUnitById(unitId),
    getSystemStats(unitId),
    getActiveLoans(unitId),
    getSmartAlerts(unitId),
    getAssets({ pic_unit_id: unitId }),
  ]);

  return (
    <AppLayout allowedRole="pic">
      {/* 1. Official Unit Banner */}
      <div className="bg-gradient-to-r from-[#001A4D] via-[#002B7F] to-[#001f5c] text-white p-6 rounded-2xl shadow-md border-b-4 border-amber-400 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-amber-300 shadow-inner shrink-0">
            <Building2 className="w-7 h-7" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-black mb-1.5">
              <span>Penempatan Aktif PIC</span>
              <span className="font-mono">({unit?.unit_kod})</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">{unit?.unit_nama}</h1>
            <div className="flex items-center gap-4 text-xs text-blue-100/90 mt-1 flex-wrap">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-amber-300" />
                <span>{unit?.unit_lokasi || 'Ibu Pejabat'}</span>
              </span>
              <span>&bull;</span>
              <span className="flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-amber-300" />
                <span>Pegawai PIC: <strong>{session.nama}</strong></span>
              </span>
            </div>
          </div>
        </div>

        <Link
          href="/carian-aset"
          className="self-start md:self-auto px-4 py-2 bg-white text-[#002B7F] hover:bg-slate-100 rounded-xl text-xs font-bold shadow-xs transition-colors shrink-0"
        >
          Semak Direktori Aset &rarr;
        </Link>
      </div>

      {/* 2. Unit Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Jumlah Aset Unit</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</h3>
              <p className="text-[11px] text-slate-400 font-mono mt-1">{formatRM(stats.total_nilai)}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#002B7F] flex items-center justify-center">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div className="h-1 bg-[#002B7F] absolute bottom-0 left-0 right-0" />
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Aset Sedia di Unit</p>
              <h3 className="text-2xl font-bold text-emerald-600 mt-1">{stats.sedia}</h3>
              <p className="text-[11px] text-emerald-600 font-medium mt-1">Sedia Digunakan</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="h-1 bg-emerald-500 absolute bottom-0 left-0 right-0" />
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Sedang Dipinjam</p>
              <h3 className="text-2xl font-bold text-amber-600 mt-1">{stats.dipinjam}</h3>
              <p className="text-[11px] text-rose-500 font-semibold mt-1">{stats.pinjaman_lewat} terlewat</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="h-1 bg-amber-500 absolute bottom-0 left-0 right-0" />
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Perlu Tindakan</p>
              <h3 className="text-2xl font-bold text-rose-600 mt-1">{stats.rosak + stats.hilang}</h3>
              <p className="text-[11px] text-slate-500 mt-1">{stats.rosak} rosak &bull; {stats.hilang} hilang</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Wrench className="w-5 h-5" />
            </div>
          </div>
          <div className="h-1 bg-rose-500 absolute bottom-0 left-0 right-0" />
        </div>
      </div>

      {/* 3. Unit Active Loans & Urgent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="bg-slate-900 text-white p-4 px-5 flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Rekod Pinjaman Aktif &amp; Peminjam (Unit Ini)</span>
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full">
                {activeLoans.length} Aktif
              </span>
              <Link
                href="/pic/pinjaman-aset"
                className="text-[11px] font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 px-2.5 py-0.5 rounded-full transition-colors"
              >
                Urus Pinjaman &rarr;
              </Link>
            </div>
          </div>

          <div className="p-4 divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {activeLoans.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs">
                Tiada pinjaman aktif bagi unit ini. Klik <strong>Urus Pinjaman</strong> untuk merekodkan peminjam baharu.
              </div>
            ) : (
              activeLoans.map((loan) => {
                const isOverdue = Number(loan.hari_lewat || 0) > 0;
                return (
                  <div key={loan.pinjaman_id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-[#002B7F]">
                        {loan.aset_kod_kewpa} - {loan.aset_nama}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${
                          isOverdue
                            ? 'bg-rose-100 text-rose-800 border-rose-200'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}
                      >
                        {isOverdue ? `Lewat ${loan.hari_lewat} hari` : 'Aktif'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 mb-1">
                      Peminjam: <strong className="text-slate-900">{loan.peminjam_nama}</strong> ({loan.unit_nama || 'Unit Peminjam'})
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Tarikh Pinjam: <strong>{formatTarikh(loan.tarikh_pinjam)}</strong> &bull; Jangka Pulang:{' '}
                      <strong className={isOverdue ? 'text-rose-600' : 'text-slate-800'}>
                        {formatTarikh(loan.tarikh_pulang_dijangka)}
                      </strong>
                    </div>
                    {loan.nota_pinjaman && (
                      <div className="mt-1.5 p-2 bg-slate-50 border border-slate-200/70 rounded-lg text-[11px] text-slate-600">
                        {loan.nota_pinjaman}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 px-5 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Amaran Tindakan Segera Unit
            </h3>
          </div>

          <div className="p-4 divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {alerts.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs">
                Semua aset unit dalam keadaan beroperasi dan sedia digunakan.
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
                        className="text-[10px] font-bold text-[#002B7F] hover:underline"
                      >
                        Tindakan Pegawai &rarr;
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 4. List of Registered Assets for this Unit */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 px-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-[#002B7F]" />
            <h3 className="text-sm font-bold text-slate-800">
              Senarai Aset Di Bawah {unit?.unit_nama} &amp; Aset Dipinjam
            </h3>
            <span className="text-[11px] font-mono bg-blue-100 text-[#002B7F] font-bold px-2 py-0.5 rounded-full">
              {unitAssets.length} Aset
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
                <th className="py-3 px-4">Jenama / Model</th>
                <th className="py-3 px-4 text-right">Harga (RM)</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {unitAssets.map((asset) => (
                <tr key={asset.aset_id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-[#002B7F]">
                    {asset.aset_kod_kewpa}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800">
                    <div>{asset.aset_nama}</div>
                    {asset.unit_id_penempatan !== unitId && asset.peminjam_unit_id === unitId && (
                      <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">
                        Dipinjam Oleh Unit Anda (Asal: {asset.unit_nama})
                      </span>
                    )}
                    {asset.unit_id_penempatan === unitId && asset.aset_status === 'Dipinjam' && asset.peminjam_unit_nama && (
                      <span className="inline-block mt-1 text-[10px] text-amber-700 font-semibold">
                        Dipinjam ke: {asset.peminjam_unit_nama}
                      </span>
                    )}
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
                    {asset.aset_jenama || '-'} {asset.aset_model ? `(${asset.aset_model})` : ''}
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
                    <Link
                      href={`/kemaskini-aset?id=${asset.aset_id}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-[#002B7F] rounded text-xs font-semibold transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Kemaskini</span>
                    </Link>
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
