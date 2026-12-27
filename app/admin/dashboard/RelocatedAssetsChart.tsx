'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from 'recharts';
import type { FrequentlyRelocatedAsset } from '@/lib/data';
import { ArrowRight } from 'lucide-react';

interface RelocatedAssetsChartProps {
  items: FrequentlyRelocatedAsset[];
}

function truncateLabel(text: string, maxLen = 22): string {
  return text.length > maxLen ? text.slice(0, maxLen - 1) + '…' : text;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: FrequentlyRelocatedAsset & { labelPendek: string } }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-sky-50 border-2 border-sky-400 rounded-xl shadow-lg p-3 text-xs max-w-xs">
      <div className="font-bold text-slate-900 mb-1">{item.namaAset}</div>
      <div className="space-y-1 text-slate-700">
        <div>
          Berubah lokasi:{' '}
          <strong className="text-[#002B7F]">
            {item.jumlahBeralih} / {item.jumlahKeseluruhan} unit ({item.kadarBeralih}%)
          </strong>
        </div>
        <div className="pt-1 border-t border-sky-200 text-[11px]">
          Aliran utama:{' '}
          <strong className="font-mono text-[#002B7F]">{item.unitDominanKod}</strong> &rarr;{' '}
          <strong className="text-slate-900">{item.lokasiDominan}</strong>
        </div>
        <div className="text-[10px] text-slate-500">
          {item.kategori} &bull; {item.zonDestinasi}
        </div>
      </div>
    </div>
  );
}

export default function RelocatedAssetsChart({ items }: RelocatedAssetsChartProps) {
  if (!items || items.length === 0) {
    return (
      <div className="p-8 text-center text-slate-400 text-xs">
        Tiada rekod aset beralih lokasi dikesan. Semua penempatan selari.
      </div>
    );
  }

  const topItems = items.slice(0, 8).map((it) => ({
    ...it,
    labelPendek: truncateLabel(it.namaAset, 23),
  }));

  const topHighlights = items.slice(0, 3);

  return (
    <div className="p-4 space-y-3">
      <div className="text-[11px] text-slate-500">
        Senarai 8 jenis aset yang paling kerap berpindah daripada lokasi asal mengikut rekod pemeriksaan.
      </div>

      {/* Horizontal Bar Chart */}
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={topItems}
            layout="vertical"
            margin={{ top: 4, right: 56, left: 6, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
            <XAxis
              type="number"
              domain={[0, 'auto']}
              tick={{ fontSize: 10, fill: '#64748b' }}
            />
            <YAxis
              type="category"
              dataKey="labelPendek"
              width={145}
              tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 600 }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(59, 130, 246, 0.08)' }} />
            <Bar
              dataKey="jumlahBeralih"
              fill="#2563eb"
              radius={[0, 6, 6, 0]}
              barSize={18}
              minPointSize={10}
            >
              <LabelList
                dataKey="jumlahBeralih"
                position="right"
                formatter={(val: unknown) => `${val} unit`}
                style={{ fontSize: '10px', fontWeight: 700, fill: '#0f172a' }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Compact Top-3 Movement Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
        {topHighlights.map((h) => (
          <div
            key={h.namaAset}
            className="bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-2"
          >
            <div className="text-[11px] font-bold text-slate-800 truncate" title={h.namaAset}>
              {h.namaAset}
            </div>
            <div className="text-[10px] text-slate-600 flex items-center gap-1 mt-0.5 truncate">
              <span className="font-mono font-bold text-[#002B7F] shrink-0">{h.unitDominanKod}</span>
              <ArrowRight className="w-2.5 h-2.5 text-slate-400 shrink-0" />
              <span className="truncate font-medium" title={h.lokasiDominan}>
                {h.lokasiDominan}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
