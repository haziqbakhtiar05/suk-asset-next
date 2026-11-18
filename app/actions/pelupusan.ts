'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface DisposeAssetParams {
  aset_id: number;
  kaedah_pelupusan: string;
  sebab_pelupusan: string;
  nilai_semasa?: number;
  tarikh_pelupusan?: string;
  lokasi_pelupusan?: string;
  pegawai_saksi_1?: string;
  pegawai_saksi_2?: string;
  catatan?: string;
  tindakan_inventori?: 'Dilupuskan' | 'Dipadam';
}

export async function lupusDanPadamAssetAction(params: DisposeAssetParams): Promise<{
  success: boolean;
  pelupusan_id?: number;
  no_rujukan?: string;
  message?: string;
  error?: string;
}> {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Hanya pentadbir utama yang dibenarkan melaksanakan pelupusan aset.' };
  }

  const {
    aset_id,
    kaedah_pelupusan,
    sebab_pelupusan,
    nilai_semasa = 0.00,
    tarikh_pelupusan = new Date().toISOString().split('T')[0],
    lokasi_pelupusan = 'Ibu Pejabat SUK Johor',
    pegawai_saksi_1 = 'Pegawai Pemeriksa 1',
    pegawai_saksi_2 = 'Pegawai Pemeriksa 2',
    catatan = '',
    tindakan_inventori = 'Dilupuskan',
  } = params;

  if (!aset_id || !kaedah_pelupusan || !sebab_pelupusan) {
    return { success: false, error: 'Sila lengkapkan Kaedah dan Sebab Pelupusan Aset.' };
  }

  try {
    // 1. Fetch complete asset details
    const [assetRows] = await pool.query<RowDataPacket[]>(
      `SELECT a.*, u.unit_nama, u.unit_kod 
       FROM tbl_aset a 
       LEFT JOIN tbl_unit u ON a.unit_id_penempatan = u.unit_id 
       WHERE a.aset_id = ? LIMIT 1`,
      [aset_id]
    );

    if (!assetRows || assetRows.length === 0) {
      return { success: false, error: 'Rekod aset tidak ditemui dalam pangkalan data.' };
    }

    const asset = assetRows[0];

    // Cannot dispose if asset is on active loan
    if (asset.aset_status === 'Dipinjam') {
      return { 
        success: false, 
        error: `Aset ${asset.aset_kod_kewpa} sedang dalam status 'Dipinjam'. Sila pulangkan aset terlebih dahulu sebelum pelupusan.` 
      };
    }

    // 2. Generate official Reference Number
    const year = new Date(tarikh_pelupusan).getFullYear() || new Date().getFullYear();
    const cleanCode = String(asset.aset_kod_kewpa).replace(/[^a-zA-Z0-9]/g, '-').toUpperCase();
    const no_rujukan = `SUK/PELUPUSAN/${year}/${cleanCode}`;

    // 3. Insert into tbl_pelupusan
    const [insertResult] = await pool.query<ResultSetHeader>(
      `INSERT INTO tbl_pelupusan 
       (aset_id, no_rujukan, aset_kod_kewpa, aset_nama, aset_kategori, aset_jenama, aset_model, 
        aset_nosiri, aset_tarikh_beli, aset_harga_asal, unit_penempatan, kaedah_pelupusan, 
        sebab_pelupusan, nilai_semasa, tarikh_pelupusan, lokasi_pelupusan, pegawai_pelupus_id, 
        pegawai_pelupus_nama, pegawai_saksi_1, pegawai_saksi_2, catatan, tindakan_inventori) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        asset.aset_id,
        no_rujukan,
        asset.aset_kod_kewpa,
        asset.aset_nama,
        asset.aset_kategori,
        asset.aset_jenama,
        asset.aset_model,
        asset.aset_nosiri,
        asset.aset_tarikh_beli,
        asset.aset_harga,
        asset.unit_nama || 'Ibu Pejabat SUK Johor',
        kaedah_pelupusan,
        sebab_pelupusan,
        nilai_semasa,
        tarikh_pelupusan,
        lokasi_pelupusan,
        session.userId,
        session.nama,
        pegawai_saksi_1,
        pegawai_saksi_2,
        catatan,
        tindakan_inventori,
      ]
    );

    const pelupusan_id = insertResult.insertId;

    // 4. Update or Delete asset from tbl_aset
    if (tindakan_inventori === 'Dipadam') {
      await pool.query('DELETE FROM tbl_aset WHERE aset_id = ?', [aset_id]);
    } else {
      await pool.query(
        `UPDATE tbl_aset 
         SET aset_status = 'Dilupuskan', 
             aset_nota = CONCAT(COALESCE(aset_nota, ''), ' | DILUPUSKAN: [', ?, '] Kaedah: ', ?), 
             updated_at = NOW() 
         WHERE aset_id = ?`,
        [no_rujukan, kaedah_pelupusan, aset_id]
      );
    }

    revalidatePath('/admin/dashboard');
    revalidatePath('/carian-aset');
    revalidatePath('/admin/laporan-pelupusan');
    revalidatePath('/admin/laporan-kewpa');
    revalidatePath('/kemaskini-aset');

    return {
      success: true,
      pelupusan_id,
      no_rujukan,
      message: `Aset ${asset.aset_kod_kewpa} (${asset.aset_nama}) telah berjaya dilupuskan melalui kaedah '${kaedah_pelupusan}'. Laporan rasmi KEW.PA-19 sedia dicetak.`,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat pangkalan data';
    console.error('Error in lupusDanPadamAssetAction:', err);
    return { success: false, error: 'Gagal memproses pelupusan aset: ' + msg };
  }
}
