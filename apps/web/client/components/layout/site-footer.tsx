import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { FooterColumn as Column, PublicLayout } from '@/client/types/content';
import { Logo } from './logo';

const socialLabels = {
  website: 'Website',
  fanpage: 'Facebook',
  youtube: 'YouTube',
  tiktok: 'TikTok',
} as const;

const heading = 'text-label text-frost/75 uppercase';
const link =
  'inline-flex min-h-9 items-center underline decoration-transparent underline-offset-[0.3em] transition-[color,text-decoration-color] duration-500 ease-gentle hover:text-gold hover:decoration-current';

export function SiteFooter({ layout }: { layout: PublicLayout }) {
  const { site } = layout;
  const contact = site.contact;
  // Columns set under Admin › Cài đặt.
  const columns = site.footer.columns.filter((column) => column.links.length);
  const details = (
    [
      ['Địa chỉ', contact.address],
      ['Điện thoại', contact.hotline],
      ['Email', contact.email],
    ] as const
  ).flatMap(([label, value]) =>
    typeof value === 'string' && value ? [[label, value] as const] : [],
  );
  const socials = (Object.keys(socialLabels) as (keyof typeof socialLabels)[]).flatMap((key) => {
    const url = contact[key];
    return typeof url === 'string' && /^https?:\/\//.test(url) ? [[key, url] as const] : [];
  });

  return (
    <footer className="tone-dark bg-brand-900 text-frost relative overflow-hidden pt-[clamp(2rem,1.5rem+2vw,3rem)] pb-5">
      <div className="shell relative grid gap-[clamp(1.5rem,2vw,2rem)]">
        <div
          className="grid gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(var(--footer-columns),minmax(0,1fr))]"
          style={{ '--footer-columns': columns.length + 1 } as CSSProperties}
        >
          <div className="grid content-start justify-items-start gap-5">
            <Logo tone="dark" />
            {site.description ? (
              <p className="text-frost/75 max-w-[30ch]">{site.description}</p>
            ) : null}
          </div>
          {columns.map((column, index) => (
            <FooterColumn key={index} column={column} />
          ))}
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
                {socials.map(([key, url]) => (
                  <li key={key}>
                    <a href={url} target="_blank" rel="noreferrer" className={link}>
                      {socialLabels[key]}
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

        <div className="text-small text-frost/75 border-t border-white/15 pt-4">
          <p>© {new Date().getFullYear()} Hành trình GIEO.</p>
        </div>
      </div>
    </footer>
  );
}

/** A column of the footer; links to other websites open in a new tab. */
function FooterColumn({ column }: { column: Column }) {
  return (
    <div className="grid content-start gap-4">
      <h2 className={heading}>{column.title}</h2>
      <ul>
        {column.links.map((item, index) => (
          <li key={index}>
            {item.href.startsWith('/') ? (
              <Link href={item.href} className={`${link} text-[1.0625rem]`}>
                {item.label}
              </Link>
            ) : (
              <a
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className={`${link} text-[1.0625rem]`}
              >
                {item.label}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
