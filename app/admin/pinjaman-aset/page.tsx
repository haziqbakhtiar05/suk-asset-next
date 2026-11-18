export const dynamic = 'force-dynamic';

import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getActiveLoans, getCompletedLoans, getAvailableAssets, getAllUnits } from '@/lib/data';
import AppLayout from '@/components/AppLayout';
import PinjamanClient from './PinjamanClient';

export default async function PinjamanAsetPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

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
      />
    </AppLayout>
  );
}
