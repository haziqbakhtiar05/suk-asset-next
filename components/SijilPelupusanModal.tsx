'use client';

import React, { useEffect } from 'react';
import { X, Printer, FileCheck2 } from 'lucide-react';
import type { PelupusanRecord } from '@/lib/db';
import { formatTarikh, formatRM } from '@/lib/format';

interface SijilPelupusanModalProps {
  record: PelupusanRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function SijilPelupusanModal({
  record,
  isOpen,
  onClose,
}: SijilPelupusanModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !record) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 print:static print:bg-white print:p-0"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden print:max-h-none print:shadow-none print:border-0"
      >
        {/* Modal Controls (Pinned Always Visible, No Print) */}
        <div className="no-print shrink-0 bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h3 className="font-bold text-sm">Sijil Rasmi Pelupusan Aset Alih Kerajaan (KEW.PA-19)</h3>
              <p className="text-[11px] text-slate-400">Pematuhan Tatacara Pengurusan Aset Alih Kerajaan Negeri Johor</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-700 hover:bg-blue-600 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Sijil (PDF)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white rounded-lg text-xs font-bold transition-colors"
              aria-label="Tutup Sijil"
            >
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        {/* Official Printable Sheet (KEW.PA-19) - Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 space-y-6 text-slate-900 bg-white print:overflow-visible print:p-0">
          {/* Header Letterhead */}
          <div className="border-b-2 border-slate-900 pb-5 text-center relative">
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-3 text-left text-xs leading-snug">
                <img
                  src="/logosuk.jpg"
                  alt="Logo Rasmi SUK Johor"
                  className="w-16 h-16 object-contain shrink-0"
                />
                <div>
                  <span className="font-extrabold text-slate-900 text-sm tracking-wide">
                    KERAJAAN NEGERI JOHOR
                  </span>
                  <br />
                  <span className="text-slate-600 font-medium">
                    Pejabat Setiausaha Kerajaan Negeri Johor
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-block border-2 border-slate-900 px-3 py-1 text-xs font-black uppercase tracking-wider bg-slate-100 text-slate-900">
                  KEW.PA-19
                </span>
              </div>
            </div>

            <h2 className="text-lg sm:text-xl font-black uppercase tracking-wider text-slate-900 mt-2">
              SIJIL PELUPUSAN ASET ALIH KERAJAAN
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 font-medium">
              Tatacara Pengurusan Aset Alih Kerajaan (TPA) &bull; Bahagian Pengurusan Aset SUK Johor
            </p>

            <div className="mt-4 flex flex-wrap justify-between text-xs bg-slate-50 border border-slate-300 p-2.5 rounded-lg">
              <div>
                <span className="text-slate-500">No. Rujukan: </span>
                <strong className="font-mono text-blue-900">{record.no_rujukan}</strong>
              </div>
              <div>
                <span className="text-slate-500">Tarikh Pelupusan: </span>
                <strong className="text-slate-800">{formatTarikh(record.tarikh_pelupusan)}</strong>
              </div>
              <div>
                <span className="text-slate-500">Lokasi: </span>
                <strong className="text-slate-800">{record.lokasi_pelupusan || 'Ibu Pejabat SUK Johor'}</strong>
              </div>
            </div>
          </div>

          {/* Declaration Statement */}
          <div className="text-xs text-slate-700 leading-relaxed bg-amber-50/50 border border-amber-200/60 p-3 rounded-lg">
            <p>
              Merujuk kepada perakuan dan keputusan Lembaga Pemeriksa Pelupusan Aset Alih Kerajaan, diperakui bahawa aset alih yang dinyatakan di bawah telah dilupuskan mengikut kaedah yang diluluskan selaras dengan peraturan perbendaharaan yang berkuatkuasa.
            </p>
          </div>

          {/* Table of Disposed Asset Details */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-slate-900">
              <thead className="bg-slate-100 border-b border-slate-900 text-slate-900 font-bold">
                <tr>
                  <th className="py-2.5 px-3 border-r border-slate-900">Perkara / Medan</th>
                  <th className="py-2.5 px-3">Butiran Rasmi Aset</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-700 border-r border-slate-300 w-1/3 bg-slate-50/60">
                    No. Siri Pendaftaran
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-blue-900">
                    {record.aset_kod_kewpa}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-700 border-r border-slate-300 bg-slate-50/60">
                    Keterangan Aset (Nama Peralatan)
                  </td>
                  <td className="py-2.5 px-3 font-bold text-slate-900">
                    {record.aset_nama}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-700 border-r border-slate-300 bg-slate-50/60">
                    Kategori Aset (Format)
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="font-semibold text-slate-800">{record.aset_kategori}</span>
                    <span className="text-slate-500 ml-2">
                      ({record.aset_kategori === 'Harta Modal' ? 'KEW.PA-2' : 'KEW.PA-3'})
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-700 border-r border-slate-300 bg-slate-50/60">
                    Jenama / Model / No. Siri Pembuat
                  </td>
                  <td className="py-2.5 px-3 text-slate-800">
                    {record.aset_jenama || '-'} / {record.aset_model || '-'} (No. Siri: {record.aset_nosiri || '-'})
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-700 border-r border-slate-300 bg-slate-50/60">
                    Unit / Penempatan Terakhir
                  </td>
                  <td className="py-2.5 px-3 text-slate-800 font-medium">
                    {record.unit_penempatan || 'SUK Johor'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-700 border-r border-slate-300 bg-slate-50/60">
                    Tarikh Perolehan Asal
                  </td>
                  <td className="py-2.5 px-3 text-slate-800">
                    {formatTarikh(record.aset_tarikh_beli)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-700 border-r border-slate-300 bg-slate-50/60">
                    Harga Perolehan Asal (RM)
                  </td>
                  <td className="py-2.5 px-3 font-bold text-slate-900">
                    {formatRM(record.aset_harga_asal)}
                  </td>
                </tr>
                <tr className="bg-amber-50/40">
                  <td className="py-2.5 px-3 font-semibold text-amber-900 border-r border-slate-300">
                    Kaedah Pelupusan Diluluskan
                  </td>
                  <td className="py-2.5 px-3 font-bold text-amber-950">
                    {record.kaedah_pelupusan}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-700 border-r border-slate-300 bg-slate-50/60">
                    Sebab & Justifikasi Pelupusan
                  </td>
                  <td className="py-2.5 px-3 text-slate-800 italic">
                    {record.sebab_pelupusan}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-700 border-r border-slate-300 bg-slate-50/60">
                    Nilai Semasa / Nilai Sisa Terhasil
                  </td>
                  <td className="py-2.5 px-3 font-bold text-emerald-800">
                    {formatRM(record.nilai_semasa)}
                  </td>
                </tr>
                {record.catatan && (
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-slate-700 border-r border-slate-300 bg-slate-50/60">
                      Catatan Tambahan
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {record.catatan}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Signatures & Certification Block (3 Columns) */}
          <div className="grid grid-cols-3 gap-6 pt-8 mt-6 text-center border-t-2 border-slate-900 text-xs">
            <div>
              <p className="text-slate-500 mb-10 font-medium">Disediakan / Dilupuskan Oleh:</p>
              <div className="border-b border-dotted border-slate-900 w-4/5 mx-auto mb-2" />
              <p className="font-bold text-slate-900 uppercase">{record.pegawai_pelupus_nama || 'Pegawai Pelupus'}</p>
              <p className="text-slate-500 text-[11px]">Pegawai Aset / Pentadbir Sistem</p>
              <p className="text-slate-500 text-[11px]">Tarikh: {formatTarikh(record.tarikh_pelupusan)}</p>
            </div>

            <div>
              <p className="text-slate-500 mb-4 font-medium">Cop Rasmi Jabatan:</p>
              <div className="w-28 h-20 border-2 border-dashed border-slate-400 rounded-lg mx-auto flex items-center justify-center text-slate-400 text-[10px]">
                Cop Rasmi SUK Johor
              </div>
            </div>

            <div>
              <p className="text-slate-500 mb-10 font-medium">Disaksikan Oleh (Lembaga Pemeriksa):</p>
              <div className="border-b border-dotted border-slate-900 w-4/5 mx-auto mb-2" />
              <p className="font-bold text-slate-900 uppercase">
                1. {record.pegawai_saksi_1 || 'Pegawai Saksi 1'}
              </p>
              <div className="border-b border-dotted border-slate-900 w-4/5 mx-auto my-2" />
              <p className="font-bold text-slate-900 uppercase">
                2. {record.pegawai_saksi_2 || 'Pegawai Saksi 2'}
              </p>
              <p className="text-slate-500 text-[10px] mt-1">Saksi Pelupusan Aset Alih</p>
            </div>
          </div>

          <div className="text-center text-[10px] text-slate-400 pt-4 border-t border-slate-200">
            Sijil ini dijana secara digital melalui Sistem Pengurusan Aset Bersepadu (SPAB) Pejabat SUK Johor &bull; Tarikh Cetakan: {new Date().toLocaleDateString('ms-MY')}
          </div>
        </div>
      </div>
    </div>
  );
}
