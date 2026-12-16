'use client';

import { Eye } from 'lucide-react';
import { useEffect, useState } from 'react';

type Stats = { daily: number; total: number };
const cacheKey = 'gzu-me-baoyan:visit-stats';
const requests = new Map<string, Promise<Stats | null>>();
const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

async function logVisit(url: string, hostKey: string): Promise<Stats | null> {
  const cookie = 'vercount_uv_' + hostKey + '=1';
  let isNewUv = true;
  try {
    isNewUv = !document.cookie.split(';').some(item => item.trim() === cookie);
    if (isNewUv) document.cookie = cookie + '; path=/; max-age=31536000; samesite=lax';
  } catch { /* Cookies may be disabled. */ }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch('https://events.vercount.one/api/v2/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, isNewUv }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const payload = await response.json();
    const data = payload?.data ?? payload;
    if (!isCount(data?.page_pv) || !isCount(data?.site_pv)) return null;
    return { daily: data.page_pv, total: data.site_pv };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export function SiteVisitStats() {
  const [stats, setStats] = useState<Partial<Stats>>({});
  useEffect(() => {
    const { hostname, protocol, origin } = window.location;
    if (!['http:', 'https:'].includes(protocol) ||
      ['', 'localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(hostname)) return;

    const date = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date());
    const canonicalOrigin = hostname === 'www.jxbaoyan.top' ? 'https://jxbaoyan.top' : origin;
    const dailyUrl = canonicalOrigin + '/__daily/' + date;
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey) ?? 'null');
      if (isCount(cached?.total) && isCount(cached.daily)) {
        setStats({ daily: cached.date === date ? cached.daily : undefined, total: cached.total });
      }
    } catch { /* Ignore unavailable or corrupted cache. */ }

    // Keep the settled promise too, so remounting the footer never logs twice.
    let request = requests.get(dailyUrl);
    if (!request) {
      request = logVisit(dailyUrl, new URL(canonicalOrigin).hostname);
      requests.set(dailyUrl, request);
    }
    let active = true;
    request.then(result => {
      if (!active || !result) return;
      setStats(result);
      try {
        localStorage.setItem(cacheKey, JSON.stringify({ date, ...result }));
      } catch { /* Live counts still work with storage disabled. */ }
    });
    return () => { active = false; };
  }, []);

  return <div className="visit-stats" role="group" aria-label="站点访问统计">
    <Eye size={15} aria-hidden="true" />
    <span>今日访问 <b>{stats.daily?.toLocaleString('zh-CN') ?? '--'}</b></span>
    <span aria-hidden="true">·</span>
    <span>总访问 <b>{stats.total?.toLocaleString('zh-CN') ?? '--'}</b></span>
  </div>;
}
