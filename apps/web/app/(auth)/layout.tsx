import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getPublicLayout } from '@/lib/layout';
import { BrandWordmark } from '@/components/brand-wordmark';
import { HeritageImage } from '@/components/heritage-image';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const layout = await getPublicLayout();
  return (
    <main id="main-content" className="auth-shell">
      <aside className="auth-story">
        <HeritageImage image="hoi-an" caption={false} priority />
        <Link href="/" aria-label="GIEO – Trang chủ">
          <BrandWordmark light />
        </Link>
        <div className="auth-story-copy">
          <p className="eyebrow">CỘNG ĐỒNG GIEO</p>
          <h2>{layout.settings.site?.slogan}</h2>
          <p>
            Một tài khoản để kết nối những người cùng chung giá trị, theo dõi hành trình và ghi nhận
            những đóng góp của bạn.
          </p>
        </div>
        <p className="auth-story-footer">
          Phố cổ Hội An · Ảnh minh họa di sản
          <br />
          <a
            href="https://commons.wikimedia.org/wiki/File:Street_in_Hoi_An_2.jpg"
            target="_blank"
            rel="noreferrer"
          >
            Christophe95
          </a>{' '}
          ·{' '}
          <a
            href="https://creativecommons.org/licenses/by-sa/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY-SA 4.0
          </a>
        </p>
      </aside>
      <section className="auth-main">
        <header className="auth-topbar">
          <Link href="/" className="auth-mobile-brand" aria-label="GIEO – Trang chủ">
            <BrandWordmark descriptor={false} />
          </Link>
          <Link href="/" className="auth-back">
            <ArrowLeft size={15} />
            Về website
          </Link>
        </header>
        <div className="auth-content">
          <div className="auth-content-inner">{children}</div>
        </div>
        <footer className="auth-bottom">Gieo giá trị – Nối di sản – Kiến tạo tương lai.</footer>
      </section>
    </main>
  );
}
