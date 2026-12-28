'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  PlusCircle, 
  Search, 
  Edit3, 
  ArrowLeftRight, 
  FileText, 
  FileCheck2,
  BarChart3,
  LogOut, 
  Building2, 
  ShieldCheck 
} from 'lucide-react';
import { logoutAction } from '@/app/actions/auth';
import type { SessionPayload } from '@/lib/auth';

interface SidebarProps {
  user: SessionPayload;
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const isAdmin = user.role === 'admin';

  const menuItems = isAdmin
    ? [
        { label: 'Dashboard Admin', href: '/admin/dashboard', icon: LayoutDashboard },
        { label: 'Pendaftaran Aset', href: '/admin/daftar-aset', icon: PlusCircle },
        { label: 'Carian & Direktori', href: '/carian-aset', icon: Search },
        { label: 'Kemaskini Status', href: '/kemaskini-aset', icon: Edit3 },
        { label: 'Transaksi Pinjaman', href: '/admin/pinjaman-aset', icon: ArrowLeftRight },
        { label: 'Laporan KEW.PA', href: '/admin/laporan-kewpa', icon: FileText },
        { label: 'Laporan Pelupusan', href: '/admin/laporan-pelupusan', icon: FileCheck2 },
        { label: 'Analitik & Ramalan', href: '/admin/import-ai', icon: BarChart3 },
      ]
    : [
        { label: 'Dashboard Unit PIC', href: '/pic/dashboard', icon: LayoutDashboard },
        { label: 'Carian & Direktori', href: '/carian-aset', icon: Search },
        { label: 'Kemaskini Status', href: '/kemaskini-aset', icon: Edit3 },
        { label: 'Rekod Pinjaman', href: '/pic/pinjaman-aset', icon: ArrowLeftRight },
      ];

  return (
    <aside className="no-print w-64 bg-slate-900 text-white flex flex-col shrink-0 min-h-screen border-r border-slate-800 transition-all duration-300">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800 bg-slate-950/40 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-[#002B7F] flex items-center justify-center text-amber-400 font-bold shadow-md shadow-blue-950">
          <Building2 className="w-5 h-5 text-amber-300" />
        </div>
        <div>
          <h1 className="font-bold text-sm tracking-wide text-white uppercase leading-tight">SUK JOHOR</h1>
          <p className="text-[11px] text-slate-400 font-medium">Pengurusan Aset (SPAB)</p>
        </div>
      </div>

      {/* Role / Unit Badge */}
      <div className="px-4 py-3 bg-slate-800/40 border-b border-slate-800/60">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${isAdmin ? 'bg-amber-400' : 'bg-emerald-400'}`} />
          <span className="text-xs font-semibold text-slate-200">
            {isAdmin ? 'Pentadbir Sistem' : user.unitNama || 'Pegawai PIC'}
          </span>
        </div>
        {isAdmin ? (
          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
            BKP &bull; Semua 13 Unit
          </div>
        ) : (
          user.unitKod && (
            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
              Kod Unit: {user.unitKod}
            </div>
          )
        )}
      </div>

      {/* Nav Menu */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">
          Menu Pengurusan
        </div>

        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-[#002B7F] text-white shadow-sm font-semibold'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-300' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Footer / Logout */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/30">
        <form action={logoutAction}>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-950/40 hover:text-rose-200 rounded-lg transition-colors border border-rose-900/30"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Keluar</span>
          </button>
        </form>

        <div className="mt-3 flex items-center justify-between text-[10px] text-slate-500 px-1">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            <span>SPAB SUK Johor</span>
          </span>
          <span className="text-emerald-400 font-medium flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
            Aktif
          </span>
        </div>
      </div>
    </aside>
  );
}
