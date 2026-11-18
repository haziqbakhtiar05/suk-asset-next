const mysql = require('mysql2/promise');

async function setup() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    database: 'suk_asset_db'
  });

  await conn.query(`
    CREATE TABLE IF NOT EXISTS tbl_import_ai_log (
      import_id INT(11) NOT NULL AUTO_INCREMENT,
      nama_fail VARCHAR(255) NOT NULL,
      jenis_data VARCHAR(50) NOT NULL,
      jumlah_rekod INT(11) NOT NULL DEFAULT 0,
      rekod_berjaya INT(11) NOT NULL DEFAULT 0,
      jumlah_nilai DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      ringkasan_ai TEXT NOT NULL,
      mod_analisis VARCHAR(50) NOT NULL DEFAULT 'Gemini AI',
      imported_by INT(11) DEFAULT NULL,
      imported_by_nama VARCHAR(150) DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (import_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);

  console.log('Created tbl_import_ai_log successfully!');
  await conn.end();
}

setup().catch(err => {
  console.error(err);
  process.exit(1);
});
