import type { Metadata } from 'next';
import { VerificationView } from '@/client/features/verify/verification-view';
import { getVerification } from '@/client/services/public-api';

export const metadata: Metadata = {
  title: 'Xác thực thẻ thành viên',
  robots: { index: false, follow: false },
};

export default async function MemberVerificationPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <VerificationView result={await getVerification(code)} expectedType="MEMBER" />;
}
