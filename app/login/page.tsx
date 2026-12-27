import { redirect } from "next/navigation";
import { getSession, getAllAccounts } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  const session = await getSession();

  // If already logged in, redirect to respective dashboard
  if (session) {
    if (session.role === "admin") {
      redirect("/admin/dashboard");
    } else {
      redirect("/pic/dashboard");
    }
  }

  const accounts = await getAllAccounts();

  return (
    <div className="relative min-h-screen bg-[#00143D] flex items-center justify-center p-4 overflow-hidden">
      {/* Blurred Royal-Blue Tinted Full-Screen Building Backdrop */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-75 blur-[4px] scale-105"
        style={{ backgroundImage: "url('/bangunan-suk.jpg')" }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#001848]/65 via-[#002B7F]/50 to-[#001238]/75"
        aria-hidden="true"
      />

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-white/20">
        {/* Crisp Panoramic SUK Johor Building Hero Banner */}
        <div className="relative h-36 sm:h-40 w-full bg-[#001A4D] overflow-hidden">
          <img
            src="/bangunan-suk.jpg"
            alt="Bangunan Dato' Jaafar Muhammad, Pejabat SUK Johor"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#001A4D] via-[#001A4D]/20 to-transparent" />
        </div>

        {/* Official Crest & Title Header */}
        <div className="bg-gradient-to-r from-[#001A4D] to-[#002B7F] text-white px-7 pb-6 pt-1 text-center border-b-4 border-amber-400">
          <div className="relative z-10 -mt-11 w-20 h-20 bg-white rounded-full mx-auto mb-2.5 flex items-center justify-center shadow-lg ring-4 ring-[#001A4D] p-1.5 overflow-hidden">
            <img
              src="/logosuk.jpg"
              alt="Logo SUK Johor"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-xl font-bold tracking-wide">SUK JOHOR</h1>
          <div className="inline-block bg-white/10 text-amber-300 border border-amber-400/30 rounded-full px-3 py-1 text-xs font-semibold mt-1.5">
            Sistem Pengurusan Aset Bersepadu (SPAB)
          </div>
        </div>

        {/* Body with Interactive Login Form */}
        <div className="p-6 sm:p-8">
          <LoginForm accounts={accounts} />
        </div>
      </div>
    </div>
  );
}
