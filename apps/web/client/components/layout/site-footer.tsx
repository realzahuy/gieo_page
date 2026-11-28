import Link from 'next/link';
import { ArrowUp } from 'lucide-react';
import type { NavigationItem, PublicLayout } from '@/client/types/content';
import { heritageImages } from '@/lib/heritage';
import { DrumPattern } from '../media/drum-pattern';
import { Logo } from './logo';

const socialLabels: Record<string, string> = {
  website: 'Website',
  fanpage: 'Facebook',
  youtube: 'YouTube',
  tiktok: 'TikTok',
};

const heading = 'text-label text-frost/75 uppercase';
const link =
  'inline-flex min-h-9 items-center underline decoration-transparent underline-offset-[0.3em] transition-[color,text-decoration-color] duration-500 ease-gentle hover:text-gold hover:decoration-current';

export function SiteFooter({ layout }: { layout: PublicLayout }) {
  const { settings, navigation, publishedPaths } = layout;
  const site = settings.site ?? {};
  const contact = settings.contact ?? {};
  const registrationOpen = settings.membership?.registrationOpen === true;
  const byLocation = (location: string) => navigation.filter((item) => item.location === location);

  const connect = byLocation('FOOTER_CONNECT').filter(
    (item) => registrationOpen || item.href !== '/register',
  );
  const legal = byLocation('FOOTER_LEGAL').filter((item) => publishedPaths.includes(item.href));
  const details = (
    [
      ['Địa chỉ', contact.address],
      ['Điện thoại', contact.hotline],
      ['Email', contact.email],
    ] as const
  ).flatMap(([label, value]) =>
    typeof value === 'string' && value ? [[label, value] as const] : [],
  );
  const socials = Object.entries(socialLabels).filter(
    ([key]) => typeof contact[key] === 'string' && /^https?:\/\//.test(contact[key]),
  );

  return (
    <footer className="tone-dark bg-brand-900 text-frost relative overflow-hidden pt-[clamp(2rem,1.5rem+2vw,3rem)] pb-8">
      <DrumPattern className="text-gold/10 pointer-events-none absolute -top-48 -right-56 w-[clamp(28rem,60vw,56rem)]" />
      <div className="shell relative grid gap-[clamp(2rem,3vw,3rem)]">
        <div className="grid max-w-[62rem] gap-4">
          <p className="text-label text-gold uppercase">
            {site.name ?? 'GIEO – Hành trình Di sản Văn hóa Cộng đồng'}
          </p>
          <p className="text-[clamp(2rem,1.2rem+3.6vw,5rem)] leading-[1.2] font-bold tracking-[-0.035em]">
            Gieo giá trị – Nối di sản – Kiến tạo tương lai.
          </p>
        </div>

        <div className="grid gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-8 border-t border-white/15 pt-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <div className="grid content-start justify-items-start gap-5">
            <Logo plate />
            <p className="text-frost/75 max-w-[30ch]">{settings.brand?.positioning}</p>
          </div>
          <FooterColumn title="Khám phá" items={byLocation('FOOTER_EXPLORE')} />
          <FooterColumn title="Kết nối" items={connect} />
          <div className="grid content-start gap-4">
            <h2 className={heading}>Liên hệ</h2>
            {details.length ? (
              <dl className="grid gap-3">
                {details.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-micro text-frost/75">{label}</dt>
                    <dd>
                      {label === 'Email' ? (
                        <a href={`mailto:${value}`} className={link}>
                          {value}
                        </a>
                      ) : (
                        value
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-small text-frost/75">
                Thông tin liên hệ chính thức sẽ được công bố sau khi xác nhận. Bạn có thể gửi lời
                nhắn qua trang Liên hệ.
              </p>
            )}
            {socials.length ? (
              <ul className="flex flex-wrap gap-4">
                {socials.map(([key, label]) => (
                  <li key={key}>
                    <a href={contact[key]} target="_blank" rel="noreferrer" className={link}>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
            <Link href="/contact" className={`${link} text-gold justify-self-start font-semibold`}>
              Gửi lời kết nối
            </Link>
          </div>
        </div>

        <div className="text-small text-frost/75 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/15 pt-6">
          <p>© {new Date().getFullYear()} Hành trình GIEO.</p>
          {legal.length ? (
            <nav aria-label="Liên kết pháp lý">
              <ul className="flex flex-wrap gap-4">
                {legal.map((item) => (
                  <li key={item.key}>
                    <Link href={item.href} className={link}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          <details>
            <summary className="hover:text-frost inline-flex min-h-11 cursor-pointer items-center">
              Nguồn hình ảnh
            </summary>
            <div className="grid max-w-[60ch] gap-2 pb-3">
              <p>
                Ảnh minh họa di sản Việt Nam, không phải ảnh hoạt động của GIEO. Ảnh được đổi kích
                thước, chuyển định dạng và cắt khung khi hiển thị; bản chuyển đổi giữ giấy phép của
                ảnh gốc.
              </p>
              <ul>
                {Object.values(heritageImages).map((asset) => (
                  <li key={asset.src}>
                    <a
                      href={asset.source}
                      target="_blank"
                      rel="noreferrer"
                      className="text-frost underline underline-offset-[0.2em]"
                    >
                      {asset.title}
                    </a>{' '}
                    — {asset.author} ·{' '}
                    <a
                      href={asset.licenseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-frost underline underline-offset-[0.2em]"
                    >
                      {asset.license}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </details>
          <a
            href="#top"
            className="group/top text-frost ml-auto inline-flex min-h-11 items-center gap-2 font-medium"
          >
            Lên đầu trang
            <ArrowUp
              size={16}
              aria-hidden="true"
              className="ease-gentle transition-transform duration-500 group-hover/top:-translate-y-1"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, items }: { title: string; items: NavigationItem[] }) {
  if (!items.length) return null;
  return (
    <div className="grid content-start gap-4">
      <h2 className={heading}>{title}</h2>
      <ul>
        {items.map((item) => (
          <li key={item.key}>
            <Link href={item.href} className={`${link} text-[1.0625rem]`}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
