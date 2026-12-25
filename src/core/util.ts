/** Small helpers shared by the whole app. */
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const TAU = Math.PI * 2;
export const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const avg = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
export const sd = (a: number[]) => { const m = avg(a); return Math.sqrt(avg(a.map((v) => (v - m) ** 2))); };
export const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** Repeatable random numbers, so the same food always looks the same. */
export function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export function shuffle<T>(arr: T[], r = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const Q = ['', '\u00bc', '\u00bd', '\u00be'];
/** 1.7 -> "1\u00be": short times are written the way people say them. */
const quarter = (m: number) => { const q = Math.round(m * 4), w = Math.floor(q / 4); return `${w || ''}${Q[q % 4]}`; };
const secs = (m: number) => Math.round((m * 60) / 5) * 5;
/** 90 -> "1 h 30 min" */
export function mins(m: number): string {
  if (m >= 60 * 24) { const d = Math.round(m / 1440); return d === 1 ? 'overnight' : `${d} days`; }
  if (m < 0.97) return `${secs(m)} sec`;
  if (m < 60) return `${m < 10 ? quarter(m) : Math.round(m)} min`;
  const h = Math.floor(m / 60), r = Math.round(m % 60);
  return r ? `${h} h ${r} min` : `${h} h`;
}
export const range = (a: number, b: number) => {
  const A = mins(a), B = mins(b); if (A === B) return A;
  if (b < 0.97) return `${secs(a)}\u2013${secs(b)} sec`;
  if (b < 60 && a >= 0.97) return `${A.replace(' min', '')}\u2013${B}`;
  if (a >= 60 && a % 60 === 0 && b % 60 === 0) return `${a / 60}\u2013${b / 60} h`;
  return `${A} to ${B}`;
};
export const clock = (m: number) => {
  const neg = m < 0 ? '-' : ''; m = Math.abs(m);
  if (m >= 60) return `${neg}${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')} h`;
  return `${neg}${Math.floor(m)}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')}`;
};
