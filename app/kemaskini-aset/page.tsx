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
    getAssets(),
  ]);

  // If no ID is provided, auto-select appropriate asset
  if (!targetId || targetId <= 0) {
    if (session.role === 'pic' && session.unitId) {
      const myAsset = allAssets.find((a) => a.unit_id_penempatan === session.unitId);
      if (myAsset) {
        targetId = myAsset.aset_id;
      }
    }
    if (!targetId && allAssets.length > 0) {
      targetId = allAssets[0].aset_id;
    }
  }

  let asset: import('@/lib/db').AssetRecord | null = null;
  let damageHistory: import('@/lib/db').DamageHistoryRecord[] = [];

  if (targetId > 0) {
    const res = await getAssetById(targetId);
    asset = res.asset;
    damageHistory = res.damageHistory;
  }

  return (
    <AppLayout>
      <KemaskiniForm
        asset={asset}
        damageHistory={damageHistory}
        units={units}
        allAssets={allAssets}
        userUnitId={session.unitId}
        userRole={session.role}
      />
    </AppLayout>
  );
}
