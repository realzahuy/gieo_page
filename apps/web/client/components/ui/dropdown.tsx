'use client';

import { useEffect, useLayoutEffect, useRef, type ComponentProps, type RefObject } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@gieo/ui';
import styles from './dropdown.module.css';

export function DropdownChevron({ open }: { open: boolean }) {
  return (
    <ChevronDown
      size={16}
      aria-hidden="true"
      className={cn(
        'text-brand-600 ml-auto transition-transform duration-300',
        open && 'rotate-180',
      )}
    />
  );
}

export function DropdownMenu({
  anchor,
  onDismiss,
  fitContent = false,
  className,
  ...props
}: ComponentProps<'ul'> & {
  anchor: RefObject<HTMLElement | null>;
  onDismiss: () => void;
  fitContent?: boolean;
}) {
  const menu = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const panel = menu.current;
    const trigger = anchor.current;
    if (!panel?.showPopover || !trigger) return;

    panel.showPopover();

    // The top layer lets the menu extend past scrollable panels, including Admin drawers.
    const position = () => {
      const gap = 8;
      const rect = trigger.getBoundingClientRect();
      const maxWidth = window.innerWidth - 2 * gap;
      const triggerWidth = Math.min(rect.width, maxWidth);
      panel.style.minWidth = fitContent ? triggerWidth + 'px' : '';
      panel.style.maxWidth =
        (fitContent ? Math.max(triggerWidth, Math.min(320, maxWidth)) : maxWidth) + 'px';
      panel.style.width = fitContent ? 'max-content' : triggerWidth + 'px';

      const below = window.innerHeight - rect.bottom - 2 * gap;
      const above = rect.top - 2 * gap;
      const maxHeight = Math.min(window.innerHeight * 0.65, 384);
      const opensUp = below < Math.min(panel.scrollHeight + 2, maxHeight) && above > below;
      panel.style.maxHeight = Math.max(0, Math.min(maxHeight, opensUp ? above : below)) + 'px';
      panel.style.top = opensUp ? 'auto' : rect.bottom + gap + 'px';
      panel.style.bottom = opensUp ? window.innerHeight - rect.top + gap + 'px' : 'auto';

      const left = fitContent ? rect.right - panel.offsetWidth : rect.left;
      panel.style.left =
        Math.max(gap, Math.min(left, window.innerWidth - panel.offsetWidth - gap)) + 'px';
    };

    position();
    const observer = new ResizeObserver(position);
    observer.observe(trigger);
    observer.observe(panel);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [anchor, fitContent]);

  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !anchor.current?.contains(event.target)) onDismiss();
    }

    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [anchor, onDismiss]);

  return (
    <ul
      {...props}
      ref={menu}
      popover="manual"
      className={cn(styles.menu, 'scrollbar-brand', className)}
    />
  );
}
