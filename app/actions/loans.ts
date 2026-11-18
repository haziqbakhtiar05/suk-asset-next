'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export async function createLoanAction(prevState: { success?: boolean; message?: string; error?: string } | null, formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: 'Sila log masuk untuk meneruskan.' };
  }

  const aset_id = parseInt((formData.get('aset_id') as string) || '0', 10);
  const peminjam_nama = (formData.get('peminjam_nama') as string || '').trim();
  const unit_peminjam_id = parseInt((formData.get('unit_peminjam_id') as string) || '0', 10);
  const tarikh_pinjam = (formData.get('tarikh_pinjam') as string || '').trim() || new Date().toISOString().split('T')[0];
  const tarikh_pulang_dijangka = (formData.get('tarikh_pulang_dijangka') as string || '').trim();
  const nota_pinjaman = (formData.get('nota_pinjaman') as string || '').trim();

  if (aset_id <= 0 || !peminjam_nama || unit_peminjam_id <= 0 || !tarikh_pulang_dijangka) {
    return { error: 'Sila lengkapkan semua medan wajib pendaftaran pinjaman.' };
  }

  try {
    const [chkRows] = await pool.query<RowDataPacket[]>(
      'SELECT aset_status, aset_kod_kewpa FROM tbl_aset WHERE aset_id = ?',
      [aset_id]
    );

    if (!chkRows || chkRows.length === 0) {
      return { error: 'Aset tidak ditemui.' };
    }

    const asset = chkRows[0];
    if (asset.aset_status !== 'Sedia') {
      return { error: `Aset ${asset.aset_kod_kewpa} berstatus '${asset.aset_status}' dan tidak boleh dipinjam pada masa ini.` };
    }

    await pool.query<ResultSetHeader>(
      `INSERT INTO tbl_pinjaman 
       (aset_id, peminjam_nama, unit_peminjam_id, tarikh_pinjam, tarikh_pulang_dijangka, status, nota_pinjaman) 
       VALUES (?, ?, ?, ?, ?, 'Aktif', ?)`,
      [aset_id, peminjam_nama, unit_peminjam_id, tarikh_pinjam, tarikh_pulang_dijangka, nota_pinjaman]
    );

    await pool.query('UPDATE tbl_aset SET aset_status = "Dipinjam" WHERE aset_id = ?', [aset_id]);

    revalidatePath('/admin/pinjaman-aset');
    revalidatePath('/admin/dashboard');
    revalidatePath('/carian-aset');

    return { 
      success: true, 
      message: `Pinjaman aset ${asset.aset_kod_kewpa} kepada ${peminjam_nama} berjaya direkodkan.` 
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat pangkalan data';
    return { error: 'Gagal memproses pinjaman: ' + msg };
  }
}

export async function returnLoanAction(prevState: { success?: boolean; message?: string; error?: string } | null, formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: 'Sila log masuk untuk meneruskan.' };
  }

  const pinjaman_id = parseInt((formData.get('pinjaman_id') as string) || '0', 10);
  const aset_id = parseInt((formData.get('aset_id') as string) || '0', 10);
  const status_pulang = (formData.get('status_fizikal') as string || 'Sedia').trim();
  const catatan = (formData.get('catatan_pulang') as string || '').trim();

  if (pinjaman_id <= 0 || aset_id <= 0) {
    return { error: 'Maklumat transaksi pemulangan tidak sah.' };
  }

  try {
    await pool.query(
      `UPDATE tbl_pinjaman 
       SET status = 'Selesai', tarikh_pulang_sebenar = CURDATE(), 
           nota_pinjaman = CONCAT(COALESCE(nota_pinjaman, ''), ' | Pemulangan: ', ?) 
       WHERE pinjaman_id = ?`,
      [catatan, pinjaman_id]
    );

    await pool.query('UPDATE tbl_aset SET aset_status = ? WHERE aset_id = ?', [status_pulang, aset_id]);

    if (status_pulang === 'Rosak') {
      await pool.query(
        `INSERT INTO tbl_history_kerosakan 
         (aset_id, tarikh_kerosakan, jenis_kerosakan, kos_baiki, tempoh_baikipulih, status_pembaikan, reported_by) 
         VALUES (?, CURDATE(), ?, 200.00, 7, 'Dalam Pembaikan', ?)`,
        [aset_id, `Kerosakan dikesan semasa pemulangan pinjaman: ${catatan}`, session.userId]
      );
    }

    revalidatePath('/admin/pinjaman-aset');
    revalidatePath('/admin/dashboard');
    revalidatePath('/carian-aset');

    return { 
      success: true, 
      message: 'Aset telah berjaya dipulangkan dan rekod transaksi dikemaskini.' 
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat pangkalan data';
    return { error: 'Gagal memproses pemulangan: ' + msg };
  }
}
