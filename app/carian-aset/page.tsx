export const dynamic = 'force-dynamic';

import { redirect } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import { getSession } from '@/lib/auth';
import { getAssets, getAllUnits } from '@/lib/data';
import CarianAsetClient from './CarianAsetClient';

interface CarianAsetPageProps {
  searchParams: Promise<{
    q?: string;
    kategori?: string;
    status?: string;
    unit_id?: string;
  }>;
}

export default async function CarianAsetPage({ searchParams }: CarianAsetPageProps) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const params = await searchParams;
  const isAdmin = session.role === 'admin';
  const userUnitId = session.unitId;

  const [assets, units] = await Promise.all([
    getAssets(isAdmin ? {} : { pic_unit_id: userUnitId || 1 }),
    getAllUnits(),
  ]);

  return (
    <AppLayout>
      <CarianAsetClient
        assets={assets}
        units={units}
        isAdmin={isAdmin}
        userUnitId={userUnitId}
        userUnitKod={session.unitKod}
        userUnitNama={session.unitNama}
        initialQ={params.q || ''}
        initialKategori={params.kategori || ''}
        initialStatus={params.status || ''}
        initialUnitId={isAdmin && params.unit_id ? params.unit_id : ''}
      />
    </AppLayout>
  );
}
