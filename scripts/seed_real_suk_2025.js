const path = require('path');
const fs = require('fs');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const XLSX = require('xlsx');

const REAL_UNITS = [
  {
    unit_kod: 'UKW',
    unit_nama: 'Unit Kewangan',
    unit_lokasi: 'Pej. SUK BKP (Unit Kewangan)',
    pic_nama: 'PIC Unit Kewangan',
    pic_email: 'pic.ukw@sukjohor.gov.my',
  },
  {
    unit_kod: 'UPT',
    unit_nama: 'Unit Pentadbiran',
    unit_lokasi: 'Pej. SUK BKP (Unit Pentadbiran)',
    pic_nama: 'PIC Unit Pentadbiran',
    pic_email: 'pic.upt@sukjohor.gov.my',
  },
  {
    unit_kod: 'UPBA',
    unit_nama: 'Unit Pengurusan Bangunan dan Aset',
    unit_lokasi: 'Pej. SUK BKP (UPBA)',
    pic_nama: 'PIC UPBA (Pengurusan Bangunan & Aset)',
    pic_email: 'pic.upba@sukjohor.gov.my',
  },
  {
    unit_kod: 'UKK',
    unit_nama: 'Unit Korporat dan Kualiti',
    unit_lokasi: 'Pej. SUK BKP (Unit Korporat dan Kualiti)',
    pic_nama: 'PIC Unit Korporat dan Kualiti',
    pic_email: 'pic.ukk@sukjohor.gov.my',
  },
  {
    unit_kod: 'UKBA',
    unit_nama: 'Unit Keselamatan dan Bencana Alam',
    unit_lokasi: 'Pej. SUK BKP (Unit Keselamatan dan Bencana Alam)',
    pic_nama: 'PIC Unit Keselamatan & Bencana Alam',
    pic_email: 'pic.ukba@sukjohor.gov.my',
  },
  {
    unit_kod: 'UDKP',
    unit_nama: 'Unit Dasar, Keurussetiaan dan Perolehan (ICT)',
    unit_lokasi: 'Pej. SUK BKP (Unit Dasar & ICT)',
    pic_nama: 'PIC Unit Dasar, Keurussetiaan & Perolehan (ICT)',
    pic_email: 'pic.udkp@sukjohor.gov.my',
  },
  {
    unit_kod: 'UIP',
    unit_nama: 'Unit Istiadat dan Protokol',
    unit_lokasi: 'Pej. SUK BKP (Unit Istiadat dan Protokol)',
    pic_nama: 'PIC Unit Istiadat dan Protokol',
    pic_email: 'pic.uip@sukjohor.gov.my',
  },
  {
    unit_kod: 'UUU',
    unit_nama: 'Unit Undang-Undang',
    unit_lokasi: 'Pej. SUK BKP (Unit Undang-Undang)',
    pic_nama: 'PIC Unit Undang-Undang',
    pic_email: 'pic.uuu@sukjohor.gov.my',
  },
  {
    unit_kod: 'UINT',
    unit_nama: 'Unit Integriti',
    unit_lokasi: 'Pej. SUK BKP (Unit Integriti)',
    pic_nama: 'PIC Unit Integriti',
    pic_email: 'pic.uint@sukjohor.gov.my',
  },
  {
    unit_kod: 'PSUK',
    unit_nama: 'Pejabat Setiausaha Kerajaan Johor',
    unit_lokasi: "Bangunan Dato' Jaafar Muhammad",
    pic_nama: 'PIC Pejabat Setiausaha Kerajaan Johor',
    pic_email: 'pic.psuk@sukjohor.gov.my',
  },
  {
    unit_kod: 'PTSUK',
    unit_nama: 'Pejabat Timbalan SUK',
    unit_lokasi: "Bangunan Dato' Jaafar Muhammad",
    pic_nama: 'PIC Pejabat Timbalan SUK',
    pic_email: 'pic.ptsuk@sukjohor.gov.my',
  },
  {
    unit_kod: 'KRSUK',
    unit_nama: 'Kediaman Rasmi Setiausaha Kerajaan Johor',
    unit_lokasi: "Kediaman Rasmi Dato' SS",
    pic_nama: 'PIC Kediaman Rasmi SUK Johor',
    pic_email: 'pic.krsuk@sukjohor.gov.my',
  },
  {
    unit_kod: 'SSI',
    unit_nama: 'Perbadanan Setiausaha Kerajaan Johor (SSI)',
    unit_lokasi: 'Pejabat SSI, Iskandar Puteri',
    pic_nama: 'PIC Perbadanan SUK Johor (SSI)',
    pic_email: 'pic.ssi@sukjohor.gov.my',
  },
];

function cleanText(val) {
  return String(val || '')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanAssetName(val) {
  return cleanText(val)
    .replace(/\bVaccum\b/gi, 'Vacuum')
    .replace(/\bVacum\b/gi, 'Vacuum')
    .replace(/\bKipan\b/gi, 'Kipas')
    .replace(/\bHadeld\b/gi, 'Handheld')
    .replace(/\bMenagerial\b/gi, 'Managerial')
    .replace(/\bPresidental\b/gi, 'Presidential');
}

function mapUnitKod(rekodRaw) {
  const s = cleanText(rekodRaw).toLowerCase();
  if (s.includes('kewangan')) return 'UKW';
  if (s.includes('pentadbiran')) return 'UPT';
  if (s.includes('upba') || s.includes('pengurusan bangunan')) return 'UPBA';
  if (s.includes('korporat') || s.includes('kualiti')) return 'UKK';
  if (s.includes('keselamatan') || s.includes('bencana')) return 'UKBA';
  if (s.includes('dasar') || s.includes('perolehan') || s.includes('ict')) return 'UDKP';
  if (s.includes('istiadat') || s.includes('protokol')) return 'UIP';
  if (s.includes('undang')) return 'UUU';
  if (s.includes('integriti')) return 'UINT';
  if (s.includes('timbalan')) return 'PTSUK';
  if (s.includes('kediaman rasmi')) return 'KRSUK';
  if (s.includes('perbadanan') || s.includes('ssi')) return 'SSI';
  if (s.includes('pejabat setiausaha kerajaan')) return 'PSUK';
  return 'UPT';
}

function parseRealCsv(csvPath) {
  const wb = XLSX.readFile(csvPath, { raw: false });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const assets = [];
  for (const row of matrix) {
    const noSiri = cleanText(row[1]);
    if (!noSiri || !/^SUKJ\//i.test(noSiri)) continue;

    const namaAset = cleanAssetName(row[2]) || 'Aset Alih SUK Johor';
    const lokasiRekod = cleanText(row[3]);
    const lokasiSebenar = cleanText(row[4]);

    const isHartaModal = /\/H\//i.test(noSiri);
    const kategori = isHartaModal ? 'Harta Modal' : 'Aset Bernilai Rendah';

    // Extract year from code e.g. SUKJ/SUKP1/R/24/20 -> 2024, else 2025
    const yearMatch = noSiri.match(/\/[HR]\/(\d{2})\//i);
    const year = yearMatch ? `20${yearMatch[1]}` : '2025';
    const tarikhBeli = `${year}-01-15`;

    const unitKod = mapUnitKod(lokasiRekod);
    const samaLokasi =
      lokasiRekod.toLowerCase().replace(/[^a-z0-9]/g, '') ===
      lokasiSebenar.toLowerCase().replace(/[^a-z0-9]/g, '');

    let nota = `Lokasi Sebenar: ${lokasiSebenar || lokasiRekod}`;
    if (!samaLokasi && lokasiSebenar) {
      nota += ` | Rekod Asal: ${lokasiRekod}`;
    }

    // Default estimated value adhering to KEW.PA threshold (0 can be updated once acquisition price is supplied)
    const harga = isHartaModal ? 2500.0 : 350.0;

    assets.push({
      aset_kod_kewpa: noSiri,
      aset_nama: namaAset,
      aset_kategori: kategori,
      aset_tarikh_beli: tarikhBeli,
      aset_harga: harga,
      aset_status: 'Sedia',
      unit_kod: unitKod,
      aset_nota: nota,
    });
  }
  return assets;
}

async function seed() {
  const csvPath = path.join(__dirname, 'data_real_suk_2025.csv');
  if (!fs.existsSync(csvPath)) {
    throw new Error('Fail data_real_suk_2025.csv tidak dijumpai!');
  }

  const assets = parseRealCsv(csvPath);
  console.log(`Berjaya ekstrak ${assets.length} aset sebenar daripada data_real_suk_2025.csv.`);

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'suk_asset_db',
  });

  console.log('Bersambung ke MySQL suk_asset_db...');

  try {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');

    // Clear old dummy records so only real SUK Johor 2025 data & units exist
    await conn.query('TRUNCATE TABLE tbl_pinjaman');
    await conn.query('TRUNCATE TABLE tbl_history_kerosakan');
    await conn.query('TRUNCATE TABLE tbl_aset');
    await conn.query('TRUNCATE TABLE tbl_pengguna');
    await conn.query('TRUNCATE TABLE tbl_unit');

    // 1. Insert 13 real SUK Johor units
    const unitIdByKod = {};
    for (const u of REAL_UNITS) {
      const [res] = await conn.query(
        'INSERT INTO tbl_unit (unit_kod, unit_nama, unit_lokasi) VALUES (?, ?, ?)',
        [u.unit_kod, u.unit_nama, u.unit_lokasi]
      );
      unitIdByKod[u.unit_kod] = res.insertId;
    }
    console.log(`Berjaya daftar ${REAL_UNITS.length} unit sebenar SUK Johor.`);

    // 2. Insert Admin + 13 PIC accounts (1 per real unit)
    const adminHash = await bcrypt.hash('admin123', 10);
    const picHash = await bcrypt.hash('pic123', 10);

    await conn.query(
      `INSERT INTO tbl_pengguna (user_nama, user_email, user_password, user_role, unit_id, user_status)
       VALUES (?, ?, ?, 'admin', ?, 'active')`,
      ['Pegawai Aset BKP (Admin)', 'admin@sukjohor.gov.my', adminHash, unitIdByKod['UPBA']]
    );

    for (const u of REAL_UNITS) {
      await conn.query(
        `INSERT INTO tbl_pengguna (user_nama, user_email, user_password, user_role, unit_id, user_status)
         VALUES (?, ?, ?, 'pic', ?, 'active')`,
        [u.pic_nama, u.pic_email, picHash, unitIdByKod[u.unit_kod]]
      );
    }
    console.log(`Berjaya daftar 1 akaun Admin & ${REAL_UNITS.length} akaun PIC Unit.`);

    // 3. Insert all 215 real assets
    let hmCount = 0;
    let abrCount = 0;
    for (const a of assets) {
      const unitId = unitIdByKod[a.unit_kod] || unitIdByKod['UPT'];
      await conn.query(
        `INSERT INTO tbl_aset
         (aset_kod_kewpa, aset_nama, aset_kategori, aset_jenama, aset_model, aset_nosiri, aset_tarikh_beli, aset_harga, aset_status, unit_id_penempatan, aset_nota)
         VALUES (?, ?, ?, '-', '-', '-', ?, ?, ?, ?, ?)`,
        [
          a.aset_kod_kewpa,
          a.aset_nama,
          a.aset_kategori,
          a.aset_tarikh_beli,
          a.aset_harga,
          a.aset_status,
          unitId,
          a.aset_nota,
        ]
      );
      if (a.aset_kategori === 'Harta Modal') hmCount++;
      else abrCount++;
    }

    console.log(`SELESAI! ${hmCount} Harta Modal + ${abrCount} Aset Bernilai Rendah = ${hmCount + abrCount} aset sebenar berjaya dimasukkan ke suk_asset_db.`);
  } finally {
    await conn.query('SET FOREIGN_KEY_CHECKS = 1').catch(() => {});
    await conn.end();
  }
}

seed().catch((err) => {
  console.error('Ralat seed data sebenar:', err);
  process.exit(1);
});
