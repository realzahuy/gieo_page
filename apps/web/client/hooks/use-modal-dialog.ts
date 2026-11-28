'use client';

import { useEffect, useRef, type RefObject } from 'react';

/**
 * Binds a React `open` flag to a native `<dialog>` opened with `showModal()`.
 * The platform provides the focus trap, inert background and Escape handling; this hook
 * adds scroll locking and returns focus to the element that opened the dialog.
 */
export function useModalDialog(
  open: boolean,
  onClose: () => void,
  returnFocus: RefObject<HTMLElement | null>,
) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      document.documentElement.style.overflow = 'hidden';
    }
    if (!open && element.open) element.close();
  }, [open]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const handleClose = () => {
      document.documentElement.style.overflow = '';
      closeRef.current();
      returnFocus.current?.focus();
    };
    element.addEventListener('close', handleClose);
    return () => {
      element.removeEventListener('close', handleClose);
      document.documentElement.style.overflow = '';
    };
  }, [returnFocus]);

  return dialog;
}
