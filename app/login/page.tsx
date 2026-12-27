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
    <div className="min-h-screen bg-gradient-to-br from-[#001848] via-[#002B7F] to-[#001238] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#001A4D] to-[#002B7F] text-white p-7 text-center border-b-4 border-amber-400">
          <div className="w-20 h-20 bg-white rounded-full mx-auto mb-3 flex items-center justify-center shadow-lg p-1.5 overflow-hidden">
            <img
              src="/logosuk.jpg"
              alt="Logo SUK Johor"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-xl font-bold tracking-wide">SUK JOHOR</h1>
          <div className="inline-block bg-white/10 text-amber-300 border border-amber-400/30 rounded-full px-3 py-1 text-xs font-semibold mt-2">
            Sistem Pengurusan Aset Bersepadu (SPAB)
          </div>
        </div>

        {/* Body with Interactive Login Form & Demo Selector */}
        <div className="p-6 sm:p-8">
          <LoginForm accounts={accounts} />
        </div>
      </div>
    </div>
  );
}
