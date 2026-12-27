"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  Users,
  Bolt,
  ShieldCheck,
  CheckCircle2,
  Building,
  X,
} from "lucide-react";
import { loginAction } from "@/app/actions/auth";
import type { UserRecord } from "@/lib/db";

interface LoginFormProps {
  accounts: UserRecord[];
}

export default function LoginForm({ accounts }: LoginFormProps) {
  const searchParams = useSearchParams();
  const isLogout = searchParams.get("logout") === "1";

  const [state, formAction, isPending] = useActionState(loginAction, null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const SHOW_DEMO_QUICK_LOGIN = false;
  const picAccounts = accounts.filter((a) => a.user_role === "pic");
  const picCount = picAccounts.length;
  const firstPicEmail = picAccounts[0]?.user_email || "pic.ukw@sukjohor.gov.my";

  const handleSelectAccount = (accEmail: string, accPass: string) => {
    setEmail(accEmail);
    setPassword(accPass);
    setShowModal(false);
  };

  return (
    <div>
      {/* Logout Notice */}
      {isLogout && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Anda telah berjaya log keluar dari sistem.</span>
        </div>
      )}

      {/* Error Notice */}
      {state?.error && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <form action={formAction} className="space-y-4">
        {/* Email Field */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Alamat Emel Rasmi
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contoh: admin@sukjohor.gov.my"
              required
              className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#002B7F] transition-all"
            />
          </div>
        </div>

        {/* Password Field */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Kata Laluan
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata laluan"
              required
              className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#002B7F] transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isPending}
          className="w-full py-2.5 px-4 bg-[#002B7F] hover:bg-[#001f5c] text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isPending ? (
            <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <LogIn className="w-4 h-4" />
          )}
          <span>{isPending ? "Mengesahkan..." : "Log Masuk Sistem"}</span>
        </button>
      </form>

      {/* Demo Accounts & Quick Testing Section (disembunyikan sementara untuk rakaman demo) */}
      {SHOW_DEMO_QUICK_LOGIN && (
        <div className="mt-6 pt-5 border-t border-dashed border-slate-200 bg-slate-50/80 p-4 rounded-xl border">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Bolt className="w-3.5 h-3.5 text-amber-500" />
            Pilihan Pantas Demonstrasi & Pengujian:
          </span>
          <span className="text-[10px] font-bold bg-blue-100 text-[#002B7F] px-2 py-0.5 rounded-full">
            1 Admin + {picCount} PIC
          </span>
        </div>

        {/* Quick Account Dropdown */}
        <select
          onChange={(e) => {
            const val = e.target.value;
            if (val) {
              const [selectedEmail, selectedPass] = val.split(":::");
              handleSelectAccount(selectedEmail, selectedPass);
            }
          }}
          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 font-medium mb-2.5 focus:outline-hidden focus:ring-1 focus:ring-[#002B7F]"
          defaultValue=""
        >
          <option value="">
            -- Pilih Akaun PIC (Unit 1 - {picCount}) atau Admin --
          </option>
          {accounts.map((acc) => {
            const isAdmin = acc.user_role === "admin";
            const pass = isAdmin ? "admin123" : "pic123";
            const label = isAdmin
              ? `Pentadbir Sistem (${acc.user_email})`
              : `Unit ${acc.unit_id}: ${acc.unit_nama} (${acc.user_nama})`;
            return (
              <option key={acc.user_id} value={`${acc.user_email}:::${pass}`}>
                {label}
              </option>
            );
          })}
        </select>

        {/* Fast Action Buttons */}
        <div className="grid grid-cols-2 gap-2 mb-2">
          <button
            type="button"
            onClick={() =>
              handleSelectAccount("admin@sukjohor.gov.my", "admin123")
            }
            className="p-2 bg-white hover:bg-blue-50/50 border border-blue-200 text-[#002B7F] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <span> Admin</span>
            <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-mono">
              admin123
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectAccount(firstPicEmail, "pic123")}
            className="p-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>PIC Unit 1</span>
            <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-mono">
              pic123
            </span>
          </button>
        </div>

        {/* Full Directory Modal Trigger Button */}
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs"
        >
          <Users className="w-3.5 h-3.5 text-amber-400" />
          <span>Papar Direktori Penuh Semua {picCount} PIC & Admin</span>
        </button>
      </div>
      )}

      <div className="mt-4 text-center">
        <span className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
          Portal Rasmi Kerajaan Negeri Johor &bull; Modul Bersepadu
        </span>
      </div>

      {/* Modal Direktori Lengkap Akaun */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="bg-[#002B7F] text-white p-4 px-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 rounded-lg">
                  <Users className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base">
                    Direktori Pengguna & Hak Capaian {picCount} PIC Unit SUK Johor
                  </h3>
                  <p className="text-[11px] text-blue-200">
                    1 Pentadbir Sistem (Admin) &bull; {picCount} Pegawai
                    Bertanggungjawab (PIC Unit)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1">
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl text-xs flex items-start gap-2">
                <Building className="w-4 h-4 text-[#002B7F] mt-0.5 shrink-0" />
                <div className="leading-relaxed">
                  <strong>Panduan Hak Akses:</strong> Admin mengawal selia
                  keseluruhan sistem termasuk pendaftaran aset, transaksi
                  pinjaman, dan laporan KEW.PA. Setiap PIC menguruskan aset dan
                  amaran kerosakan unit penempatan masing-masing.
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Bil</th>
                      <th className="py-2.5 px-3">Peranan & Unit</th>
                      <th className="py-2.5 px-3">Nama Pegawai</th>
                      <th className="py-2.5 px-3">Emel Rasmi</th>
                      <th className="py-2.5 px-3 text-center">Kata Laluan</th>
                      <th className="py-2.5 px-3 text-center">Aset</th>
                      <th className="py-2.5 px-3">Lokasi Pejabat</th>
                      <th className="py-2.5 px-3 text-center">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {accounts.map((acc, index) => {
                      const isAdmin = acc.user_role === "admin";
                      const pass = isAdmin ? "admin123" : "pic123";
                      return (
                        <tr
                          key={acc.user_id}
                          className={`hover:bg-slate-50/80 ${isAdmin ? "bg-amber-50/50" : ""}`}
                        >
                          <td className="py-2.5 px-3 font-semibold text-slate-500">
                            {index + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            {isAdmin ? (
                              <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-black">
                                Pentadbir Sistem
                              </span>
                            ) : (
                              <div>
                                <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-100 text-[#002B7F] font-bold">
                                  {acc.unit_kod}
                                </span>
                                <div className="font-semibold text-slate-800 text-[11px] mt-0.5">
                                  {acc.unit_nama}
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-slate-800">
                            {acc.user_nama}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">
                            {acc.user_email}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[10px] border border-slate-200">
                              {pass}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                              {isAdmin ? "Semua" : acc.total_aset}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                            {acc.unit_lokasi || "Ibu Pejabat"}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                handleSelectAccount(acc.user_email, pass)
                              }
                              className="px-2.5 py-1 bg-[#002B7F] hover:bg-[#001f5c] text-white rounded text-[11px] font-bold transition-colors shadow-xs"
                            >
                              Pilih
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-lg transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
