export const dynamic = 'force-dynamic';

import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getActiveLoans, getCompletedLoans, getAvailableAssets, getAllUnits } from '@/lib/data';
import AppLayout from '@/components/AppLayout';
import PinjamanClient from './PinjamanClient';

interface PinjamanAsetPageProps {
  searchParams: Promise<{ aset_id?: string }>;
}

export default async function PinjamanAsetPage({ searchParams }: PinjamanAsetPageProps) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const params = await searchParams;
  const initialAssetId = params?.aset_id || '';

  // Fetch data in parallel
  const [activeLoans, completedLoans, availableAssets, units] = await Promise.all([
    getActiveLoans(),
    getCompletedLoans(25),
    getAvailableAssets(),
    getAllUnits(),
  ]);

  return (
    <AppLayout allowedRole="admin">
      <PinjamanClient
        activeLoans={activeLoans}
        completedLoans={completedLoans}
        availableAssets={availableAssets}
        units={units}
        initialAssetId={initialAssetId}
      />
    </AppLayout>
  );
}
