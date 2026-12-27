import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

const sqlPath = path.resolve(
  process.cwd(),
  'Haziq Bakhtiar Bin Mohd Ashadi_AI240012_BIT',
  '2_AI240012_Sistem Pemantauan dan Penempatan Aset Jabatan Setiausaha Kerajaan Johor Berasaskan AI',
  'database',
  'suk_asset_db.sql'
);

const host = process.env.DB_HOST;
const port = parseInt(process.env.DB_PORT || '3306', 10);
const user = process.env.DB_USER;
const password = process.env.DB_PASSWORD;
const database = process.env.DB_NAME;

if (!host || !user || !database) {
  console.error('Sila tetapkan pemboleh ubah persekitaran: DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL=true');
  process.exit(1);
}

const rawSql = fs.readFileSync(sqlPath, 'utf8');
// Strip CREATE DATABASE and USE statements and normalize year(4) for MySQL 8.4 compatibility
const cleanedSql = rawSql
  .replace(/^\s*CREATE\s+DATABASE\b[^;]*;\s*$/gim, '')
  .replace(/^\s*USE\s+`?[^`;]+`?\s*;\s*$/gim, '')
  .replace(/\byear\(\d+\)/gi, 'year');

const conn = await mysql.createConnection({
  host,
  port,
  user,
  password,
  database,
  multipleStatements: true,
  ssl: process.env.DB_SSL === 'false' ? undefined : { minVersion: 'TLSv1.2', rejectUnauthorized: false },
});

try {
  console.log(`Menyambung ke ${host}:${port}/${database}...`);
  await conn.query(cleanedSql);
  const [tables] = await conn.query('SHOW TABLES');
  const [[assetCount]] = await conn.query('SELECT COUNT(*) AS total FROM tbl_aset');
  const [[userCount]] = await conn.query('SELECT COUNT(*) AS total FROM tbl_pengguna');
  const [[unitCount]] = await conn.query('SELECT COUNT(*) AS total FROM tbl_unit');
  console.log(`Berjaya import! Jadual: ${tables.length}, Unit: ${unitCount.total}, Pengguna: ${userCount.total}, Aset: ${assetCount.total}`);
} finally {
  await conn.end();
}
