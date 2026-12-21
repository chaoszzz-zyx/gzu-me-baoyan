'use client';

import { Eye } from 'lucide-react';
import { useEffect, useState } from 'react';

type Stats = { daily: number; total: number };
const cacheKey = 'gzu-me-baoyan:visit-stats';
const sessionKey = 'gzu-me-baoyan:visit-session-date';
const endpoint = 'https://events.vercount.one/api/v2/log';
const requests = new Map<string, Promise<Stats | null>>();
const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

function readCache(): (Stats & { date: string }) | null {
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey) ?? 'null');
    if (typeof cached?.date === 'string' && isCount(cached.daily) && isCount(cached.total)) {
      return cached;
    }
  } catch { /* Storage unavailable or corrupted. */ }
  return null;
}

function hasCookie(name: string, value: string) {
  try {
    return document.cookie.split(';').some(item => item.trim() === name + '=' + value);
  } catch { return false; }
}

function setCookie(name: string, value: string, seconds: number, hostKey: string) {
  const domain = hostKey === 'gzujxyantu.com' ? '; domain=gzujxyantu.com' : '';
  try {
    document.cookie = name + '=' + value + '; path=/; max-age=' + seconds + '; samesite=lax' + domain;
  } catch { /* Cookies may be disabled. */ }
}

async function loadStats(url: string, date: string, hostKey: string): Promise<Stats | null> {
  const uvCookie = 'vercount_uv_' + hostKey;
  let increment = true;
  try {
    increment = sessionStorage.getItem(sessionKey) !== date;
    if (increment) sessionStorage.setItem(sessionKey, date);
  } catch { /* Only the in-memory request guard is available. */ }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const response = increment
      ? await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url, isNewUv: !hasCookie(uvCookie, '1') }),
          keepalive: true,
          signal: controller.signal,
        })
      : await fetch(endpoint + '?url=' + encodeURIComponent(url), {
          method: 'GET', cache: 'no-store', signal: controller.signal,
        });
    if (!response.ok) throw new Error('Vercount request failed');
    const payload = await response.json();
    if (payload?.status && payload.status !== 'success') throw new Error('Vercount rejected request');
    if (increment) setCookie(uvCookie, '1', 31536000, hostKey);
    const data = payload?.data ?? payload;
    if (!isCount(data?.page_pv) || !isCount(data?.site_pv)) return null;
    const result = { daily: data.page_pv, total: data.site_pv };
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ date, ...result }));
    } catch { /* Live counts still work with storage disabled. */ }
    return result;
  } catch {
    if (increment) {
      try {
        if (sessionStorage.getItem(sessionKey) === date) sessionStorage.removeItem(sessionKey);
      } catch { /* Storage may be disabled. */ }
    }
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

    const canonicalOrigin = hostname === 'www.gzujxyantu.com' ? 'https://gzujxyantu.com' : origin;
    const hostKey = new URL(canonicalOrigin).hostname;
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    });
    let timer: number;
    let activeUrl: string | undefined;

    function refresh() {
      window.clearTimeout(timer);
      const now = new Date();
      const date = formatter.format(now);
      const dailyUrl = canonicalOrigin + '/__daily/' + date;
      activeUrl = dailyUrl;
      const cached = readCache();
      if (cached) {
        setStats({ daily: cached.date === date ? cached.daily : undefined, total: cached.total });
      }

      // Keep settled promises too, so remounting the footer never logs twice.
      let request = requests.get(dailyUrl);
      if (!request) {
        request = loadStats(dailyUrl, date, hostKey);
        requests.set(dailyUrl, request);
      }
      request.then(result => {
        if (activeUrl === dailyUrl && result) setStats(result);
      });

      const nextMidnight = Date.parse(date + 'T00:00:00+08:00') + 86400000;
      timer = window.setTimeout(refresh, nextMidnight - now.getTime());
    }

    function onPageShow(event: PageTransitionEvent) {
      // Restoring a document from the back/forward cache skips React mounting.
      if (event.persisted) {
        if (activeUrl) requests.delete(activeUrl);
        refresh();
      }
    }

    refresh();
    window.addEventListener('pageshow', onPageShow);
    return () => {
      activeUrl = undefined;
      window.clearTimeout(timer);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  return <div className="visit-stats" role="group" aria-label="站点访问统计">
    <Eye size={15} aria-hidden="true" />
    <span>今日访问 <b>{stats.daily?.toLocaleString('zh-CN') ?? '--'}</b></span>
    <span aria-hidden="true">·</span>
    <span>总访问 <b>{stats.total?.toLocaleString('zh-CN') ?? '--'}</b></span>
  </div>;
}
