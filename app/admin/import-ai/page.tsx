import { redirect } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import { getSession } from '@/lib/auth';
import { getImportAiLogs } from '@/lib/data';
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

  const logs = await getImportAiLogs(10);

  return (
    <AppLayout allowedRole="admin">
      <ImportAiClient logs={logs} />
    </AppLayout>
  );
}
