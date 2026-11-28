import type { Metadata } from 'next';
import Image from 'next/image';
import { MemberGate, PortalHeading } from '@/components/portal/portal-ui';
import { apiOrigin } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { portalGet } from '@/lib/portal';

export const metadata: Metadata = {
  title: 'Thẻ thành viên',
  robots: { index: false, follow: false },
};

export default async function MemberCardPage() {
  const card = await portalGet<any>('/portal/card');
  if (!card) return <MemberGate />;
  return (
    <>
      <PortalHeading
        eyebrow="THẺ THÀNH VIÊN"
        title="Thẻ GIEO của bạn"
        description="QR xác thực trạng thái thành viên, không chứa thông tin liên hệ."
        action={
          <a className="ui-button ui-button-secondary" href={`${apiOrigin}/portal/card/pdf`}>
            Tải thẻ PDF
          </a>
        }
      />
      <div className="max-w-2xl bg-[var(--gieo-primary-dark)] p-8 text-white sm:p-10">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-3xl font-bold tracking-[.18em]">GIEO</p>
            <p className="mt-2 text-xs tracking-widest text-white/75 uppercase">
              Hành trình di sản văn hóa cộng đồng
            </p>
          </div>
          <span className="text-xs text-white/75">
            {card.joinedAt ? new Date(card.joinedAt).getUTCFullYear() : ''}
          </span>
        </div>
        <div className="mt-12 grid items-end gap-8 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p className="text-xs tracking-widest text-white/75 uppercase">Thành viên</p>
            <h2 className="mt-2 text-3xl font-semibold">{card.fullName}</h2>
            <p className="mt-2 text-white/80">{card.role}</p>
            <p className="mt-6 font-mono text-sm tracking-wider">{card.code}</p>
            <p className="mt-2 text-xs text-white/75">Ngày tham gia: {formatDate(card.joinedAt)}</p>
          </div>
          <Image
            src={card.qr}
            alt="QR xác thực thẻ thành viên"
            width={144}
            height={144}
            unoptimized
            className="w-36 bg-[var(--gieo-primary-dark)]"
          />
        </div>
      </div>
    </>
  );
}
