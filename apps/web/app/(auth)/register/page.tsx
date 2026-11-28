import type { Metadata } from 'next';
import { RegisterForm } from '@/components/register-form';
import { getPublicLayout } from '@/lib/layout';

export const metadata: Metadata = {
  title: 'Đăng ký thành viên',
  robots: { index: false, follow: true },
};

export default async function RegisterPage() {
  const layout = await getPublicLayout();
  const membership = layout.settings.membership ?? {};
  return (
    <RegisterForm
      open={membership.registrationOpen === true}
      legalPublished={layout.publishedPaths.includes('/privacy-policy')}
    />
  );
}
