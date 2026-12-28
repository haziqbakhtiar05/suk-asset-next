'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';
import pool, { ensureKewpaFormTable } from '@/lib/db';
import type { KewpaOfficialFormData, KewpaOfficialJenis } from '@/lib/kewpa-form';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function saveKewpaReportAction(data: {
  tahun: number;
  jenis: 'KEW.PA-2' | 'KEW.PA-3' | 'KEW.PA-4';
  unit_id: number;
  jumlah_aset: number;
  jumlah_nilai: number;
  no_siri?: string;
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
      no_siri: data.no_siri || null,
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

export async function getSavedKewpaFormAction(
  asetId: number
): Promise<{ form: KewpaOfficialFormData | null; updatedAt?: string; error?: string }> {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { form: null, error: 'Akses tidak dibenarkan.' };
  }

  try {
    const ready = await ensureKewpaFormTable();
    if (!ready) return { form: null };

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT form_json, updated_at FROM tbl_borang_kewpa WHERE aset_id = ? LIMIT 1',
      [asetId]
    );

    if (!rows || rows.length === 0) {
      return { form: null };
    }

    const parsed = JSON.parse(String(rows[0].form_json)) as KewpaOfficialFormData;
    return {
      form: parsed,
      updatedAt: rows[0].updated_at ? String(rows[0].updated_at) : undefined,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat membaca borang';
    return { form: null, error: msg };
  }
}

export async function saveKewpaOfficialFormAction(params: {
  asetId: number;
  borangJenis: KewpaOfficialJenis;
  formData: KewpaOfficialFormData;
}): Promise<{ success: boolean; message?: string; error?: string }> {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Hanya Pentadbir Sistem (Admin) dibenarkan menyimpan borang rasmi KEW.PA.' };
  }

  if (!params.asetId || params.asetId <= 0) {
    return { success: false, error: 'Sila pilih aset yang sah sebelum menyimpan borang.' };
  }

  try {
    const ready = await ensureKewpaFormTable();
    if (!ready) {
      return { success: false, error: 'Gagal menyediakan storan borang KEW.PA dalam pangkalan data.' };
    }

    const serialized = JSON.stringify(params.formData);
    await pool.query<ResultSetHeader>(
      `INSERT INTO tbl_borang_kewpa (aset_id, borang_jenis, form_json, updated_by)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         borang_jenis = VALUES(borang_jenis),
         form_json = VALUES(form_json),
         updated_by = VALUES(updated_by)`,
      [params.asetId, params.borangJenis, serialized, session.userId]
    );

    revalidatePath('/admin/laporan-kewpa');
    return {
      success: true,
      message: `Borang rasmi ${params.borangJenis} (${params.formData.noSiriPendaftaran}) berjaya disimpan!`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat pangkalan data';
    return { success: false, error: 'Gagal menyimpan borang KEW.PA: ' + msg };
  }
}
