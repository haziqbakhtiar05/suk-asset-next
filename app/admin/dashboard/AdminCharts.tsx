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
  Legend 
} from 'recharts';

interface AdminChartsProps {
  unitData: { name: string; fullName: string; count: number }[];
  statusData: { name: string; value: number; color: string }[];
}

export default function AdminCharts({ unitData, statusData }: AdminChartsProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
      {/* Unit Asset Distribution Bar Chart */}
      <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Taburan Bilangan Aset Mengikut Unit</h3>
            <p className="text-[11px] text-slate-400">Statistik pemilikan aset di 12 unit pejabat SUK Johor</p>
          </div>
          <span className="text-[10px] font-semibold bg-blue-50 text-[#002B7F] px-2.5 py-1 rounded-full border border-blue-100">
            12 Unit Pejabat
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={unitData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
              <XAxis 
                dataKey="name" 
                tick={{ fontSize: 10, fill: '#64748b' }} 
                angle={-25} 
                textAnchor="end" 
                interval={0} 
              />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
              <Tooltip 
                formatter={(val) => [`${val} Aset`, 'Jumlah']} 
                labelFormatter={(label) => `Unit: ${label}`}
                contentStyle={{ backgroundColor: '#1e293b', color: '#fff', borderRadius: '8px', fontSize: '11px', border: 'none' }}
              />
              <Bar dataKey="count" fill="#002B7F" radius={[4, 4, 0, 0]} />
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
              <Tooltip 
                formatter={(val) => [`${val} Unit`, 'Status']}
                contentStyle={{ backgroundColor: '#1e293b', color: '#fff', borderRadius: '8px', fontSize: '11px', border: 'none' }}
              />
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
