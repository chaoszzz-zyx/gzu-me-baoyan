'use client';

import Link from 'next/link';
import { ArrowUp, Check, CircleAlert, Info, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type CSSProperties, type ReactNode } from 'react';

const preference = '(prefers-reduced-motion: reduce)';
export const reducedMotion = () => window.matchMedia(preference).matches;
function subscribe(listener: () => void) {
  const query = window.matchMedia(preference);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}
export const useReducedMotion = () => useSyncExternalStore(subscribe, reducedMotion, () => false);

export function SlidingTabs({ children, label, className, active }: { children: ReactNode; label: string; className: string; active: string | number | boolean }) {
  const group = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = group.current!;
    const measure = () => {
      const item = element.querySelector<HTMLElement>('[aria-pressed="true"],[aria-current="page"]');
      if (!item) return;
      element.style.setProperty('--tab-x', item.offsetLeft + 'px');
      element.style.setProperty('--tab-y', item.offsetTop + 'px');
      element.style.setProperty('--tab-w', item.offsetWidth + 'px');
      element.style.setProperty('--tab-h', item.offsetHeight + 'px');
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const item of Array.from(element.children).slice(1)) observer.observe(item);
    return () => observer.disconnect();
  }, [active]);
  return <div ref={group} className={className + ' sliding-tabs'} role="group" aria-label={label}>
    <span className="sliding-indicator" aria-hidden="true" />{children}
  </div>;
}

export function HeroScene({ className, children, label, style }: { className: string; children: ReactNode; label?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const hero = ref.current!;
    if (reduce) { hero.style.removeProperty('--parallax'); return; }
    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = hero.getBoundingClientRect();
        hero.style.setProperty('--parallax', Math.max(0, Math.min(28, -rect.top * .14)) + 'px');
      });
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', update); };
  }, [reduce]);
  return <section ref={ref} className={className} aria-label={label} style={style}>{children}</section>;
}

export function NavLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const pathname = usePathname();
  return <Link href={href} aria-current={pathname.replace(/\/$/, '') === href.replace(/\/$/, '') ? 'page' : undefined} {...props} />;
}

export function Topbar({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const bar = ref.current!;
    const sync = () => { bar.dataset.scrolled = String(window.scrollY > 12); };
    const resize = new ResizeObserver(() => document.documentElement.style.setProperty('--topbar-height', bar.offsetHeight + 'px'));
    resize.observe(bar);
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => { resize.disconnect(); window.removeEventListener('scroll', sync); };
  }, []);
  return <header ref={ref} className="topbar">{children}</header>;
}

type ToastKind = 'success' | 'error' | 'info';
type Toast = { id: number; message: string; kind: ToastKind };
let nextToast = 0;
export function toast(message: string, kind: ToastKind = 'info') {
  window.dispatchEvent(new CustomEvent<Toast>('site-toast', { detail: { id: ++nextToast, message, kind } }));
}

export function SiteFeedback() {
  const [items, setItems] = useState<Toast[]>([]);
  const [scrolled, setScrolled] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    const timers = new Set<number>();
    const announce = (event: Event) => {
      const item = (event as CustomEvent<Toast>).detail;
      setItems((current) => [...current.slice(-2), item]);
      const timer = window.setTimeout(() => {
        setItems((current) => current.filter(({ id }) => id !== item.id));
        timers.delete(timer);
      }, 5000);
      timers.add(timer);
    };
    const sync = () => setScrolled(window.scrollY > 560);
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('site-toast', announce);
    return () => {
      window.removeEventListener('site-toast', announce);
      window.removeEventListener('scroll', sync);
      timers.forEach(window.clearTimeout);
    };
  }, []);
  return <>
    {scrolled && <button type="button" className="back-top icon-button" aria-label="返回顶部" onClick={() => window.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' })}><ArrowUp size={20} /></button>}
    <div className="toast-stack">{items.map(({ id, message, kind }) => {
      const Icon = kind === 'success' ? Check : kind === 'error' ? CircleAlert : Info;
      return <div key={id} className={'toast toast-' + kind}><Icon size={18} aria-hidden="true" /><span role={kind === 'error' ? 'alert' : 'status'}>{message}</span>
        <button className="icon-button" type="button" aria-label="关闭提示" onClick={() => setItems((current) => current.filter((item) => item.id !== id))}><X size={15} /></button>
      </div>;
    })}</div>
  </>;
}

