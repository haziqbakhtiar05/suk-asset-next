'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bell, Clock, Building, LogOut, ChevronDown, AlertTriangle } from 'lucide-react';
import type { SessionPayload } from '@/lib/auth';
import type { SmartAlert } from '@/lib/data';
import { logoutAction } from '@/app/actions/auth';

interface NavbarProps {
  user: SessionPayload;
  alerts: SmartAlert[];
}

export default function Navbar({ user, alerts }: NavbarProps) {
  const [showAlerts, setShowAlerts] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const alertCount = alerts.length;
  const unitLabel = user.role === 'admin' ? 'Ibu Pejabat SUK Johor' : user.unitNama || 'Unit PIC';

  return (
    <header className="no-print h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shadow-xs sticky top-0 z-30">
      {/* Left: Unit Indicator */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 text-xs font-medium">
          <Building className="w-3.5 h-3.5 text-[#002B7F]" />
          <span>{unitLabel}</span>
          {user.role === 'admin' ? (
            <span className="bg-blue-100 text-[#002B7F] px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold">
              BKP
            </span>
          ) : (
            user.unitKod && (
              <span className="bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded text-[10px] font-mono">
                {user.unitKod}
              </span>
            )
          )}
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">
        {/* Direct Link to Loan Monitor */}
        <Link
          href={user.role === 'admin' ? '/admin/pinjaman-aset' : '/pic/pinjaman-aset'}
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded-full text-slate-600 hover:text-[#002B7F] text-xs transition-colors"
        >
          <Clock className="w-3.5 h-3.5 text-[#002B7F]" />
          <span className="font-semibold text-[11px]">Pemantau Pinjaman</span>
        </Link>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowAlerts(!showAlerts);
              setShowUserMenu(false);
            }}
            className="relative p-2 rounded-full hover:bg-slate-100 text-slate-600 transition-colors focus:outline-hidden"
            title="Notifikasi Sistem"
          >
            <Bell className="w-5 h-5 text-slate-600" />
            {alertCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-rose-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                {alertCount}
              </span>
            )}
          </button>

          {showAlerts && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-bold text-slate-800">Amaran Sistem ({alertCount})</span>
                </div>
                <span className="text-[10px] text-slate-400">Peringatan Automatik</span>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {alerts.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    Tiada sebarang amaran aktif. Semua aset dalam keadaan terkawal.
                  </div>
                ) : (
                  alerts.slice(0, 6).map((alt) => (
                    <Link
                      key={alt.id}
                      href={
                        alt.type === 'overdue'
                          ? user.role === 'admin'
                            ? '/admin/pinjaman-aset'
                            : '/pic/pinjaman-aset'
                          : `/kemaskini-aset?id=${alt.aset_id}`
                      }
                      onClick={() => setShowAlerts(false)}
                      className="block p-3 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${alt.badge}`} />
                        <div>
                          <div className="text-xs font-bold text-slate-800">{alt.title}</div>
                          <div className="text-[11px] text-slate-500 leading-relaxed mt-0.5">{alt.message}</div>
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Badge */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowAlerts(false);
            }}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-full transition-colors text-left"
          >
            <div className="w-7 h-7 rounded-full bg-[#002B7F] text-white flex items-center justify-center font-bold text-xs uppercase shadow-xs">
              {user.nama ? user.nama.charAt(0) : 'P'}
            </div>
            <div className="hidden md:block">
              <div className="text-xs font-semibold text-slate-800 leading-tight max-w-[120px] truncate">
                {user.nama}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight">
                {user.role === 'admin' ? 'Pentadbir Utama' : 'Pegawai PIC Unit'}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-50">
              <div className="px-4 py-2 border-b border-slate-100">
                <div className="text-xs font-bold text-slate-800 truncate">{user.nama}</div>
                <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                <div className="mt-1">
                  <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                    user.role === 'admin' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {user.role === 'admin' ? 'Pentadbir Sistem' : 'Pegawai PIC'}
                  </span>
                </div>
              </div>

              <div className="p-1">
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-lg font-medium transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Keluar</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
