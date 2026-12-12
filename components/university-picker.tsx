'use client';

import { Search } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { findUniversity, matchesUniversity, universities } from '@/lib/catalog';
import { UniversityTierBadge } from './visuals';

export function UniversityPicker({ value, onSelect }: { value: string; onSelect: (value: string) => void }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const school = findUniversity(value);
  const results = universities.filter((item) => matchesUniversity(item, query));
  const select = (id: string) => { input.current?.focus(); onSelect(id); setQuery(''); setOpen(false); };
  return <div className="university-picker" onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <label>目标高校 <span className="required">*</span>
      <div className="search-box input-search"><Search size={17} />
        <input ref={input} type="search" aria-controls={open ? listId : undefined} aria-expanded={open} aria-required="true" role="combobox" value={open ? query : school?.name || query}
          onFocus={() => { setQuery(school ? '' : query); setOpen(true); }}
          onChange={(event) => { setQuery(event.target.value); onSelect(''); setOpen(true); }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape' && open) { event.preventDefault(); setOpen(false); }
            if (event.key === 'ArrowDown' && open) {
              event.preventDefault();
              document.getElementById(listId)?.querySelector('button')?.focus();
            }
            if (event.key === 'Enter' && open) { event.preventDefault(); if (results.length === 1) select(results[0].id); }
          }} placeholder="按校名、简称或省份搜索" autoComplete="off" />
      </div>
    </label>
    <input type="hidden" name="university" value={value} />
    {open && <div className="picker-results" id={listId} role="listbox" aria-label="高校搜索结果" onKeyDown={(event) => {
      if (event.key === 'Escape') { event.preventDefault(); input.current?.focus(); setOpen(false); return; }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const items = Array.from(event.currentTarget.querySelectorAll('button'));
      const index = items.indexOf(document.activeElement as HTMLButtonElement);
      event.preventDefault();
      items[Math.max(0, Math.min(items.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))]?.focus();
    }}>{results.length ? results.map((item) => <button type="button" role="option" aria-selected={value === item.id} key={item.id}
      onClick={() => select(item.id)}><span className="picker-school">{item.name}
        <small>{item.province}{item.admissions === 'ustc' && ' / 中科大招生'}</small>
      </span><UniversityTierBadge tier={item.tier} /></button>) : <p>没有匹配的高校</p>}</div>}
  </div>;
}

