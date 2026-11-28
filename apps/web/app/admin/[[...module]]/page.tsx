import { notFound } from 'next/navigation';
import { AdminRouter } from '@/components/admin/admin-router';
import { isAdminModule } from '@/components/admin/admin-metadata';

export default async function AdminPage({ params }: { params: Promise<{ module?: string[] }> }) {
  const { module = [] } = await params;
  const current = module[0] ?? 'dashboard';
  if (module.length > 1 || !isAdminModule(current)) notFound();
  return <AdminRouter module={current} />;
}
