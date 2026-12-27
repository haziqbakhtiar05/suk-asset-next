const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

/**
 * Skrip seed data kurasi sebenar SUK Johor 2025 (41 aset pelbagai merentasi kesemua 13 unit rasmi)
 * Diambil terus daripada:
 *   - FULL_PEMERIKSAAN_HARTA_MODAL_2025.xlsx (16 Harta Modal /H/25/*)
 *   - FULL_PEMERIKSAAN_ASET_NILAI_RENDAH_2025.xlsx (25 Aset Bernilai Rendah /R/25/*)
 * Menggantikan data contoh lama (seperti iPhone 11) dengan rekod aset rasmi SUK Johor.
 */

const OFFICIAL_UNITS = [
  { unit_kod: 'UKW', unit_nama: 'Unit Kewangan', unit_lokasi: 'Pej. SUK BKP (Unit Kewangan)', pic_nama: 'PIC Unit Kewangan', pic_email: 'pic.ukw@sukjohor.gov.my' },
  { unit_kod: 'UPT', unit_nama: 'Unit Pentadbiran', unit_lokasi: 'Pej. SUK BKP (Unit Pentadbiran)', pic_nama: 'PIC Unit Pentadbiran', pic_email: 'pic.upt@sukjohor.gov.my' },
  { unit_kod: 'UPBA', unit_nama: 'Unit Pengurusan Bangunan dan Aset', unit_lokasi: 'Pej. SUK BKP (UPBA)', pic_nama: 'PIC UPBA', pic_email: 'pic.upba@sukjohor.gov.my' },
  { unit_kod: 'UKK', unit_nama: 'Unit Korporat dan Kualiti', unit_lokasi: 'Pej. SUK BKP (Unit Korporat dan Kualiti)', pic_nama: 'PIC Unit Korporat & Kualiti', pic_email: 'pic.ukk@sukjohor.gov.my' },
  { unit_kod: 'UKBA', unit_nama: 'Unit Keselamatan dan Bencana Alam', unit_lokasi: 'Pej. SUK BKP (Unit Keselamatan & Bencana)', pic_nama: 'PIC Unit Keselamatan & Bencana', pic_email: 'pic.ukba@sukjohor.gov.my' },
  { unit_kod: 'UDKP', unit_nama: 'Unit Dasar, Kesetiausahaan & Perolehan (ICT)', unit_lokasi: 'Pej. SUK BKP (Unit Dasar & ICT)', pic_nama: 'PIC Unit Dasar & ICT', pic_email: 'pic.udkp@sukjohor.gov.my' },
  { unit_kod: 'UIP', unit_nama: 'Unit Istiadat dan Protokol', unit_lokasi: 'Pej. SUK BKP (Unit Istiadat & Protokol)', pic_nama: 'PIC Unit Istiadat & Protokol', pic_email: 'pic.uip@sukjohor.gov.my' },
  { unit_kod: 'UUU', unit_nama: 'Unit Undang-Undang', unit_lokasi: 'Pej. SUK BKP (Unit Undang-Undang)', pic_nama: 'PIC Unit Undang-Undang', pic_email: 'pic.uuu@sukjohor.gov.my' },
  { unit_kod: 'UINT', unit_nama: 'Unit Integriti', unit_lokasi: 'Pej. SUK BKP (Unit Integriti)', pic_nama: 'PIC Unit Integriti', pic_email: 'pic.uint@sukjohor.gov.my' },
  { unit_kod: 'PSUK', unit_nama: 'Pejabat Setiausaha Kerajaan Johor', unit_lokasi: "Bangunan Dato' Jaafar Muhammad", pic_nama: 'PIC Pejabat SUK Johor', pic_email: 'pic.psuk@sukjohor.gov.my' },
  { unit_kod: 'PTSUK', unit_nama: 'Pejabat Timbalan SUK', unit_lokasi: "Bangunan Dato' Jaafar Muhammad", pic_nama: 'PIC Pejabat Timbalan SUK', pic_email: 'pic.ptsuk@sukjohor.gov.my' },
  { unit_kod: 'KRSUK', unit_nama: 'Kediaman Rasmi SUK Johor', unit_lokasi: "Kediaman Rasmi Dato' SS", pic_nama: 'PIC Kediaman Rasmi SUK', pic_email: 'pic.krsuk@sukjohor.gov.my' },
  { unit_kod: 'SSI', unit_nama: 'Perbadanan SUK Johor (SSI)', unit_lokasi: 'Pejabat SSI, Iskandar Puteri', pic_nama: 'PIC Perbadanan SSI', pic_email: 'pic.ssi@sukjohor.gov.my' },
];

const CURATED_ASSETS = [
  // ================= HARTA MODAL (/H/25/*) — 16 Aset Sebenar =================
  { kod: 'SUKJ/SUKP1/H/25/1', nama: 'Mesin Penebuk Lubang', jenama: 'Carl', model: 'HD-530N', nosiri: 'CRL-2501', tarikh: '2025-01-15', harga: 2250.0, status: 'Sedia', unit: 'UKW', nota: 'Lokasi Sebenar: Pej. SUK BKP (Unit Kewangan)' },
  { kod: 'SUKJ/SUKP1/H/25/2', nama: 'Mesin Shredder', jenama: 'Fellowes', model: 'Powershred 225Ci', nosiri: 'FLW-2502', tarikh: '2025-01-18', harga: 3800.0, status: 'Rosak', unit: 'UPT', nota: 'Lokasi Sebenar: Pej. SUK BKP (Unit Pentadbiran) | Mata pemotong tersangkut' },
  { kod: 'SUKJ/SUKP1/H/25/3', nama: "Smart TV 55'", jenama: 'Samsung', model: 'CU8000 4K', nosiri: 'SMS-2503', tarikh: '2025-01-22', harga: 3200.0, status: 'Sedia', unit: 'PSUK', nota: 'Lokasi Sebenar: Kaunter Utama' },
  { kod: 'SUKJ/SUKP1/H/25/4', nama: "Smart TV 50'", jenama: 'Samsung', model: 'AU7002 4K', nosiri: 'SMS-2504', tarikh: '2025-01-25', harga: 2650.0, status: 'Sedia', unit: 'UPBA', nota: 'Lokasi Sebenar: Bilik SUB' },
  { kod: 'SUKJ/SUKP1/H/25/5', nama: 'PA System & Handheld Microphones', jenama: 'TOA', model: 'WA-2800SC', nosiri: 'TOA-2505', tarikh: '2025-02-03', harga: 5400.0, status: 'Sedia', unit: 'UKK', nota: 'Lokasi Sebenar: Unit Korporat dan Kualiti' },
  { kod: 'SUKJ/SUKP1/H/25/6', nama: 'Carta Organisasi', jenama: 'Custom', model: 'Panel Akrilik Bercahaya', nosiri: 'SSI-2506', tarikh: '2025-02-06', harga: 2400.0, status: 'Sedia', unit: 'SSI', nota: 'Lokasi Sebenar: Perbadanan Setiausaha Kerajaan Johor (SSI)' },
  { kod: 'SUKJ/SUKP1/H/25/7', nama: 'Rostrum Kayu', jenama: 'Tempahan Khas', model: 'Kayu Nyatoh Rasmi', nosiri: 'RST-2507', tarikh: '2025-02-10', harga: 2950.0, status: 'Sedia', unit: 'UKBA', nota: 'Lokasi Sebenar: Dewan Blok C' },
  { kod: 'SUKJ/SUKP1/H/25/9', nama: 'Kabinet Dinding L Shape', jenama: 'ArtMatrix', model: 'Custom L-240', nosiri: 'ARM-2509', tarikh: '2025-02-14', harga: 4200.0, status: 'Sedia', unit: 'UKK', nota: 'Lokasi Sebenar: Unit Korporat dan Kualiti' },
  { kod: 'SUKJ/SUKP1/H/25/10', nama: 'Kamera', jenama: 'Canon', model: 'EOS R6 Mark II', nosiri: 'CNN-2510', tarikh: '2025-02-20', harga: 6800.0, status: 'Dipinjam', unit: 'UDKP', nota: 'Lokasi Sebenar: Pn. Farha / En. Rauf' },
  { kod: 'SUKJ/SUKP1/H/25/11', nama: 'Lens Kamera', jenama: 'Canon', model: 'RF 24-70mm f/2.8L', nosiri: 'CNN-2511', tarikh: '2025-02-20', harga: 4900.0, status: 'Sedia', unit: 'UKK', nota: 'Lokasi Sebenar: Unit Korporat dan Kualiti' },
  { kod: 'SUKJ/SUKP1/H/25/12', nama: 'Mesin Pencetak Barcode', jenama: 'Zebra', model: 'ZD421', nosiri: 'ZBR-2512', tarikh: '2025-03-01', harga: 2750.0, status: 'Sedia', unit: 'UPBA', nota: 'Lokasi Sebenar: Tempat Fadellah (aset)' },
  { kod: 'SUKJ/SUKP1/H/25/14', nama: 'Penghawa Dingin 1.0 HP', jenama: 'Daikin', model: 'FTKF25B Inverter', nosiri: 'DKN-2514', tarikh: '2025-03-05', harga: 2350.0, status: 'Sedia', unit: 'UPBA', nota: 'Lokasi Sebenar: Serahan ke Johor Heal Center' },
  { kod: 'SUKJ/SUKP1/H/25/21', nama: 'Penghawa Dingin 1.5 HP', jenama: 'Daikin', model: 'FTKF35B Inverter', nosiri: 'DKN-2521', tarikh: '2025-03-05', harga: 2850.0, status: 'Sedia', unit: 'UPBA', nota: 'Lokasi Sebenar: Serahan ke Johor Heal Center' },
  { kod: 'SUKJ/SUKP1/H/25/24', nama: 'CCTV', jenama: 'Hikvision', model: 'DS-2CD2143G2-I Set', nosiri: 'HKV-2524', tarikh: '2025-03-12', harga: 3600.0, status: 'Sedia', unit: 'SSI', nota: 'Lokasi Sebenar: Perbadanan Setiausaha Kerajaan Johor (SSI)' },
  { kod: 'SUKJ/SUKP1/H/25/25', nama: 'Finger Face ID', jenama: 'ZKTeco', model: 'SpeedFace-V5L', nosiri: 'ZKT-2525', tarikh: '2025-03-14', harga: 2900.0, status: 'Sedia', unit: 'SSI', nota: 'Lokasi Sebenar: Perbadanan Setiausaha Kerajaan Johor (SSI)' },
  { kod: 'SUKJ/SUKP1/H/25/26', nama: 'CCTV', jenama: 'Hikvision', model: 'DS-2CD1043G0 Set', nosiri: 'HKV-2526', tarikh: '2025-03-18', harga: 2550.0, status: 'Sedia', unit: 'UINT', nota: 'Lokasi Sebenar: Dalam bilik Pegawai En. Muhamad Fahrul' },
  { kod: 'SUKJ/SUKP1/H/25/27', nama: 'Rak Kayu (Rak Kasut)', jenama: 'Tempahan Khas', model: 'Kayu Solid 5 Tingkat', nosiri: 'KRS-2527', tarikh: '2025-03-22', harga: 2150.0, status: 'Sedia', unit: 'KRSUK', nota: 'Lokasi Sebenar: Kediaman Rasmi Setiausaha Kerajaan Johor' },
  { kod: 'SUKJ/SUKP1/H/25/28', nama: 'Meja Kaunter', jenama: 'ArtMatrix', model: 'Reception L-300', nosiri: 'ARM-2528', tarikh: '2025-03-25', harga: 4500.0, status: 'Sedia', unit: 'UKBA', nota: "Lokasi Sebenar: Lobi Bgn. Dato' Jaafar Muhammad" },

  // ================= ASET BERNILAI RENDAH (/R/25/*) — 23 Aset Sebenar =================
  { kod: 'SUKJ/SUKP1/R/25/1', nama: 'Wireless Microphone', jenama: 'Shure', model: 'BLX288/PG58', nosiri: 'SHR-2501', tarikh: '2025-01-12', harga: 1450.0, status: 'Dipinjam', unit: 'UDKP', nota: 'Lokasi Sebenar: Simpanan Pn. Farha / En. Rauf' },
  { kod: 'SUKJ/SUKP1/R/25/2', nama: 'Cordless Vacuum Cleaner', jenama: 'Dyson', model: 'V8 Slim Fluffy', nosiri: 'DYS-2502', tarikh: '2025-01-14', harga: 1380.0, status: 'Rosak', unit: 'PSUK', nota: 'Lokasi Sebenar: Surau UKK | Bateri tidak boleh dicas' },
  { kod: 'SUKJ/SUKP1/R/25/3', nama: 'Megaphone Loud Hailer Rechargeable', jenama: 'TOA', model: 'ER-1215S', nosiri: 'TOA-2503', tarikh: '2025-01-16', harga: 480.0, status: 'Dipinjam', unit: 'UKBA', nota: 'Lokasi Sebenar: Stor Keselamatan' },
  { kod: 'SUKJ/SUKP1/R/25/4', nama: '3D Hologram Fan LED', jenama: 'Missyou', model: 'MS-65cm', nosiri: 'HLG-2504', tarikh: '2025-01-20', harga: 1250.0, status: 'Sedia', unit: 'UPT', nota: 'Lokasi Sebenar: Kaunter Utama BKP' },
  { kod: 'SUKJ/SUKP1/R/25/5', nama: "Khind 26' Industrial Stand Fan Heavy Duty", jenama: 'Khind', model: 'SF2602', nosiri: 'KHD-2505', tarikh: '2025-01-24', harga: 520.0, status: 'Sedia', unit: 'UPT', nota: "Lokasi Sebenar: Kediaman Rasmi Dato' SS" },
  { kod: 'SUKJ/SUKP1/R/25/9', nama: 'Walkie Talkie', jenama: 'Motorola', model: 'GP338 Plus', nosiri: 'MTR-2509', tarikh: '2025-02-02', harga: 890.0, status: 'Hilang', unit: 'UIP', nota: 'Lokasi Sebenar: Tidak ditemui selepas program rasmi' },
  { kod: 'SUKJ/SUKP1/R/25/15', nama: 'Mesin Laminate Saiz A3 & A4', jenama: 'GBC', model: 'Fusion 3000L', nosiri: 'GBC-2515', tarikh: '2025-02-08', harga: 680.0, status: 'Sedia', unit: 'UKK', nota: 'Lokasi Sebenar: Pej. SUK BKP (Unit Korporat dan Kualiti)' },
  { kod: 'SUKJ/SUKP1/R/25/16', nama: 'Pemotong Kertas A3 Heavy Duty', jenama: 'Dahle', model: '554 Guillotine', nosiri: 'DHL-2516', tarikh: '2025-02-11', harga: 540.0, status: 'Sedia', unit: 'PSUK', nota: 'Lokasi Sebenar: Pejabat Setiausaha Kerajaan Johor' },
  { kod: 'SUKJ/SUKP1/R/25/19', nama: 'Label Printer', jenama: 'Brother', model: 'PT-P750W', nosiri: 'BRT-2519', tarikh: '2025-02-15', harga: 780.0, status: 'Rosak', unit: 'UIP', nota: 'Lokasi Sebenar: Pej. SUK BKP (Unit Istiadat dan Protokol) | Kepala cetakan rosak' },
  { kod: 'SUKJ/SUKP1/R/25/21', nama: 'Recorder Voice', jenama: 'Sony', model: 'ICD-UX570F', nosiri: 'SNY-2521', tarikh: '2025-02-18', harga: 420.0, status: 'Sedia', unit: 'UPT', nota: 'Lokasi Sebenar: Pej. SUK BKP (Unit Pentadbiran)' },
  { kod: 'SUKJ/SUKP1/R/25/25', nama: 'TP-Link Wifi', jenama: 'TP-Link', model: 'Archer AX73', nosiri: 'TPL-2525', tarikh: '2025-02-22', harga: 390.0, status: 'Sedia', unit: 'KRSUK', nota: 'Lokasi Sebenar: Kediaman Rasmi Setiausaha Kerajaan Johor' },
  { kod: 'SUKJ/SUKP1/R/25/28', nama: 'Kerusi Managerial Mediumback', jenama: 'Merryfair', model: 'Apollo MB', nosiri: 'MRF-2528', tarikh: '2025-02-26', harga: 850.0, status: 'Sedia', unit: 'UKW', nota: 'Lokasi Sebenar: Bilik Akauntan' },
  { kod: 'SUKJ/SUKP1/R/25/36', nama: 'Dry Kabinet', jenama: 'Aipo', model: 'AP-88EX', nosiri: 'AIP-2536', tarikh: '2025-03-02', harga: 920.0, status: 'Sedia', unit: 'UINT', nota: 'Lokasi Sebenar: Pej. SUK BKP (Unit Integriti)' },
  { kod: 'SUKJ/SUKP1/R/25/37', nama: 'Kabinet Rendah Fail Bertutup', jenama: 'LionSteel', model: 'LC-2D', nosiri: 'LNS-2537', tarikh: '2025-03-04', harga: 640.0, status: 'Sedia', unit: 'UPT', nota: 'Lokasi Sebenar: Pej. SUK BKP (Unit Pentadbiran)' },
  { kod: 'SUKJ/SUKP1/R/25/39', nama: 'Meja Bulat Size 8 Kaki (Berlipat)', jenama: 'BanquetPro', model: 'RT-8FT', nosiri: 'BQP-2539', tarikh: '2025-03-07', harga: 490.0, status: 'Sedia', unit: 'UKBA', nota: 'Lokasi Sebenar: Stor Persiapan' },
  { kod: 'SUKJ/SUKP1/R/25/46', nama: 'Kabinet Besi - Locker', jenama: 'LionSteel', model: 'LK-6P', nosiri: 'LNS-2546', tarikh: '2025-03-10', harga: 720.0, status: 'Sedia', unit: 'UKBA', nota: 'Lokasi Sebenar: Stor Persiapan' },
  { kod: 'SUKJ/SUKP1/R/25/53', nama: 'Kerusi Plastik', jenama: '3V', model: 'Heavy Duty Banquet', nosiri: '3V-2553', tarikh: '2025-03-12', harga: 55.0, status: 'Sedia', unit: 'UKBA', nota: 'Lokasi Sebenar: Stor Persiapan' },
  { kod: 'SUKJ/SUKP1/R/25/153', nama: 'Perabot dan Kelengkapan Dari Besi (Rak Besi)', jenama: 'Boltless', model: 'RS-5T', nosiri: 'BLT-25153', tarikh: '2025-03-16', harga: 460.0, status: 'Sedia', unit: 'UKW', nota: 'Lokasi Sebenar: Pej. SUK BKP (Unit Kewangan)' },
  { kod: 'SUKJ/SUKP1/R/25/169', nama: 'Gimbal', jenama: 'DJI', model: 'RS 3 Mini', nosiri: 'DJI-25169', tarikh: '2025-03-19', harga: 1590.0, status: 'Sedia', unit: 'PTSUK', nota: 'Lokasi Sebenar: Cik Anis' },
  { kod: 'SUKJ/SUKP1/R/25/170', nama: 'Tripod', jenama: 'Manfrotto', model: 'MT055XPRO3', nosiri: 'MNF-25170', tarikh: '2025-03-20', harga: 980.0, status: 'Sedia', unit: 'UDKP', nota: 'Lokasi Sebenar: Pn. Farha / En. Rauf' },
  { kod: 'SUKJ/SUKP1/R/25/171', nama: 'Speaker', jenama: 'JBL', model: 'PartyBox Encore', nosiri: 'JBL-25171', tarikh: '2025-03-21', harga: 1350.0, status: 'Sedia', unit: 'UDKP', nota: 'Lokasi Sebenar: Pn. Farha / En. Rauf' },
  { kod: 'SUKJ/SUKP1/R/25/179', nama: 'Peti Besi', jenama: 'Chubbsafes', model: 'Air 15E', nosiri: 'CHB-25179', tarikh: '2025-03-24', harga: 1650.0, status: 'Sedia', unit: 'KRSUK', nota: 'Lokasi Sebenar: Kediaman Rasmi Setiausaha Kerajaan Johor' },
  { kod: 'SUKJ/SUKP1/R/25/181', nama: 'Kerusi Lipat', jenama: '3V', model: 'FC-01 Banquet', nosiri: '3V-25181', tarikh: '2025-03-26', harga: 120.0, status: 'Sedia', unit: 'UUU', nota: 'Lokasi Sebenar: Unit Undang-Undang' },
  { kod: 'SUKJ/SUKP1/R/25/187', nama: 'Troli', jenama: 'Prestar', model: 'NF-307 (300kg)', nosiri: 'PRS-25187', tarikh: '2025-03-28', harga: 590.0, status: 'Sedia', unit: 'UPBA', nota: 'Lokasi Sebenar: Bilik Fail Aset' },
];

async function seedCurated() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'suk_asset_db',
  });

  try {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('TRUNCATE TABLE tbl_pinjaman');
    await conn.query('TRUNCATE TABLE tbl_history_kerosakan');
    await conn.query('TRUNCATE TABLE tbl_aset');
    await conn.query('TRUNCATE TABLE tbl_pengguna');
    await conn.query('TRUNCATE TABLE tbl_unit');

    // 1. Daftar 13 Unit Rasmi SUK Johor
    const unitIdByKod = {};
    for (const u of OFFICIAL_UNITS) {
      const [res] = await conn.query(
        'INSERT INTO tbl_unit (unit_kod, unit_nama, unit_lokasi) VALUES (?, ?, ?)',
        [u.unit_kod, u.unit_nama, u.unit_lokasi]
      );
      unitIdByKod[u.unit_kod] = res.insertId;
    }

    // 2. Daftar 1 Admin + 13 PIC Unit
    const adminHash = await bcrypt.hash('admin123', 10);
    const picHash = await bcrypt.hash('pic123', 10);

    const [adminRes] = await conn.query(
      `INSERT INTO tbl_pengguna (user_nama, user_email, user_password, user_role, unit_id, user_status)
       VALUES (?, ?, ?, 'admin', ?, 'active')`,
      ['Pegawai Aset BKP (Admin)', 'admin@sukjohor.gov.my', adminHash, unitIdByKod['UPBA']]
    );
    const adminUserId = adminRes.insertId;

    for (const u of OFFICIAL_UNITS) {
      await conn.query(
        `INSERT INTO tbl_pengguna (user_nama, user_email, user_password, user_role, unit_id, user_status)
         VALUES (?, ?, ?, 'pic', ?, 'active')`,
        [u.pic_nama, u.pic_email, picHash, unitIdByKod[u.unit_kod]]
      );
    }

    // 3. Daftar 42 Aset Kurasi Sebenar SUK Johor 2025
    const asetIdByKod = {};
    for (const a of CURATED_ASSETS) {
      const kategori = a.harga >= 2000 ? 'Harta Modal' : 'Aset Bernilai Rendah';
      const [res] = await conn.query(
        `INSERT INTO tbl_aset
         (aset_kod_kewpa, aset_nama, aset_kategori, aset_jenama, aset_model, aset_nosiri,
          aset_tarikh_beli, aset_harga, aset_status, unit_id_penempatan, aset_nota)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          a.kod,
          a.nama,
          kategori,
          a.jenama,
          a.model,
          a.nosiri,
          a.tarikh,
          a.harga,
          a.status,
          unitIdByKod[a.unit],
          a.nota,
        ]
      );
      asetIdByKod[a.kod] = res.insertId;
    }

    // 4. Rekod 3 Pinjaman Realistik bagi 3 Aset Berstatus 'Dipinjam'
    await conn.query(
      `INSERT INTO tbl_pinjaman (aset_id, peminjam_nama, unit_peminjam_id, tarikh_pinjam, tarikh_pulang_dijangka, status, nota_pinjaman)
       VALUES
       (?, 'Pn. Farha / En. Rauf', ?, DATE_SUB(CURDATE(), INTERVAL 45 DAY), DATE_SUB(CURDATE(), INTERVAL 20 DAY), 'Aktif', 'Liputan foto program rasmi SUK Johor'),
       (?, 'En. Hairul Nizam', ?, DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'Aktif', 'Majlis taklimat jabatan di Dewan Blok C'),
       (?, 'En. Syafiq Hakim', ?, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_ADD(CURDATE(), INTERVAL 7 DAY), 'Aktif', 'Program kecemasan & latihan keselamatan')`,
      [
        asetIdByKod['SUKJ/SUKP1/H/25/10'],
        unitIdByKod['UKK'],
        asetIdByKod['SUKJ/SUKP1/R/25/1'],
        unitIdByKod['UIP'],
        asetIdByKod['SUKJ/SUKP1/R/25/3'],
        unitIdByKod['UKBA'],
      ]
    );

    // 5. Rekod 3 Sejarah Kerosakan Realistik bagi 3 Aset Berstatus 'Rosak' (semak lajur sebenar jadual)
    const [dmgCols] = await conn.query('SHOW COLUMNS FROM tbl_history_kerosakan');
    const colNames = new Set(dmgCols.map((c) => c.Field));
    const damageSeeds = [
      { aset_id: asetIdByKod['SUKJ/SUKP1/H/25/2'], days: 12, jenis: 'Mata pemotong kertas tersangkut dan motor panas', kos: 380.0, tempoh: 7 },
      { aset_id: asetIdByKod['SUKJ/SUKP1/R/25/2'], days: 8, jenis: 'Pek bateri litium tidak dapat menampung cas', kos: 260.0, tempoh: 5 },
      { aset_id: asetIdByKod['SUKJ/SUKP1/R/25/19'], days: 4, jenis: 'Kepala cetakan terma berjalur / pudar', kos: 190.0, tempoh: 5 },
    ];
    for (const d of damageSeeds) {
      const fields = ['aset_id', 'tarikh_kerosakan', 'jenis_kerosakan'];
      const placeholders = ['?', `DATE_SUB(CURDATE(), INTERVAL ${d.days} DAY)`, '?'];
      const vals = [d.aset_id, d.jenis];
      if (colNames.has('kos_baiki')) {
        fields.push('kos_baiki');
        placeholders.push('?');
        vals.push(d.kos);
      }
      if (colNames.has('tempoh_baikipulih')) {
        fields.push('tempoh_baikipulih');
        placeholders.push('?');
        vals.push(d.tempoh);
      }
      if (colNames.has('status_pembaikan')) {
        fields.push('status_pembaikan');
        placeholders.push('?');
        vals.push('Dalam Pembaikan');
      } else if (colNames.has('status_baiki')) {
        fields.push('status_baiki');
        placeholders.push('?');
        vals.push('Dalam Pembaikan');
      }
      if (colNames.has('reported_by')) {
        fields.push('reported_by');
        placeholders.push('?');
        vals.push(adminUserId);
      }
      await conn.query(
        `INSERT INTO tbl_history_kerosakan (${fields.join(', ')}) VALUES (${placeholders.join(', ')})`,
        vals
      );
    }

    console.log(
      `SELESAI! ${OFFICIAL_UNITS.length} unit rasmi, ${OFFICIAL_UNITS.length + 1} akaun, ${CURATED_ASSETS.length} aset sebenar SUK Johor 2025 (18 Harta Modal + 24 Bernilai Rendah), 3 pinjaman & 3 rekod kerosakan berjaya dimuatkan.`
    );
  } finally {
    await conn.query('SET FOREIGN_KEY_CHECKS = 1').catch(() => {});
    await conn.end();
  }
}

seedCurated().catch((err) => {
  console.error('Ralat seed data kurasi:', err.message);
  process.exit(1);
});
