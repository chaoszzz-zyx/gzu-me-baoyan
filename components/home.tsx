'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Cog, Layers3, Zap } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { feedPath, findUniversity, majors } from '@/lib/catalog';
import { withBasePath } from '@/lib/paths';
import { Modal } from './client';
import { useReducedMotion } from './motion';

function TrackCount({ count }: { count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [number, setNumber] = useState<number>();
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || !count) return;
    let frame = 0;
    const target = ref.current!;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / 510);
        setNumber(Math.round(count * (1 - (1 - progress) ** 3)));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      setNumber(0);
      frame = requestAnimationFrame(tick);
    }, { threshold: .45 });
    observer.observe(target);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [count, reduce]);
  return <div ref={ref} className="track-count" aria-label={count + ' 篇经验'}><span />{reduce ? count : number ?? count} 篇经验</div>;
}

export function TrackCard({ major, count }: { major: (typeof majors)[number]; count: number }) {
  const reduce = useReducedMotion();
  return <Link href={'/majors/' + major.id} className={'track-card track-' + major.id} onPointerMove={(event) => {
    if (reduce || event.pointerType === 'touch') return;
    const card = event.currentTarget;
    const panel = card.firstElementChild as HTMLElement;
    const bounds = card.getBoundingClientRect();
    const x = (event.clientX - bounds.x) / bounds.width;
    const y = (event.clientY - bounds.y) / bounds.height;
    panel.style.setProperty('--tilt-y', (x - .5) * 10 + 'deg');
    panel.style.setProperty('--tilt-x', (.5 - y) * 8 + 'deg');
    panel.style.setProperty('--glint-x', x * 100 + '%');
    panel.style.setProperty('--glint-y', y * 100 + '%');
  }} onPointerLeave={(event) => (event.currentTarget.firstElementChild as HTMLElement).removeAttribute('style')}>
    <div className="track-surface">
      <div className="track-card-top"><span className="track-icon" aria-hidden="true">
        {major.id === 'jizi' ? <Cog size={25} strokeWidth={1.6} /> : major.id === 'chengxing' ? <><Layers3 size={23} strokeWidth={1.55} />
          {Array.from({ length: 5 }, (_, index) => <i key={index} style={{ '--spark-angle': (195 + index * 32) + 'deg', '--i': index } as CSSProperties} />)}
        </> : <svg className="sketch-pencil" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
          <path pathLength="100" d="M3 20.5l4.7-1.2L20 7a2 2 0 0 0-3-3L4.6 16.4 3 20.5zM14.7 6.2l3.2 3.2M4.8 16.4l3 3M11 20.5h10" />
        </svg>}
      </span><span className="track-arrow" aria-hidden="true"><ArrowRight size={19} /></span></div>
      <h3>{major.name}</h3><p>{major.description}</p>
      <TrackCount count={count} />
    </div>
  </Link>;
}

export function RecentExperience({ items }: { items: { id: string; major: string; university: string; batch: string; interview_level: string; name: string }[] }) {
  if (!items.length) return null;
  return <section className="recent-experience" aria-label="最近上岸">
    <h2>最近上岸</h2><div className="recent-window">
      <div className={'recent-strip' + (items.length > 1 ? ' recent-moving' : '')}>{[false, ...(items.length > 1 ? [true] : [])].map((copy) =>
        <div className="recent-set" aria-hidden={copy || undefined} key={String(copy)}>{items.map((item) => <Link key={item.id}
          tabIndex={copy ? -1 : undefined} href={feedPath(item.major, item.university) + '#post-' + item.id}>
          {[item.name, findUniversity(item.university)?.name, item.batch, item.interview_level].filter(Boolean).join(' · ')} <ArrowUpRight size={13} />
        </Link>)}</div>
      )}</div>
    </div>
  </section>;
}

const paymentCodes = [
  { label: '微信支付', src: '/images/donate-wechat.png', width: 751, color: 'wechat' },
  { label: '支付宝', src: '/images/donate-alipay.jpg', width: 682, color: 'alipay' },
] as const;

export function DonateSupport() {
  const [open, setOpen] = useState(false);
  return <section className="donate-support" aria-labelledby="donate-title">
    <span className="donate-icon" aria-hidden="true"><Zap size={21} strokeWidth={1.65} /></span>
    <div><h2 id="donate-title">为爱发电 · 充电支持</h2><p>自愿充电，支持站点维护与资料整理</p></div>
    <button type="button" className="button button-outline donate-button" aria-haspopup="dialog" onClick={() => setOpen(true)}>给站点充电 <ArrowUpRight size={16} /></button>
    {open && <Modal title="为爱发电 · 给站点充个电" close={() => setOpen(false)} className="donate-modal">
      <p className="donate-note">本站由本院同学公益维护。感谢每一份自愿支持，帮助我们整理投稿、维护站点，让保研经验继续传下去。</p>
      <div className="donate-codes">{paymentCodes.map(({ label, src, width, color }) =>
        <figure key={src} className="donate-code"><figcaption className={'payment-' + color}>{label}</figcaption>
          <img src={withBasePath(src)} alt={label + '收款二维码'} width={width} height={1024} />
        </figure>
      )}</div>
    </Modal>}
  </section>;
}
