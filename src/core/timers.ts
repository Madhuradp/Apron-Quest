/** Kitchen timers for real cooking. They keep real time, survive a closed page, and several can run at once. */
import { useEffect, useState } from 'preact/hooks';
import { sfx, wake } from './sound';
import { disk } from './store';

export interface Timer { id: string; name: string; /** first ring: start checking */ from: number; /** second ring: time is up */ to: number; rung: 0 | 1 | 2; quiet?: boolean }
const KEY = 'aq:timers', subs = new Set<() => void>(); let list: Timer[] = [], beat = 0, last = 0;
try { list = JSON.parse(disk.get(KEY) || '[]').filter((t: Timer) => t.to > Date.now() - 3600000); } catch { list = []; }
const tell = () => { disk.set(KEY, JSON.stringify(list)); subs.forEach((f) => f()); };
export const timers = () => list;
export const ringing = (t: Timer) => t.rung > 0 && !t.quiet;
function tick() {
  const now = Date.now(); let news = false;
  for (const t of list) { const r = now >= t.to ? 2 : now >= t.from ? 1 : 0; if (r > t.rung) { t.rung = r; t.quiet = false; news = true; } }
  if (list.some(ringing) && now - last > 1700) { last = now; wake(); sfx('bell'); try { navigator.vibrate?.([180, 90, 180]); } catch { /* not a phone */ } }
  if (news) tell(); else subs.forEach((f) => f()); run();
}
function run() { clearTimeout(beat); if (list.length) beat = window.setTimeout(tick, 250); }
run();
const MIN = 60000;
export function startTimer(name: string, a: number, b = a) { const now = Date.now(); list = [...list, { id: now.toString(36) + list.length, name, from: now + a * MIN, to: now + Math.max(a, b) * MIN, rung: 0 }]; tell(); run(); }
export function moreTime(id: string, m = 1) { const now = Date.now(); list = list.map((t) => (t.id === id ? { ...t, from: Math.max(t.from, now) + m * MIN, to: Math.max(t.to, now) + m * MIN, rung: 0, quiet: false } : t)); tell(); run(); }
export function quiet(id: string) { list = list.map((t) => (t.id === id ? { ...t, quiet: true } : t)); tell(); }
export function stopTimer(id: string) { list = list.filter((t) => t.id !== id); tell(); run(); }
export function stopAll() { list = []; tell(); run(); }
export function useTimers(): Timer[] { const [, set] = useState(0); useEffect(() => { const f = () => set((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return list; }
/** 372000 -> "6:12" */
export const left = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), q = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}`; };
