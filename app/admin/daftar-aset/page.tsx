export const dynamic = 'force-dynamic';

import AppLayout from '@/components/AppLayout';
import { getAllUnits } from '@/lib/data';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import DaftarAsetForm from './DaftarAsetForm';
import { PlusCircle } from 'lucide-react';

export default async function DaftarAsetPage() {
  const units = await getAllUnits();

  // Generate next official SUK Johor serial numbers separately for Harta Modal (/H/) & Bernilai Rendah (/R/)
  // Exact format: SUKJ/SUKP1/H/26/1 and SUKJ/SUKP1/R/26/1
  const shortYear = String(new Date().getFullYear()).slice(-2);
  let nextSeqH = 1;
  let nextSeqR = 1;
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT aset_kod_kewpa FROM tbl_aset WHERE aset_kod_kewpa LIKE ? OR aset_kod_kewpa LIKE ?`,
      [`SUKJ/SUKP1/H/${shortYear}/%`, `SUKJ/SUKP1/R/${shortYear}/%`]
    );
    for (const r of rows) {
      const code = String(r.aset_kod_kewpa || '');
      const mH = code.match(new RegExp(`^SUKJ/SUKP1/H/${shortYear}/(\\d+)$`, 'i'));
      if (mH) nextSeqH = Math.max(nextSeqH, parseInt(mH[1], 10) + 1);
      const mR = code.match(new RegExp(`^SUKJ/SUKP1/R/${shortYear}/(\\d+)$`, 'i'));
      if (mR) nextSeqR = Math.max(nextSeqR, parseInt(mR[1], 10) + 1);
    }
  } catch {
    // fallback
  }
  const cadanganKodH = `SUKJ/SUKP1/H/${shortYear}/${nextSeqH}`;
  const cadanganKodR = `SUKJ/SUKP1/R/${shortYear}/${nextSeqR}`;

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
          </div>

          <div className="p-6 md:p-8">
            <DaftarAsetForm units={units} cadanganKodH={cadanganKodH} cadanganKodR={cadanganKodR} />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
