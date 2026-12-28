'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';
import pool, { ensureDamageStatusColumn } from '@/lib/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export async function createAssetAction(prevState: { success?: boolean; message?: string; error?: string } | null, formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { error: 'Hanya pentadbir sistem (Admin) dibenarkan mendaftar aset baharu.' };
  }

  const kod_kewpa = (formData.get('aset_kod_kewpa') as string || '').trim();
  const nama = (formData.get('aset_nama') as string || '').trim();
  const jenama = (formData.get('aset_jenama') as string || '').trim();
  const model = (formData.get('aset_model') as string || '').trim();
  const nosiri = (formData.get('aset_nosiri') as string || '').trim();
  const tarikh_beli = (formData.get('aset_tarikh_beli') as string || '').trim() || new Date().toISOString().split('T')[0];
  const harga = parseFloat((formData.get('aset_harga') as string) || '0');
  const unit_id = parseInt((formData.get('unit_id_penempatan') as string) || '1', 10);
  const status = (formData.get('aset_status') as string || 'Sedia').trim();
  const nota = (formData.get('aset_nota') as string || '').trim();

  // Pengesanan mutlak kategori mengikut peraturan KEW.PA berasaskan harga perolehan
  const kategori = harga >= 2000.00 ? 'Harta Modal' : 'Aset Bernilai Rendah';

  if (!kod_kewpa || !nama || harga <= 0) {
    return { error: 'Sila lengkapkan No. Siri Pendaftaran, Nama Aset, dan Harga Perolehan yang sah.' };
  }

  try {
    // Semak kod unik
    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT aset_id FROM tbl_aset WHERE aset_kod_kewpa = ?',
      [kod_kewpa]
    );

    if (existing && existing.length > 0) {
      return { error: `No. Siri Pendaftaran '${kod_kewpa}' telah didaftarkan dalam sistem. Sila gunakan no. siri unik.` };
    }

    await pool.query<ResultSetHeader>(
      `INSERT INTO tbl_aset 
       (aset_kod_kewpa, aset_nama, aset_kategori, aset_jenama, aset_model, aset_nosiri, aset_tarikh_beli, aset_harga, aset_status, unit_id_penempatan, aset_nota) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [kod_kewpa, nama, kategori, jenama, model, nosiri, tarikh_beli, harga, status, unit_id, nota]
    );

    revalidatePath('/admin/dashboard');
    revalidatePath('/carian-aset');
    return { 
      success: true, 
      message: `Aset ${kod_kewpa} (${nama}) berjaya didaftarkan sebagai ${kategori}!` 
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat pangkalan data';
    return { error: 'Gagal mendaftar aset: ' + msg };
  }
}

export async function updateAssetStatusAction(prevState: { success?: boolean; message?: string; error?: string } | null, formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: 'Sesi anda telah tamat. Sila log masuk semula.' };
  }

  const aset_id = parseInt((formData.get('aset_id') as string) || '0', 10);
  const status_baru = (formData.get('aset_status') as string || 'Sedia').trim();
  const unit_id = parseInt((formData.get('unit_id_penempatan') as string) || '0', 10);
  const nota = (formData.get('aset_nota') as string || '').trim();

  // Kerosakan details jika status = Rosak
  const jenis_kerosakan = (formData.get('jenis_kerosakan') as string || '').trim();
  const kos_baiki = parseFloat((formData.get('kos_baiki') as string) || '0');
  const tempoh_baiki = parseInt((formData.get('tempoh_baikipulih') as string) || '7', 10);
  const tarikh_kerosakan = (formData.get('tarikh_kerosakan') as string || '').trim() || new Date().toISOString().split('T')[0];

  if (aset_id <= 0) {
    return { error: 'ID Aset tidak sah.' };
  }

  try {
    // Kawalan akses RBAC: PIC hanya boleh mengemaskini aset milik unit sendiri atau aset yang dipinjam oleh unitnya
    if (session.role === 'pic') {
      const [allowedRows] = await pool.query<RowDataPacket[]>(
        `SELECT a.aset_id
         FROM tbl_aset a
         WHERE a.aset_id = ?
           AND (
             a.unit_id_penempatan = ?
             OR EXISTS (
               SELECT 1 FROM tbl_pinjaman p
               WHERE p.aset_id = a.aset_id
                 AND p.status = 'Aktif'
                 AND p.unit_peminjam_id = ?
             )
           )
         LIMIT 1`,
        [aset_id, session.unitId || 0, session.unitId || 0]
      );
      if (!allowedRows || allowedRows.length === 0) {
        return { error: 'Akses ditolak: Anda hanya dibenarkan mengemaskini aset di bawah unit anda sahaja.' };
      }
    }

    const perincianRosak = (jenis_kerosakan || 'Kerosakan dilaporkan melalui modul kemaskini aset.').slice(0, 100);
    const cleanNota = nota === '-' ? '' : nota;
    const notaSimpan =
      status_baru === 'Rosak'
        ? cleanNota
          ? cleanNota.toLowerCase().includes(perincianRosak.toLowerCase())
            ? cleanNota
            : `Punca Kerosakan: ${perincianRosak} | ${cleanNota}`
          : `Punca Kerosakan: ${perincianRosak}`
        : cleanNota;

    if (session.role === 'admin' && unit_id > 0) {
      await pool.query(
        `UPDATE tbl_aset 
         SET aset_status = ?, unit_id_penempatan = ?, aset_nota = ?, updated_at = NOW() 
         WHERE aset_id = ?`,
        [status_baru, unit_id, notaSimpan, aset_id]
      );
    } else {
      await pool.query(
        `UPDATE tbl_aset 
         SET aset_status = ?, aset_nota = ?, updated_at = NOW() 
         WHERE aset_id = ?`,
        [status_baru, notaSimpan, aset_id]
      );
    }

    // Jika status bertukar keluar daripada 'Dipinjam', tutup pinjaman aktif berkaitan supaya data segerak
    if (status_baru !== 'Dipinjam') {
      await pool.query(
        `UPDATE tbl_pinjaman
         SET status = 'Selesai', tarikh_pulang_sebenar = CURDATE()
         WHERE aset_id = ? AND status = 'Aktif'`,
        [aset_id]
      );
    }

    // Jika ditukar kepada 'Rosak', log ke tbl_history_kerosakan
    if (status_baru === 'Rosak') {
      const hasStatusCol = await ensureDamageStatusColumn();
      if (hasStatusCol) {
        await pool.query(
          `INSERT INTO tbl_history_kerosakan 
           (aset_id, tarikh_kerosakan, jenis_kerosakan, kos_baiki, tempoh_baikipulih, status_pembaikan, reported_by) 
           VALUES (?, ?, ?, ?, ?, 'Dalam Pembaikan', ?)`,
          [aset_id, tarikh_kerosakan, perincianRosak, kos_baiki, tempoh_baiki, session.userId]
        );
      } else {
        await pool.query(
          `INSERT INTO tbl_history_kerosakan 
           (aset_id, tarikh_kerosakan, jenis_kerosakan, kos_baiki, tempoh_baikipulih, reported_by) 
           VALUES (?, ?, ?, ?, ?, ?)`,
          [aset_id, tarikh_kerosakan, perincianRosak, kos_baiki, tempoh_baiki, session.userId]
        );
      }
    }

    revalidatePath('/admin/dashboard');
    revalidatePath('/admin/pinjaman-aset');
    revalidatePath('/pic/dashboard');
    revalidatePath('/pic/pinjaman-aset');
    revalidatePath('/carian-aset');
    revalidatePath('/kemaskini-aset');
    revalidatePath(`/kemaskini-aset?id=${aset_id}`);

    return { 
      success: true, 
      message: `Status aset berjaya dikemaskini kepada: ${status_baru}.` 
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat pangkalan data';
    return { error: 'Gagal mengemaskini aset: ' + msg };
  }
}

export async function deleteAssetAction(assetId: number): Promise<{ success: boolean; message?: string; error?: string }> {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Hanya pentadbir utama yang dibenarkan memadam aset.' };
  }

  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT aset_kod_kewpa, aset_nama, aset_status FROM tbl_aset WHERE aset_id = ?',
      [assetId]
    );

    if (!rows || rows.length === 0) {
      return { success: false, error: 'Aset tidak ditemui.' };
    }

    const asset = rows[0];
    if (asset.aset_status === 'Dipinjam') {
      return { 
        success: false, 
        error: `Aset ${asset.aset_kod_kewpa} tidak boleh dipadam kerana masih dalam status Dipinjam. Sila selesaikan pemulangan terlebih dahulu.` 
      };
    }

    await pool.query('DELETE FROM tbl_aset WHERE aset_id = ?', [assetId]);

    revalidatePath('/admin/dashboard');
    revalidatePath('/carian-aset');

    return { 
      success: true, 
      message: `Aset ${asset.aset_kod_kewpa} (${asset.aset_nama}) telah berjaya dipadamkan.` 
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Ralat pangkalan data';
    return { success: false, error: 'Ralat memadam aset: ' + msg };
  }
}
