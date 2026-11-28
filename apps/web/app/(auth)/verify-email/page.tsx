import type { Metadata } from 'next';
import { VerifyEmail } from '@/components/verify-email';
import type { SearchParams } from '@/lib/query';

export const metadata: Metadata = {
  title: 'Xác thực email',
  robots: { index: false, follow: false },
};
export default async function VerifyEmailPage({ searchParams }: { searchParams: SearchParams }) {
  const values = await searchParams;
  return <VerifyEmail token={typeof values.token === 'string' ? values.token : undefined} />;
}
