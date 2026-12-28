export const dynamic = 'force-dynamic';

import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getAssetById, getAllUnits, getAssets } from '@/lib/data';
import AppLayout from '@/components/AppLayout';
import KemaskiniForm from './KemaskiniForm';

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function KemaskiniAsetPage({ searchParams }: PageProps) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const resolvedParams = await searchParams;
  let targetId = Number(resolvedParams?.id || 0);

  const [units, allAssets] = await Promise.all([
    getAllUnits(),
    session.role === 'pic' && session.unitId
      ? getAssets({ pic_unit_id: session.unitId })
      : getAssets(),
  ]);

  // Pastikan PIC hanya boleh akses aset dalam unit sendiri atau aset yang dipinjam oleh unitnya
  if (session.role === 'pic') {
    const isAllowed = allAssets.some((a) => a.aset_id === targetId);
    if (!isAllowed) {
      targetId = allAssets.length > 0 ? allAssets[0].aset_id : 0;
    }
  } else if (!targetId || targetId <= 0) {
    if (allAssets.length > 0) {
      targetId = allAssets[0].aset_id;
    }
  }

  let asset: import('@/lib/db').AssetRecord | null = null;
  let damageHistory: import('@/lib/db').DamageHistoryRecord[] = [];
  let activeLoan: import('@/lib/db').LoanRecord | null = null;

  if (targetId > 0) {
    const res = await getAssetById(targetId);
    asset = res.asset;
    damageHistory = res.damageHistory;
    activeLoan = res.activeLoan;
  }

  return (
    <AppLayout>
      <KemaskiniForm
        key={`${asset?.aset_id || 0}-${damageHistory.length}-${asset?.aset_status || ''}`}
        asset={asset}
        damageHistory={damageHistory}
        activeLoan={activeLoan}
        units={units}
        allAssets={allAssets}
        userUnitId={session.unitId}
        userRole={session.role}
      />
    </AppLayout>
  );
}
