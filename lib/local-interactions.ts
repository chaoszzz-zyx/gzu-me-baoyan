'use client';

import { useSyncExternalStore } from 'react';
import { basePath } from './paths';

type Kind = 'likes' | 'bookmarks';
const empty = '[]';
const changeEvent = 'gzu-baoyan:interactions';
const keyFor = (kind: Kind) => 'gzu-baoyan:' + basePath + ':' + kind;
const fallback = new Map<string, string>();

function read(key: string) {
  if (fallback.has(key)) return fallback.get(key)!;
  try { return localStorage.getItem(key) ?? empty; }
  catch { return empty; }
}

function idsFrom(snapshot: string): string[] {
  try {
    const value: unknown = JSON.parse(snapshot);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch { return []; }
}

function subscribe(notify: () => void) {
  window.addEventListener('storage', notify);
  window.addEventListener(changeEvent, notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener(changeEvent, notify);
  };
}

export function useLocalIds(kind: Kind) {
  const snapshot = useSyncExternalStore(subscribe, () => read(keyFor(kind)), () => empty);
  return idsFrom(snapshot);
}

export function toggleLocalId(kind: Kind, id: string) {
  const key = keyFor(kind);
  const ids = new Set(idsFrom(read(key)));
  const active = !ids.delete(id);
  if (active) ids.add(id);
  const value = JSON.stringify([...ids]);
  let persisted = true;
  try {
    localStorage.setItem(key, value);
    fallback.delete(key);
  } catch {
    persisted = false;
    fallback.set(key, value);
  }
  window.dispatchEvent(new Event(changeEvent));
  return { active, persisted };
}
