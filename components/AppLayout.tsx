import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getSmartAlerts } from '@/lib/data';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

interface AppLayoutProps {
  children: React.ReactNode;
  allowedRole?: 'admin' | 'pic';
}

export default async function AppLayout({ children, allowedRole }: AppLayoutProps) {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  if (allowedRole && session.role !== allowedRole) {
    if (session.role === 'admin') {
      redirect('/admin/dashboard');
    } else {
      redirect('/pic/dashboard');
    }
  }

  const alerts = await getSmartAlerts(session.role === 'admin' ? null : session.unitId);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      <Sidebar user={session} />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar user={session} alerts={alerts} />
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
