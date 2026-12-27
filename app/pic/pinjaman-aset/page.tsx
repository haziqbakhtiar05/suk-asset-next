export const dynamic = 'force-dynamic';

import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getActiveLoans, getCompletedLoans, getAvailableAssets, getAllUnits } from '@/lib/data';
import AppLayout from '@/components/AppLayout';
import PinjamanClient from '@/app/admin/pinjaman-aset/PinjamanClient';

export default async function PicPinjamanAsetPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const unitId = session.unitId || 1;

  // Skop ketat: hanya pinjaman melibatkan unit ini & aset sedia milik unit ini
  const [activeLoans, completedLoans, availableAssets, units] = await Promise.all([
    getActiveLoans(unitId),
    getCompletedLoans(25, unitId),
    getAvailableAssets(unitId),
    getAllUnits(),
  ]);

  return (
    <AppLayout allowedRole="pic">
      <PinjamanClient
        activeLoans={activeLoans}
        completedLoans={completedLoans}
        availableAssets={availableAssets}
        units={units}
      />
    </AppLayout>
  );
}
