const mysql = require('mysql2/promise');

async function seed() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    database: 'suk_asset_db'
  });

  await conn.query(`
    INSERT INTO tbl_pelupusan 
    (aset_id, no_rujukan, aset_kod_kewpa, aset_nama, aset_kategori, aset_jenama, aset_model, 
     aset_nosiri, aset_tarikh_beli, aset_harga_asal, unit_penempatan, kaedah_pelupusan, 
     sebab_pelupusan, nilai_semasa, tarikh_pelupusan, lokasi_pelupusan, pegawai_pelupus_id, 
     pegawai_pelupus_nama, pegawai_saksi_1, pegawai_saksi_2, catatan, tindakan_inventori) 
    VALUES (
      999,
      'SUK/PELUPUSAN/2026/KEWPA-099-2021',
      'KEWPA-099-2021',
      'Pencetak Laser Monokrom HP LaserJet Pro',
      'Aset Bernilai Rendah',
      'Hewlett-Packard',
      'M404dn',
      'HP-SN-449102',
      '2021-03-15',
      1450.00,
      'Unit Pentadbiran Am',
      'Musnah / Buang',
      'Rosak teruk pada unit fuser dan roller pembakar; kos alat ganti melebihi nilai semasa aset.',
      50.00,
      '2026-11-05',
      'Pusat Pelupusan & Kitar Semula SUK Johor',
      1,
      'Pentadbir Utama',
      'En. Khairul Azman (Penolong Pegawai Tadbir)',
      'Pn. Noraini Binti Sidek (Pegawai Audit Dalaman)',
      'Diluluskan sebulat suara dalam Mesyuarat Jawatankuasa Pengurusan Aset Kerajaan (JKPAK) Bil. 4/2026.',
      'Dilupuskan'
    )
  `);

  console.log('Sample disposal record inserted successfully!');
  await conn.end();
}

seed().catch(err => {
  console.error('Error seeding disposal:', err);
  process.exit(1);
});
