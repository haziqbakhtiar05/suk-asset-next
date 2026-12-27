const mysql = require('mysql2/promise');

/**
 * Skrip selamat (non-destructive) untuk menukar semua kod lama 'KEWPA-XXX-YYYY'
 * dalam tbl_aset dan tbl_pelupusan kepada format rasmi SUK Johor:
 *   SUKJ/SUKP1/H/YY/N (Harta Modal >= RM2,000)
 *   SUKJ/SUKP1/R/YY/N (Aset Bernilai Rendah < RM2,000)
 * Tiada rekod aset, pinjaman atau kerosakan dipadam.
 */
async function migrate() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'suk_asset_db',
  });

  try {
    const [rows] = await conn.query(
      `SELECT aset_id, aset_kod_kewpa, aset_kategori, aset_harga, aset_tarikh_beli
       FROM tbl_aset
       ORDER BY aset_id ASC`
    );

    const existingCodes = new Set(rows.map((r) => String(r.aset_kod_kewpa)));
    let updatedAssets = 0;

    for (const row of rows) {
      const oldCode = String(row.aset_kod_kewpa || '').trim();
      if (/^SUKJ\//i.test(oldCode)) continue; // Sudah format rasmi SUKJ

      const harga = Number(row.aset_harga || 0);
      const isHartaModal = harga >= 2000;
      const typeChar = isHartaModal ? 'H' : 'R';
      const newKategori = isHartaModal ? 'Harta Modal' : 'Aset Bernilai Rendah';

      // Ekstrak tahun & nombor siri daripada KEWPA-021-2026 atau tarikh beli
      const match = oldCode.match(/KEWPA-(\d+)-(\d{4})/i);
      const seqNum = match ? parseInt(match[1], 10) : Number(row.aset_id);
      let shortYear = '25';
      if (match) {
        shortYear = match[2].slice(-2);
      } else if (row.aset_tarikh_beli) {
        const yr = String(row.aset_tarikh_beli).slice(0, 4);
        if (/^\d{4}$/.test(yr)) shortYear = yr.slice(-2);
      }

      let candidate = `SUKJ/SUKP1/${typeChar}/${shortYear}/${seqNum}`;
      let bump = seqNum;
      while (existingCodes.has(candidate)) {
        bump++;
        candidate = `SUKJ/SUKP1/${typeChar}/${shortYear}/${bump}`;
      }

      existingCodes.delete(oldCode);
      existingCodes.add(candidate);

      await conn.query(
        `UPDATE tbl_aset
         SET aset_kod_kewpa = ?, aset_kategori = ?
         WHERE aset_id = ?`,
        [candidate, newKategori, row.aset_id]
      );

      // Kemas kini juga jika wujud dalam tbl_pelupusan
      try {
        await conn.query(
          `UPDATE tbl_pelupusan
           SET aset_kod_kewpa = ?, aset_kategori = ?
           WHERE aset_kod_kewpa = ?`,
          [candidate, newKategori, oldCode]
        );
      } catch {
        // tbl_pelupusan mungkin belum wujud
      }

      console.log(`  [OK] ${oldCode} -> ${candidate} (${newKategori}, RM${harga.toFixed(2)})`);
      updatedAssets++;
    }

    console.log(`\nSELESAI: ${updatedAssets} rekod telah ditukar ke format rasmi SUKJ/SUKP1/...`);
  } finally {
    await conn.end();
  }
}

migrate().catch((err) => {
  console.error('Ralat migrasi kod:', err.message);
  process.exit(1);
});
