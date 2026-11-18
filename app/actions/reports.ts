'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';
import { ResultSetHeader } from 'mysql2';

export async function saveKewpaReportAction(data: {
  tahun: number;
  jenis: 'KEW.PA-2' | 'KEW.PA-3';
  unit_id: number;
  jumlah_aset: number;
  jumlah_nilai: number;
}): Promise<{ success: boolean; message?: string; error?: string }> {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Sesi anda telah tamat. Sila log masuk semula.' };
  }

  try {
    const jsonData = JSON.stringify({
      tahun: data.tahun,
      jenis: data.jenis,
      jumlah_aset: data.jumlah_aset,
      jumlah_nilai: data.jumlah_nilai,
      unit_id: data.unit_id,
      saved_by_name: session.nama,
    });

    await pool.query<ResultSetHeader>(
      `INSERT INTO tbl_laporan_kewpa 
       (laporan_tahun, laporan_jenis, laporan_data, generated_by) 
       VALUES (?, ?, ?, ?)`,
      [data.tahun, data.jenis, jsonData, session.userId]
    );

    revalidatePath('/admin/laporan-kewpa');
    return { success: true, message: `Laporan ${data.jenis} bagi tahun ${data.tahun} berjaya disimpan ke dalam arkib rekod!` };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat pangkalan data';
    return { success: false, error: 'Gagal menyimpan arkib: ' + msg };
  }
}
