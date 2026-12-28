export const dynamic = 'force-dynamic';

import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { 
  getKewpaReportItems, 
  getAllUnits, 
  getDistinctAssetYears, 
  getKewpaReportArchive,
  getAssets
} from '@/lib/data';
import AppLayout from '@/components/AppLayout';
import LaporanKewpaClient from './LaporanKewpaClient';

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function LaporanKewpaPage({ searchParams }: PageProps) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  // Only Admin is authorized to access official KEW.PA generator
  if (session.role !== 'admin') {
    redirect('/pic/dashboard');
  }

  const resolvedParams = await searchParams;
  const rawJenis = resolvedParams?.jenis as string | undefined;
  const jenis: 'KEW.PA-2' | 'KEW.PA-3' = rawJenis === 'KEW.PA-3' ? 'KEW.PA-3' : 'KEW.PA-2';
  const tahun = resolvedParams?.tahun ? Number(resolvedParams.tahun) : new Date().getFullYear();
  const unitId = resolvedParams?.unit_id ? Number(resolvedParams.unit_id) : 0;
  const rawAsetId = resolvedParams?.aset_id ? Number(resolvedParams.aset_id) : undefined;
  const initialAssetId = rawAsetId && !Number.isNaN(rawAsetId) ? rawAsetId : undefined;
  const rawTab = resolvedParams?.tab as string | undefined;
  const initialTab: 'borang' | 'senarai' =
    rawTab === 'senarai'
      ? 'senarai'
      : rawTab === 'borang' || initialAssetId
      ? 'borang'
      : rawJenis || resolvedParams?.tahun || resolvedParams?.unit_id
      ? 'senarai'
      : 'borang';

  const [items, units, availableYears, archiveRecords, allAssets] = await Promise.all([
    getKewpaReportItems({ jenis, tahun, unit_id: unitId }),
    getAllUnits(),
    getDistinctAssetYears(),
    getKewpaReportArchive(15),
    getAssets(),
  ]);

  return (
    <AppLayout allowedRole="admin">
      <LaporanKewpaClient
        jenis={jenis}
        tahun={tahun}
        unitId={unitId}
        items={items}
        allAssets={allAssets}
        initialAssetId={initialAssetId}
        initialTab={initialTab}
        units={units}
        availableYears={availableYears}
        archiveRecords={archiveRecords}
        currentUserNama={session.nama}
      />
    </AppLayout>
  );
}
