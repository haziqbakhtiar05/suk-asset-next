'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';
import pool, { ensureDamageStatusColumn, ensureLoanDestinationColumn } from '@/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export async function createLoanAction(prevState: { success?: boolean; message?: string; error?: string } | null, formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: 'Sila log masuk untuk meneruskan.' };
  }

  const aset_id = parseInt((formData.get('aset_id') as string) || '0', 10);
  const peminjam_nama = (formData.get('peminjam_nama') as string || '').trim();
  const unit_peminjam_id = parseInt((formData.get('unit_peminjam_id') as string) || '0', 10);
  const lokasi_destinasi = (formData.get('lokasi_destinasi') as string || '').trim();
  const tarikh_pinjam = (formData.get('tarikh_pinjam') as string || '').trim() || new Date().toISOString().split('T')[0];
  const tarikh_pulang_dijangka = (formData.get('tarikh_pulang_dijangka') as string || '').trim();
  const nota_pinjaman = (formData.get('nota_pinjaman') as string || '').trim();

  if (aset_id <= 0 || !peminjam_nama || (unit_peminjam_id <= 0 && !lokasi_destinasi) || !tarikh_pulang_dijangka) {
    return { error: 'Sila lengkapkan semua medan wajib termasuk unit peminjam atau lokasi destinasi aset.' };
  }

  try {
    const [chkRows] = await pool.query<RowDataPacket[]>(
      'SELECT aset_status, aset_kod_kewpa, unit_id_penempatan FROM tbl_aset WHERE aset_id = ?',
      [aset_id]
    );

    if (!chkRows || chkRows.length === 0) {
      return { error: 'Aset tidak ditemui.' };
    }

    const asset = chkRows[0];
    if (session.role === 'pic' && Number(asset.unit_id_penempatan) !== Number(session.unitId)) {
      return { error: 'Akses ditolak: Anda hanya dibenarkan merekodkan pinjaman bagi aset milik unit anda sahaja.' };
    }
    if (asset.aset_status !== 'Sedia') {
      return { error: `Aset ${asset.aset_kod_kewpa} berstatus '${asset.aset_status}' dan tidak boleh dipinjam pada masa ini.` };
    }

    const effectiveUnitId = unit_peminjam_id > 0 ? unit_peminjam_id : (Number(asset.unit_id_penempatan) || 1);
    const customDestination = unit_peminjam_id > 0 ? null : lokasi_destinasi;
    const hasDestColumn = await ensureLoanDestinationColumn();

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      if (hasDestColumn) {
        await conn.query<ResultSetHeader>(
          `INSERT INTO tbl_pinjaman 
           (aset_id, peminjam_nama, unit_peminjam_id, lokasi_destinasi, tarikh_pinjam, tarikh_pulang_dijangka, status, nota_pinjaman) 
           VALUES (?, ?, ?, ?, ?, ?, 'Aktif', ?)`,
          [aset_id, peminjam_nama, effectiveUnitId, customDestination, tarikh_pinjam, tarikh_pulang_dijangka, nota_pinjaman]
        );
      } else {
        const mergedNote = customDestination
          ? `[Destinasi: ${customDestination}]${nota_pinjaman ? ' ' + nota_pinjaman : ''}`
          : nota_pinjaman;
        await conn.query<ResultSetHeader>(
          `INSERT INTO tbl_pinjaman 
           (aset_id, peminjam_nama, unit_peminjam_id, tarikh_pinjam, tarikh_pulang_dijangka, status, nota_pinjaman) 
           VALUES (?, ?, ?, ?, ?, 'Aktif', ?)`,
          [aset_id, peminjam_nama, effectiveUnitId, tarikh_pinjam, tarikh_pulang_dijangka, mergedNote]
        );
      }

      await conn.query("UPDATE tbl_aset SET aset_status = 'Dipinjam' WHERE aset_id = ?", [aset_id]);
      await conn.commit();
    } catch (txErr) {
      await conn.rollback();
      throw txErr;
    } finally {
      conn.release();
    }

    revalidatePath('/admin/pinjaman-aset');
    revalidatePath('/pic/pinjaman-aset');
    revalidatePath('/admin/dashboard');
    revalidatePath('/pic/dashboard');
    revalidatePath('/carian-aset');
    revalidatePath('/kemaskini-aset');

    return { 
      success: true, 
      message: customDestination
        ? `Pinjaman aset ${asset.aset_kod_kewpa} kepada ${peminjam_nama} (Lokasi: ${customDestination}) berjaya direkodkan.`
        : `Pinjaman aset ${asset.aset_kod_kewpa} kepada ${peminjam_nama} berjaya direkodkan.` 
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
    if (session.role === 'pic') {
      const [loanChk] = await pool.query<RowDataPacket[]>(
        `SELECT p.pinjaman_id
         FROM tbl_pinjaman p
         JOIN tbl_aset a ON p.aset_id = a.aset_id
         WHERE p.pinjaman_id = ?
           AND (a.unit_id_penempatan = ? OR p.unit_peminjam_id = ?)
         LIMIT 1`,
        [pinjaman_id, session.unitId || 0, session.unitId || 0]
      );
      if (!loanChk || loanChk.length === 0) {
        return { error: 'Akses ditolak: Anda hanya dibenarkan mengesahkan pemulangan pinjaman yang melibatkan unit anda.' };
      }
    }

    const hasStatusCol = status_pulang === 'Rosak' ? await ensureDamageStatusColumn() : false;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        `UPDATE tbl_pinjaman 
         SET status = 'Selesai', tarikh_pulang_sebenar = CURDATE(), 
             nota_pinjaman = CONCAT(COALESCE(nota_pinjaman, ''), ' | Pemulangan: ', ?) 
         WHERE pinjaman_id = ?`,
        [catatan, pinjaman_id]
      );

      await conn.query('UPDATE tbl_aset SET aset_status = ? WHERE aset_id = ?', [status_pulang, aset_id]);

      if (status_pulang === 'Rosak') {
        const sebabRosak = `Kerosakan dikesan semasa pemulangan pinjaman: ${catatan || '-'}`.slice(0, 100);
        if (hasStatusCol) {
          await conn.query(
            `INSERT INTO tbl_history_kerosakan 
             (aset_id, tarikh_kerosakan, jenis_kerosakan, kos_baiki, tempoh_baikipulih, status_pembaikan, reported_by) 
             VALUES (?, CURDATE(), ?, 200.00, 7, 'Dalam Pembaikan', ?)`,
            [aset_id, sebabRosak, session.userId]
          );
        } else {
          await conn.query(
            `INSERT INTO tbl_history_kerosakan 
             (aset_id, tarikh_kerosakan, jenis_kerosakan, kos_baiki, tempoh_baikipulih, reported_by) 
             VALUES (?, CURDATE(), ?, 200.00, 7, ?)`,
            [aset_id, sebabRosak, session.userId]
          );
        }
      }

      await conn.commit();
    } catch (txErr) {
      await conn.rollback();
      throw txErr;
    } finally {
      conn.release();
    }

    revalidatePath('/admin/pinjaman-aset');
    revalidatePath('/pic/pinjaman-aset');
    revalidatePath('/admin/dashboard');
    revalidatePath('/pic/dashboard');
    revalidatePath('/carian-aset');
    revalidatePath('/kemaskini-aset');

    return { 
      success: true, 
      message: 'Aset telah berjaya dipulangkan dan rekod transaksi dikemaskini.' 
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat pangkalan data';
    return { error: 'Gagal memproses pemulangan: ' + msg };
  }
}
