'use client';

import { Check, Link2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FacebookIcon, ZaloIcon } from '@/client/components/icons/brand-icons';

const button =
  'inline-grid size-11 cursor-pointer place-items-center rounded-full border border-line-strong bg-white text-ink transition-colors duration-300 hover:border-brand-600 hover:bg-brand-50 hover:text-brand-800';

/** Zalo Official Account id. Zalo's share composer only works through its SDK with one. */
const zaloOaId = process.env.NEXT_PUBLIC_ZALO_OA_ID;
const ZALO_SDK = 'https://sp.zalo.me/plugins/sdk.js';

declare global {
  interface Window {
    ZaloSocialSDK?: { reload?: () => void };
  }
}

/** Opens a share composer in a centred popup; falls back to a new tab if popups are blocked. */
function openComposer(href: string) {
  const width = 600;
  const height = 640;
  const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2);
  const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2);
  const popup = window.open(
    href,
    'gieo-share',
    `popup,width=${width},height=${height},left=${left},top=${top}`,
  );
  if (!popup) window.open(href, '_blank', 'noopener');
}

/**
 * Sharing for a public page.
 * - Facebook opens its "create post" composer with the link attached.
 * - Zalo uses Zalo's share composer when an Official Account id is configured; otherwise
 *   the device share sheet (phones, where Zalo is listed), and as a last resort it copies
 *   the link and opens Zalo Web so the visitor can paste it.
 * - The last button copies the link.
 */
export function ShareBar({ path, title }: { path: string; title: string }) {
  const [url, setUrl] = useState(path);
  const [status, setStatus] = useState<'copied' | 'zalo' | null>(null);

  useEffect(() => {
    setUrl(new URL(path, window.location.origin).toString());
  }, [path]);

  // Zalo's SDK turns `.zalo-share-button` elements into share buttons; reload it after
  // client-side navigation so the button on this page is bound too.
  useEffect(() => {
    if (!zaloOaId) return;
    if (window.ZaloSocialSDK?.reload) {
      window.ZaloSocialSDK.reload();
      return;
    }
    if (document.querySelector(`script[src="${ZALO_SDK}"]`)) return;
    const script = document.createElement('script');
    script.src = ZALO_SDK;
    script.async = true;
    document.body.append(script);
  }, [url]);

  function flash(next: 'copied' | 'zalo') {
    setStatus(next);
    window.setTimeout(() => setStatus(null), 3200);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      flash('copied');
    } catch {
      setStatus(null);
    }
  }

  async function shareToZalo() {
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title, url });
      } catch {
        // The visitor closed the share sheet.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      flash('zalo');
    } catch {
      setStatus(null);
    }
    window.open('https://chat.zalo.me/', '_blank', 'noopener');
  }

  const message =
    status === 'copied'
      ? 'Đã sao chép liên kết.'
      : status === 'zalo'
        ? 'Đã sao chép liên kết, dán vào Zalo để gửi.'
        : '';

  return (
    <div className="grid gap-2">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label={`Chia sẻ: ${title}`}
      >
        <span className="text-label text-ink-muted mr-2 uppercase">Chia sẻ</span>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noreferrer"
          onClick={(event) => {
            event.preventDefault();
            openComposer(event.currentTarget.href);
          }}
          className={button}
          aria-label="Chia sẻ lên Facebook"
          title="Facebook"
        >
          <FacebookIcon size={22} />
        </a>
        {zaloOaId ? (
          <div
            key={url}
            className={`zalo-share-button ${button}`}
            data-href={url}
            data-oaid={zaloOaId}
            data-layout="1"
            data-color="blue"
            data-customize="true"
            role="button"
            tabIndex={0}
            aria-label="Chia sẻ qua Zalo"
            title="Zalo"
          >
            <ZaloIcon size={22} />
          </div>
        ) : (
          <button
            type="button"
            onClick={shareToZalo}
            className={button}
            aria-label="Chia sẻ qua Zalo"
            title="Zalo"
          >
            <ZaloIcon size={22} />
          </button>
        )}
        <button
          type="button"
          onClick={copy}
          className={button}
          aria-label={status === 'copied' ? 'Đã sao chép liên kết' : 'Sao chép liên kết'}
          title={status === 'copied' ? 'Đã sao chép' : 'Sao chép liên kết'}
        >
          {status === 'copied' ? (
            <Check size={18} aria-hidden="true" />
          ) : (
            <Link2 size={18} aria-hidden="true" />
          )}
        </button>
      </div>
      <p className="text-micro text-ink-muted min-h-[1.2em]" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
