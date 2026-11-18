export const dynamic = 'force-dynamic';

import AppLayout from '@/components/AppLayout';
import { getAllUnits } from '@/lib/data';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import DaftarAsetForm from './DaftarAsetForm';
import { PlusCircle } from 'lucide-react';

export default async function DaftarAsetPage() {
  const units = await getAllUnits();

  // Generate next KEW.PA code suggestion
  let cadanganKod = `KEWPA-001-${new Date().getFullYear()}`;
  try {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT MAX(aset_id) as max_id FROM tbl_aset');
    if (rows && rows.length > 0 && rows[0].max_id) {
      const nextId = Number(rows[0].max_id) + 1;
      cadanganKod = `KEWPA-${String(nextId).padStart(3, '0')}-${new Date().getFullYear()}`;
    }
  } catch {
    // fallback
  }

  return (
    <AppLayout allowedRole="admin">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#002B7F] flex items-center justify-center font-bold">
              <PlusCircle className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Pendaftaran Aset Baharu (KEW.PA)
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            Borang pendaftaran rasmi Harta Modal &amp; Aset Bernilai Rendah Kerajaan Negeri Johor.
          </p>
        </div>

        {/* Card Box */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Butiran Pendaftaran Aset
            </h2>
            <span className="text-[10px] font-bold bg-[#002B7F] text-white px-2 py-0.5 rounded-full">
              Modul 4 &bull; KEW.PA
            </span>
          </div>

          <div className="p-6 md:p-8">
            <DaftarAsetForm units={units} cadanganKod={cadanganKod} />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
