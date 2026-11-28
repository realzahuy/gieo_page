import type { Metadata } from 'next';
import { PasswordForm } from '@/components/password-form';
import type { SearchParams } from '@/lib/query';

export const metadata: Metadata = {
  title: 'Khôi phục mật khẩu',
  robots: { index: false, follow: false },
};
export default async function ForgotPasswordPage({ searchParams }: { searchParams: SearchParams }) {
  const values = await searchParams;
  return <PasswordForm token={typeof values.token === 'string' ? values.token : undefined} />;
}
