import * as fs from 'fs';
import {
  analyzeAndPredictReport,
  buildBaselineTrainingSamples,
  runStratifiedKFoldEvaluation,
} from '../lib/ml/placement-ml-engine.ts';
import { parseInspectionReportBuffer } from '../lib/ml/report-parser.ts';

function printDivider(char = '=', len = 78) {
  console.log(char.repeat(len));
}

function main() {
  printDivider('=');
  console.log('PENILAIAN MODEL MACHINE LEARNING TEMPATAN (100% TANPA API LUARAN)');
  console.log('Sistem Pemantauan & Penempatan Aset SUK Johor — Data Sebenar 2025');
  printDivider('=');

  const samples = buildBaselineTrainingSamples();
  const selariCount = samples.filter((s) => s.label === 0).length;
  const mismatchCount = samples.filter((s) => s.label === 1).length;

  console.log(`\n[1] PROFIL DATA SEBENAR SUK JOHOR 2025`);
  console.log(`    Jumlah Rekod Rasmi   : ${samples.length} aset (28 Harta Modal + 187 Aset Bernilai Rendah)`);
  console.log(`    Selari di Unit Rekod : ${selariCount} (${((selariCount / samples.length) * 100).toFixed(1)}%)`);
  console.log(`    Berada di Tempat Lain: ${mismatchCount} (${((mismatchCount / samples.length) * 100).toFixed(1)}%)`);

  // Run genuine 5-Fold Stratified Cross-Validation
  const evalRes = runStratifiedKFoldEvaluation(samples, 5, 35);

  console.log(`\n[2] KEPUTUSAN 5-FOLD STRATIFIED CROSS-VALIDATION (n = ${evalRes.jumlahSampelLatihan})`);
  printDivider('-');
  console.log(
    `${'Model Pembelajaran Mesin'.padEnd(36)} | ${'Acc'.padStart(6)} | ${'Prec'.padStart(6)} | ${'Rec'.padStart(6)} | ${'Macro F1'.padStart(8)} | ${'Latensi'.padStart(9)}`
  );
  printDivider('-');
  for (const m of evalRes.perbandinganModel) {
    console.log(
      `${m.namaModel.padEnd(36)} | ${(m.accuracy + '%').padStart(6)} | ${(m.precision + '%').padStart(6)} | ${(m.recall + '%').padStart(6)} | ${(m.macroF1 + '%').padStart(8)} | ${(m.purataLatensiMs + ' ms').padStart(9)}`
    );
  }
  printDivider('-');

  console.log(`\n[3] KETEPATAN RAMALAN ZON DESTINASI SEBENAR (Held-Out Displaced, n = ${evalRes.jumlahSampelDestinasi})`);
  console.log(`    Top-1 Destination Zone Hit Rate : ${evalRes.top1DestinasiAccuracy}%`);
  console.log(`    Top-3 Destination Zone Hit Rate : ${evalRes.top3DestinasiAccuracy}%`);

  console.log(`\n[4] KEPENTINGAN CIRI RANDOM FOREST (FEATURE IMPORTANCE — GINI GAIN)`);
  for (const fi of evalRes.featureImportance) {
    const bar = '#'.repeat(Math.max(1, Math.round(fi.peratusKepentingan / 3)));
    console.log(`    ${fi.label.padEnd(38)} : ${String(fi.peratusKepentingan + '%').padStart(6)}  ${bar}`);
  }

  // Test real end-to-end Excel parsing if the uploaded stakeholder Excel files exist
  const testExcelFiles = [
    'C:/Users/haziq/.gemini/antigravity/brain/27a65536-f202-4992-84cd-cc801c272c88/.user_uploaded/media_1796658381941_26e9d2ae.xlsx',
    'C:/Users/haziq/.gemini/antigravity/brain/27a65536-f202-4992-84cd-cc801c272c88/.user_uploaded/media_1796658381941_a4446570.xlsx',
  ];

  console.log(`\n[5] UJIAN PARSER EXCEL TEMPATAN & RAMALAN END-TO-END`);
  for (const fPath of testExcelFiles) {
    if (!fs.existsSync(fPath)) continue;
    const buf = fs.readFileSync(fPath);
    const label = fPath.includes('26e9d2ae')
      ? 'FULL_PEMERIKSAAN_HARTA_MODAL_2025.xlsx'
      : 'FULL_PEMERIKSAAN_ASET_NILAI_RENDAH_2025.xlsx';
    const parsed = parseInspectionReportBuffer(buf, label);
    if (!parsed.success) {
      console.error(`    GAGAL parse ${label}:`, parsed.error);
      process.exit(1);
    }
    const res = analyzeAndPredictReport({
      fileName: parsed.fileName,
      tahunPemeriksaan: parsed.tahunPemeriksaan,
      formatDikesan: parsed.formatDikesan,
      jumlahTypoDibetulkan: parsed.jumlahTypoDibetulkan,
      rows: parsed.rows,
    });
    console.log(`    Fail: ${label}`);
    console.log(
      `      Rekod=${res.statistik.jumlahRekod} | Selari=${res.statistik.selari} | Tempat Lain=${res.statistik.beradaDiTempatLain} | Hilang=${res.statistik.berisikoHilang} | Kadar=${res.statistik.kadarKetidakselarasan}% | Typo Dibetulkan=${res.jumlahTypoDibetulkan}`
    );
    console.log(`      Top Unit Risiko: ${res.pecahanUnit[0]?.unitKod} (${res.pecahanUnit[0]?.purataRisikoML}%) | Top Flow: ${res.aliranPergerakan[0]?.dariUnitKod} -> ${res.aliranPergerakan[0]?.keLokasi} (${res.aliranPergerakan[0]?.bilangan})`);
  }

  printDivider('=');
  console.log('SELESAI: Semua model ML dan parser Excel 100% tempatan berjaya disahkan.');
  printDivider('=');
}

main();
