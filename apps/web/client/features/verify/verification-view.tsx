import { BadgeCheck, ShieldAlert } from 'lucide-react';
import type { Verification } from '@/client/types/content';
import { PageIntro } from '@/client/components/layout/page-intro';
import { Section } from '@/client/components/layout/section';
import { formatDate, statusLabel } from '@/lib/format';

type Expected = 'MEMBER' | 'CERTIFICATE';
const crumbs: Record<Expected | 'ANY', string> = {
  MEMBER: 'Xác thực thẻ thành viên',
  CERTIFICATE: 'Xác thực chứng nhận',
  ANY: 'Xác thực GIEO',
};

/** Public verification result for member cards and certificates (minimum necessary data). */
export function VerificationView({
  result,
  expectedType,
}: {
  result: Verification;
  expectedType?: Expected;
}) {
  const matches = Boolean(result) && (!expectedType || result?.type === expectedType);
  const valid = matches && result?.valid === true;
  const Icon = valid ? BadgeCheck : ShieldAlert;

  return (
    <main id="main-content">
      <PageIntro
        eyebrow="Xác thực GIEO"
        title={valid ? 'Thông tin hợp lệ' : 'Kiểm tra hiệu lực xác thực'}
        lead="Kết quả được đối chiếu trực tiếp với hệ thống dữ liệu chính thức của GIEO."
        breadcrumb={[{ label: crumbs[expectedType ?? 'ANY'] }]}
      />
      <Section tone="paper" spacing="tight">
        <div className="shell-narrow">
          <div
            className={`rounded-panel border-line grid gap-6 border border-t-6 bg-white p-[clamp(1.5rem,1rem+3vw,3rem)] ${valid ? 'border-t-brand-600' : 'border-t-clay'}`}
            data-reveal
          >
            <div className="flex items-center gap-4">
              <span
                className={`grid size-16 shrink-0 place-items-center rounded-full ${valid ? 'bg-brand-100 text-brand-800' : 'bg-clay-soft text-clay-ink'}`}
              >
                <Icon size={32} aria-hidden="true" />
              </span>
              <div>
                <p className={`text-label uppercase ${valid ? 'text-brand-800' : 'text-clay-ink'}`}>
                  {valid ? 'Hợp lệ' : 'Chưa xác nhận'}
                </p>
                <h2 className="text-h3">
                  {valid ? 'Thông tin được xác nhận hợp lệ' : 'Không thể xác nhận hiệu lực'}
                </h2>
              </div>
            </div>
            {result && matches ? (
              <dl className="border-line [&_dt]:text-micro [&_dt]:text-ink-muted grid gap-x-6 gap-y-4 border-t pt-5 sm:grid-cols-2 [&_dd]:font-semibold [&_dd]:wrap-anywhere">
                <div>
                  <dt>Loại xác thực</dt>
                  <dd>{result.type === 'MEMBER' ? 'Thẻ thành viên' : 'Chứng nhận'}</dd>
                </div>
                <div>
                  <dt>Trạng thái</dt>
                  <dd>{statusLabel(result.status)}</dd>
                </div>
                <div>
                  <dt>Mã</dt>
                  <dd>{result.code}</dd>
                </div>
                <div>
                  <dt>Họ tên</dt>
                  <dd>{result.fullName}</dd>
                </div>
                {result.title ? (
                  <div className="sm:col-span-full">
                    <dt>Nội dung</dt>
                    <dd>{result.title}</dd>
                  </div>
                ) : null}
                {result.issuedAt ? (
                  <div>
                    <dt>Ngày cấp</dt>
                    <dd>{formatDate(result.issuedAt)}</dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <p className="border-line text-ink-soft border-t pt-5">
                Mã không tồn tại, không đúng loại hoặc không còn hiệu lực.
              </p>
            )}
          </div>
          <p className="text-small text-ink-muted mt-5">
            Trang này chỉ hiển thị dữ liệu tối thiểu cần thiết cho mục đích xác thực, không cung cấp
            thông tin liên hệ cá nhân.
          </p>
        </div>
      </Section>
    </main>
  );
}
