'use client';

import { Check, Link2 } from 'lucide-react';
import { useEffect, useState } from 'react';

const button =
  'inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-white px-4 text-small text-ink transition-colors duration-300 hover:border-brand-600 hover:bg-brand-50';

/** Share links (Facebook, Zalo) and copy-to-clipboard with feedback. */
export function ShareBar({ path, title }: { path: string; title: string }) {
  const [url, setUrl] = useState(path);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setUrl(new URL(path, window.location.origin).toString());
  }, [path]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  const encoded = encodeURIComponent(url);
  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label={`Chia sẻ: ${title}`}
    >
      <span className="text-label text-ink-muted mr-2 uppercase">Chia sẻ</span>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encoded}`}
        target="_blank"
        rel="noreferrer"
        className={button}
      >
        Facebook
      </a>
      <a
        href={`https://zalo.me/share?url=${encoded}`}
        target="_blank"
        rel="noreferrer"
        className={button}
      >
        Zalo
      </a>
      <button type="button" onClick={copy} className={button} aria-live="polite">
        {copied ? <Check size={16} aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}
        {copied ? 'Đã sao chép' : 'Sao chép liên kết'}
      </button>
    </div>
  );
}
