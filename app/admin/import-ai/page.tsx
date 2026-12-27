import { redirect } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import { getSession } from '@/lib/auth';
import { getInspectionReportBatches, getSavedRepeatOffenders } from '@/lib/data';
import ImportAiClient from './ImportAiClient';

export const dynamic = 'force-dynamic';

export default async function ImportAiPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }
  if (session.role !== 'admin') {
    redirect('/pic/dashboard');
  }

  const [reportBatches, repeatOffenders] = await Promise.all([
    getInspectionReportBatches(15),
    getSavedRepeatOffenders(10),
  ]);

  return (
    <AppLayout allowedRole="admin">
      <ImportAiClient
        initialBatches={reportBatches}
        initialRepeatOffenders={repeatOffenders}
      />
    </AppLayout>
  );
}
