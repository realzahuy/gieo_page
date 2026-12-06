'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '@gieo/ui';

/** Round "back to top" button that appears once the visitor has scrolled down. */
export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(window.scrollY > 400);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  function toTop() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="Lên đầu trang"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      className={cn(
        'bg-brand-800 text-frost hover:bg-gold hover:text-brand-900 ease-gentle shadow-lift fixed right-[clamp(1rem,0.6rem+1.5vw,2rem)] bottom-[clamp(1rem,0.6rem+1.5vw,2rem)] z-40 grid size-12 place-items-center rounded-full border border-white/20 transition-[opacity,translate,background-color,color] duration-500',
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
      )}
    >
      <ArrowUp size={20} aria-hidden="true" />
    </button>
  );
}
