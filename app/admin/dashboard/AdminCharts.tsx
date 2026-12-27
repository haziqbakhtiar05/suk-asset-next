'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LabelList,
} from 'recharts';

interface UnitChartItem {
  name: string;
  fullName: string;
  count: number;
}

interface StatusChartItem {
  name: string;
  value: number;
  color: string;
}

interface AdminChartsProps {
  unitData: UnitChartItem[];
  statusData: StatusChartItem[];
}

function UnitBarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: UnitChartItem; value: number }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-sky-50 border-2 border-sky-400 rounded-xl shadow-lg px-3.5 py-2.5 text-xs">
      <div className="font-bold text-slate-900">{item.fullName || item.name}</div>
      <div className="mt-1 font-extrabold text-[#002B7F] text-sm">
        Jumlah: {item.count} Aset
      </div>
    </div>
  );
}

function StatusPieTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: StatusChartItem }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-sky-50 border-2 border-sky-400 rounded-xl shadow-lg px-3.5 py-2.5 text-xs">
      <div className="flex items-center gap-1.5 font-bold text-slate-900">
        <span
          className="w-2.5 h-2.5 rounded-full inline-block"
          style={{ backgroundColor: item.color }}
        />
        <span>{item.name}</span>
      </div>
      <div className="mt-1 font-extrabold text-[#002B7F] text-sm">
        {item.value} Aset
      </div>
    </div>
  );
}

export default function AdminCharts({ unitData, statusData }: AdminChartsProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
      {/* Unit Asset Distribution Bar Chart */}
      <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Taburan Bilangan Aset Mengikut Unit</h3>
            <p className="text-[11px] text-slate-400">
              Statistik pemilikan aset di {unitData.length} unit pejabat SUK Johor
            </p>
          </div>
          <span className="text-[10px] font-semibold bg-blue-50 text-[#002B7F] px-2.5 py-1 rounded-full border border-blue-100">
            {unitData.length} Unit Pejabat
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={unitData} margin={{ top: 24, right: 12, left: -16, bottom: 28 }}>
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fill: '#475569' }}
                angle={-25}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
              <Tooltip content={<UnitBarTooltip />} cursor={{ fill: 'rgba(59, 130, 246, 0.08)' }} />
              <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]}>
                <LabelList
                  dataKey="count"
                  position="top"
                  style={{ fontSize: '11px', fontWeight: 700, fill: '#0f172a' }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Asset Status Doughnut Chart */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Pecahan Status Aset Semasa</h3>
          <p className="text-[11px] text-slate-400">Nisbah ketersediaan aset dalam sistem</p>
        </div>

        <div className="h-56 w-full flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusData}
                innerRadius={50}
                outerRadius={75}
                paddingAngle={4}
                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<StatusPieTooltip />} />
              <Legend
                verticalAlign="bottom"
                height={36}
                iconType="circle"
                wrapperStyle={{ fontSize: '11px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
