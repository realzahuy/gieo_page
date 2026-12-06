'use client';

import Link from 'next/link';
import { useId, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { DropdownChevron, DropdownMenu } from '@/client/components/ui/dropdown';
import styles from '@/client/components/ui/dropdown.module.css';

/** Each filter option is a link so the selected state stays shareable. */
export function FilterSelect({
  label,
  options,
}: {
  label: string;
  options: Array<{ label: string; href: string; current: boolean }>;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const selected = options.find((option) => option.current) ?? options[0];
  const close = () => setOpen(false);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          close();
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={styles.trigger}
      >
        <span className="text-ink-muted">{label}:</span>
        <span className="text-ink font-semibold">{selected?.label}</span>
        <DropdownChevron open={open} />
      </button>
      {open ? (
        <DropdownMenu anchor={root} onDismiss={close} fitContent id={menuId} aria-label={label}>
          {options.map((option) => (
            <li key={option.href}>
              <Link
                href={option.href}
                scroll={false}
                aria-current={option.current ? 'true' : undefined}
                data-selected={option.current}
                onClick={() => {
                  close();
                  button.current?.focus();
                }}
                className={styles.option}
              >
                {option.label}
                {option.current ? <Check size={16} aria-hidden="true" /> : null}
              </Link>
            </li>
          ))}
        </DropdownMenu>
      ) : null}
    </div>
  );
}
