# Sistem Pemantauan dan Penempatan Aset Jabatan Setiausaha Kerajaan Johor Berasaskan AI

Aplikasi web berpusat bagi pemantauan, pendaftaran (KEW.PA-2 & KEW.PA-3), transaksi pinjaman, pelupusan bersijil (KEW.PA-19), serta analitik dan ramalan perubahan lokasi aset merentasi 13 unit rasmi Bahagian Khidmat Pengurusan, Pejabat Setiausaha Kerajaan (SUK) Johor.

## Ciri Utama
- **Kawalan Akses Berasaskan Peranan (RBAC):** Pentadbir Sistem (Admin) dan 13 Pegawai PIC Unit dengan pengasingan data unit.
- **Pengurusan Inventori KEW.PA:** Pendaftaran aset dengan pengelasan automatik kategori Harta Modal (KEW.PA-2) dan Aset Bernilai Rendah (KEW.PA-3) serta penjanaan No. Siri Pendaftaran rasmi (`SUKJ/SUKP1/H/...` dan `/R/...`).
- **Pemantauan & Transaksi:** Carian berbilang kriteria, kemaskini status fizikal & sejarah kerosakan, pengurusan pinjaman/pemulangan antara unit, serta Sijil Pelupusan KEW.PA-19 sedia cetak.
- **Analitik & Ramalan Penempatan Aset:** Pemprosesan fail laporan pemeriksaan Excel/CSV menggunakan SheetJS (`xlsx`), pembersihan variasi ejaan lokasi, penjejakan kekerapan multi-laporan, serta ramalan perubahan lokasi berasaskan Random Forest dan Peramal Destinasi Empirical Bayes.

## Keperluan Persekitaran
- Node.js 20.x atau lebih baharu
- XAMPP (MySQL / MariaDB pada port `3306`)

## Cara Menjalankan Sistem
1. Import skema dan data pangkalan data `suk_asset_db` melalui phpMyAdmin (`database/suk_asset_db.sql`).
2. Salin `.env.example` kepada `.env.local` (tetapan lalai XAMPP: `DB_HOST=localhost`, `DB_USER=root`, `DB_PASSWORD=`, `DB_NAME=suk_asset_db`).
3. Pasang kebergantungan dan jalankan pelayan:
   ```bash
   npm install
   npm run dev
   ```
4. Buka `http://localhost:3000` pada pelayar web.

## Penilaian Model (5-Fold Stratified Cross-Validation)
```bash
npx tsx scripts/evaluate-placement-ml.ts
```
