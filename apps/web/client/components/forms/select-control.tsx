'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@gieo/ui';
import { DropdownChevron, DropdownMenu } from '@/client/components/ui/dropdown';
import styles from '@/client/components/ui/dropdown.module.css';

type SelectOption = { value: string; label: string };

export function SelectControl({
  id,
  name,
  value,
  defaultValue,
  options,
  onValueChange,
  required,
  disabled,
  tall,
  className,
  'aria-label': label,
  'aria-describedby': description,
  'aria-invalid': invalid,
}: {
  id?: string | undefined;
  name?: string | undefined;
  value?: string | undefined;
  defaultValue?: string | undefined;
  options: SelectOption[];
  onValueChange?: ((value: string) => void) | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  tall?: boolean;
  className?: string | undefined;
  'aria-label'?: string | undefined;
  'aria-describedby'?: string | undefined;
  'aria-invalid'?: boolean | undefined;
}) {
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const native = useRef<HTMLSelectElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const [validationMessage, setValidationMessage] = useState('');
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === (value ?? uncontrolled)),
  );
  const selected = options[selectedIndex];
  const hasPopup = open && !disabled;
  const validationId = menuId + '-error';

  useEffect(() => {
    const select = native.current;
    const form = select?.form;
    if (!select || !form) return;
    let frame = 0;
    function reset(event: Event) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!select || event.defaultPrevented) return;
        if (value === undefined) setUncontrolled(select.value);
        else select.value = value;
        setValidationMessage('');
        setOpen(false);
      });
    }
    form.addEventListener('reset', reset);
    return () => {
      cancelAnimationFrame(frame);
      form.removeEventListener('reset', reset);
    };
  }, [value]);

  useEffect(() => {
    if (hasPopup && active >= 0) {
      document.getElementById(menuId + '-' + active)?.scrollIntoView({ block: 'nearest' });
    }
  }, [hasPopup, active, menuId]);

  function close() {
    setOpen(false);
  }

  function show(index = selectedIndex) {
    setActive(index);
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];
    const select = native.current;
    if (option && select && select.value !== option.value) {
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    close();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        if (hasPopup) {
          const cursor = active >= 0 ? active : selectedIndex;
          setActive(Math.max(0, Math.min(options.length - 1, cursor + step)));
        } else {
          show();
        }
        return;
      }
      case 'Home':
      case 'End':
        event.preventDefault();
        show(event.key === 'Home' ? 0 : options.length - 1);
        return;
      case 'Enter':
      case ' ':
        if (hasPopup) {
          event.preventDefault();
          choose(active >= 0 ? active : selectedIndex);
        }
        return;
      case 'Tab':
        if (hasPopup && active >= 0) choose(active);
        return;
      case 'Escape':
        if (hasPopup) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
        return;
      default:
        if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
        const prefix = event.key.toLocaleLowerCase('vi');
        const matches = (option: SelectOption) =>
          option.label.toLocaleLowerCase('vi').startsWith(prefix);
        const after = hasPopup ? active : selectedIndex;
        const next = options.findIndex((option, index) => index > after && matches(option));
        const match = next >= 0 ? next : options.findIndex(matches);
        if (match >= 0) {
          event.preventDefault();
          show(match);
        }
    }
  }

  return (
    <div
      ref={root}
      className={cn('relative min-w-0', className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      {/* The native control keeps FormData, constraint validation and form reset working. */}
      <select
        ref={native}
        name={name}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        required={required}
        disabled={disabled}
        aria-hidden="true"
        tabIndex={-1}
        className={styles.native}
        onChange={(event) => {
          const next = event.currentTarget.value;
          if (value === undefined) setUncontrolled(next);
          setValidationMessage('');
          onValueChange?.(next);
        }}
        onInvalid={(event) => {
          event.preventDefault();
          const select = event.currentTarget;
          setValidationMessage(select.validationMessage);
          if (!select.form || select.form.querySelector(':invalid') === select) {
            trigger.current?.focus();
          }
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        disabled={disabled}
        aria-label={label}
        aria-describedby={
          [description, validationMessage && validationId].filter(Boolean).join(' ') || undefined
        }
        aria-expanded={hasPopup}
        aria-controls={hasPopup ? menuId : undefined}
        aria-activedescendant={hasPopup && options[active] ? menuId + '-' + active : undefined}
        aria-required={required}
        aria-invalid={invalid || !!validationMessage || undefined}
        onClick={() => (hasPopup ? close() : show(-1))}
        onKeyDown={onKeyDown}
        className={cn(styles.trigger, tall && styles.tall)}
      >
        <span className="truncate">{selected?.label ?? 'Chọn'}</span>
        <DropdownChevron open={hasPopup} />
      </button>
      {hasPopup ? (
        <DropdownMenu
          anchor={root}
          onDismiss={close}
          id={menuId}
          role="listbox"
          aria-labelledby={id}
          aria-label={label || (id ? undefined : 'Lựa chọn')}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={menuId + '-' + index}
              role="option"
              aria-selected={index === selectedIndex}
              data-selected={index === selectedIndex}
              data-active={index === active}
              className={cn(styles.option, 'cursor-pointer')}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              {option.label}
              {index === selectedIndex ? <Check size={16} aria-hidden="true" /> : null}
            </li>
          ))}
        </DropdownMenu>
      ) : null}
      {validationMessage ? (
        <p className="text-micro text-danger mt-1.5" id={validationId}>
          {validationMessage}
        </p>
      ) : null}
    </div>
  );
}
