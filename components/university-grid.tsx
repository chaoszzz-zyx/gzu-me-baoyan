'use client';

import Link from 'next/link';
import { ArrowUpRight, BookOpen, MapPin, Search, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { feedPath, majors, matchesUniversity, universityTierLabels, type University } from '@/lib/catalog';
import { withBasePath } from '@/lib/paths';
import { Crest, UniversityTierBadge } from './visuals';
import { reducedMotion, SlidingTabs, useReducedMotion } from './motion';

const filters = ['all', '985', '211', 'double-first-class', 'ucas', 'institute', 'posted'] as const;
const filterLabels = { all: '全部', ...universityTierLabels, posted: '仅看有内容' };
type Filter = (typeof filters)[number];
const isFilter = (value: string | null): value is Filter => Boolean(value && (filters as readonly string[]).includes(value));
const storageKey = (major: string) => 'gzu-me-baoyan:major-filter:' + major;

function Highlight({ text, query }: { text: string; query: string }) {
  const words = query.normalize('NFKC').trim().split(/\s+/).filter(Boolean)
    .map((word) => word.replace(/(?:(?:壮族|回族|维吾尔)?自治区|省|市)$/, '') || word)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!words.length) return text;
  const parts = text.split(new RegExp('(' + words.join('|') + ')', 'gi'));
  return parts.map((part, index) => index % 2 ? <mark key={index}>{part}</mark> : part);
}

export function UniversityGrid({ major, schools, counts, shortlistCounts }: {
  major: string; schools: (University & { logo?: string; banner?: string })[]; counts: Record<string, number>;
  shortlistCounts: Record<string, number>;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const search = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const rememberFilter = useCallback((next: Filter) => {
    setFilter(next);
    try {
      sessionStorage.setItem(storageKey(major), next);
    } catch { /* The URL still works when storage is blocked. */ }
  }, [major]);
  const selectFilter = useCallback((next: Filter) => {
    rememberFilter(next);
    const url = new URL(window.location.href);
    if (next === 'all') url.searchParams.delete('filter');
    else url.searchParams.set('filter', next);
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }, [rememberFilter]);
  useEffect(() => {
    const readParam = () => new URLSearchParams(window.location.search).get('filter');
    const restore = () => {
      const param = readParam();
      if (isFilter(param)) return rememberFilter(param);
      let saved = null;
      try {
        saved = sessionStorage.getItem(storageKey(major));
      } catch { /* Fall back to the default tab. */ }
      if (isFilter(saved) && saved !== 'all') selectFilter(saved);
      else setFilter('all');
    };
    const onPopState = () => {
      const param = readParam();
      rememberFilter(isFilter(param) ? param : 'all');
    };
    restore();
    window.addEventListener('popstate', onPopState);
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('pageshow', restore);
    };
  }, [major, rememberFilter, selectFilter]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest('input, textarea, select, dialog')))) return;
      event.preventDefault();
      search.current?.focus();
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  useEffect(() => {
    if (reduce || !grid.current) return;
    const nodes = [...grid.current.querySelectorAll<HTMLElement>('.university-card:not([data-revealed])')];
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry, index) => {
        if (!entry.isIntersecting) return;
        const card = entry.target as HTMLElement;
        card.style.setProperty('--reveal-delay', Math.min(index, 5) * 48 + 'ms');
        card.dataset.revealed = 'true';
        observer.unobserve(card);
      });
    }, { threshold: .12 });
    nodes.forEach((card) => { card.dataset.revealed = 'false'; observer.observe(card); });
    return () => { observer.disconnect(); nodes.forEach((card) => { if (card.dataset.revealed === 'false') delete card.dataset.revealed; }); };
  }, [query, filter, reduce]);
  const hasContent = (id: string) => counts[id] > 0 || shortlistCounts[id] > 0;
  const results = schools.filter((school) => matchesUniversity(school, query) && (
    filter === 'all' || (filter === 'posted' ? hasContent(school.id) : school.tier === filter)
  ));
  return <>
    <div className="selector-top">
      <div className="search-box"><Search size={22} aria-hidden="true" />
        <input ref={search} type="search" aria-label="搜索高校" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索高校、简称或省份，如「浙大」" />
        {query && <button className="icon-button" type="button" aria-label="清除搜索" onClick={() => setQuery('')}><X size={18} /></button>}
        {!query && <kbd className="search-shortcut" aria-hidden="true">/</kbd>}
      </div>
      <div className="selector-options">
        <SlidingTabs className="pills" label="筛选高校" active={filter}>{filters.map((item) => <button key={item} type="button" className={'pill' + (filter === item ? ' active' : '')}
          aria-pressed={filter === item} onClick={() => selectFilter(item)}>{filterLabels[item]}</button>)}</SlidingTabs>
        <p className="result-count" aria-live="polite">
          {filter === 'ucas' || filter === 'institute' ? filterLabels[filter] + ' · ' : filter === 'posted' ? '' : '985 / 211 / 双一流按 2026 软科排名 · '}共 <strong>{results.length}</strong> 个条目
        </p>
      </div>
    </div>
    {results.length ? <div ref={grid} className="university-grid">{results.map((school) => <Link href={feedPath(major, school.id)} className="university-card" key={school.id}
      data-has-posts={hasContent(school.id)}
      style={{ '--school-cover': school.banner ? `url("${withBasePath(school.banner)}")` : undefined } as CSSProperties}
      onNavigate={(event) => {
        if (reducedMotion() || !('onpageswap' in window) || !document.startViewTransition) return;
        const crest = grid.current?.querySelector<HTMLElement>('[data-school-crest="' + school.id + '"]');
        if (!crest) return;
        event.preventDefault();
        crest.style.viewTransitionName = 'school-' + school.id;
        window.addEventListener('pageshow', () => { crest.style.viewTransitionName = ''; }, { once: true });
        window.location.assign(withBasePath(feedPath(major, school.id) + '/'));
      }}>
      <div className="university-top"><span className="school-crest" data-school-crest={school.id}><Crest university={school} logo={school.logo} size={47} /></span><UniversityTierBadge tier={school.tier} /></div>
      <h2><Highlight text={school.name} query={query} /></h2><span className="university-province"><MapPin size={14} /><Highlight text={school.province} query={query} />
        {query.trim() && school.aliases.filter((alias) => alias.toLowerCase().includes(query.trim().toLowerCase()) && !school.name.includes(alias)).slice(0, 1)
          .map((alias) => <Highlight key={alias} text={alias} query={query} />)}</span>
      {school.admissions === 'ustc' && <small className="admission-note">中科大招生</small>}
      <div className="university-foot"><div className="university-counts">
        <span className={counts[school.id] ? 'with-posts' : ''}><BookOpen size={15} />{counts[school.id] ?? 0} 篇</span>
        {!!shortlistCounts[school.id] && <span className="shortlist-count">{shortlistCounts[school.id]} 人入面</span>}
      </div><ArrowUpRight size={16} /></div>
    </Link>)}</div> : <div className="empty snow-empty">
      <svg width="128" height="72" viewBox="0 0 128 72" fill="none" aria-hidden="true"><path d="M1 65c20-14 37-12 50-17 22-9 39-10 76 7v16H1z" fill="#e7eff7" />
        <path d="m23 56 22-35 14 20 11-22 24 35M39 30l6 6 5-5m15-2 5 6 5-5" stroke="#6e8ba7" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M101 10v13m-6-10 12 7m0-7-12 7m-78 1 0 7m-3-5 6 3m0-3-6 3" stroke="#94abc2" strokeLinecap="round" /></svg>
      <h2>没有匹配的高校</h2><p>试试其他关键词，或切换筛选条件。</p></div>}
  </>;
}

export function MajorSwitcher({ major }: { major: string }) {
  return <SlidingTabs className="pills major-switcher" label="切换专业通道" active={major}>{majors.map((item) => <Link href={'/majors/' + item.id} className={'pill' + (major === item.id ? ' active' : '')}
    key={item.id} aria-current={major === item.id ? 'page' : undefined}>{item.name}</Link>)}</SlidingTabs>;
}
