'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function ErrorLine({ error }: { error: string }) {
  return error ? <p className="error-line" role="alert">{error}</p> : null;
}

export function Modal({ title, children, close, wide, className = '' }: { title: string; children: ReactNode; close?: () => void; wide?: boolean; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={dialog} aria-labelledby={titleId} className={['modal', wide && 'modal-wide', className].filter(Boolean).join(' ')}
    onCancel={(event) => { event.preventDefault(); close?.(); }}
    onKeyDown={(event) => {
      if (event.key !== 'Tab' || event.defaultPrevented) return;
      const dialog = event.currentTarget;
      const stops = [...dialog.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]')]
        .filter((element) => element.tabIndex >= 0 && !element.matches(':disabled') &&
          element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible');
      const active = document.activeElement;
      const edge = event.shiftKey ? stops[0] : stops.at(-1);
      if (active === edge || !stops.some((element) => element === active)) {
        event.preventDefault();
        const next = (event.shiftKey ? stops.at(-1) : stops[0]) ?? dialog.querySelector<HTMLElement>('.modal-body');
        next?.focus();
      }
    }}
    onClick={(event) => { if (event.target === event.currentTarget) close?.(); }}>
    <div className="modal-body" tabIndex={-1}>
      <div className="modal-head"><h2 id={titleId}>{title}</h2>{close && <button type="button" className="icon-button" aria-label="关闭" onClick={close}><X size={20} /></button>}</div>
      {children}
    </div>
  </dialog>;
}
