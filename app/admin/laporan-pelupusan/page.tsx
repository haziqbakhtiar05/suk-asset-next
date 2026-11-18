export const dynamic = 'force-dynamic';

import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { 
  getPelupusanRecords, 
  getPelupusanStats, 
  getDistinctPelupusanYears 
} from '@/lib/data';
import AppLayout from '@/components/AppLayout';
import LaporanPelupusanClient from './LaporanPelupusanClient';

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function LaporanPelupusanPage({ searchParams }: PageProps) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  // Admin access required
  if (session.role !== 'admin') {
    redirect('/pic/dashboard');
  }

  const resolvedParams = await searchParams;
  const tahun = resolvedParams?.tahun ? Number(resolvedParams.tahun) : 0;
  const kaedah = (resolvedParams?.kaedah as string) || 'Semua';
  const q = (resolvedParams?.q as string) || '';

  const [records, stats, availableYears] = await Promise.all([
    getPelupusanRecords({ tahun: tahun > 0 ? tahun : undefined, kaedah, q }),
    getPelupusanStats(),
    getDistinctPelupusanYears(),
  ]);

  return (
    <AppLayout allowedRole="admin">
      <LaporanPelupusanClient
        records={records}
        stats={stats}
        availableYears={availableYears}
        currentYear={tahun}
        currentKaedah={kaedah}
        currentQ={q}
      />
    </AppLayout>
  );
}
