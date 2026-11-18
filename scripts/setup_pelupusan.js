const mysql = require('mysql2/promise');

async function setup() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    database: 'suk_asset_db'
  });

  console.log('Connected to MySQL...');

  // 1. Alter aset_status to include Dilupuskan
  await conn.query(`
    ALTER TABLE tbl_aset 
    MODIFY COLUMN aset_status ENUM('Sedia','Rosak','Hilang','Dipinjam','Dilupuskan') DEFAULT 'Sedia'
  `);
  console.log('Altered tbl_aset.aset_status to include Dilupuskan');

  // 2. Create tbl_pelupusan
  await conn.query(`
    CREATE TABLE IF NOT EXISTS tbl_pelupusan (
      pelupusan_id INT(11) NOT NULL AUTO_INCREMENT,
      aset_id INT(11) DEFAULT NULL,
      no_rujukan VARCHAR(100) NOT NULL,
      aset_kod_kewpa VARCHAR(50) NOT NULL,
      aset_nama VARCHAR(200) NOT NULL,
      aset_kategori VARCHAR(50) NOT NULL,
      aset_jenama VARCHAR(100) DEFAULT NULL,
      aset_model VARCHAR(100) DEFAULT NULL,
      aset_nosiri VARCHAR(100) DEFAULT NULL,
      aset_tarikh_beli DATE DEFAULT NULL,
      aset_harga_asal DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      unit_penempatan VARCHAR(150) DEFAULT NULL,
      kaedah_pelupusan VARCHAR(100) NOT NULL,
      sebab_pelupusan TEXT NOT NULL,
      nilai_semasa DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      tarikh_pelupusan DATE NOT NULL,
      lokasi_pelupusan VARCHAR(200) DEFAULT 'Ibu Pejabat SUK Johor',
      pegawai_pelupus_id INT(11) DEFAULT NULL,
      pegawai_pelupus_nama VARCHAR(150) NOT NULL,
      pegawai_saksi_1 VARCHAR(150) DEFAULT 'Pegawai Pemeriksa 1',
      pegawai_saksi_2 VARCHAR(150) DEFAULT 'Pegawai Pemeriksa 2',
      catatan TEXT DEFAULT NULL,
      tindakan_inventori ENUM('Dilupuskan', 'Dipadam') DEFAULT 'Dilupuskan',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (pelupusan_id),
      KEY (aset_kod_kewpa),
      KEY (tarikh_pelupusan)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);
  console.log('Created tbl_pelupusan table successfully!');

  const [tables] = await conn.query('SHOW TABLES');
  console.log('Current tables in suk_asset_db:', tables);

  await conn.end();
}

setup().catch(err => {
  console.error('Error in setup:', err);
  process.exit(1);
});
