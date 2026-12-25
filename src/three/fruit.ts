/** Fruit and meat with the small details that make them look real. */
import * as T from 'three';
import { fbm3, rnd } from './noise';
import { ball, build, faced, finish, join, leaf, sweep } from './shapes';

type V3 = [number, number, number];
const TAU = Math.PI * 2, memo = new Map<string, T.BufferGeometry>(), once = (k: string, f: () => T.BufferGeometry) => { let g = memo.get(k); if (!g) { g = f(); memo.set(k, g); } return g.clone(); };
/** outline of a strawberry from the shoulders (t = 0) to the tip (t = 1): [radius, height] */
const line = (t: number): [number, number] => [0.64 * Math.max(0, Math.sin(Math.PI * Math.min(1, t) ** 0.6)) ** 0.78, 0.56 - 1.52 * t - 0.16 * Math.max(0, 1 - t / 0.1) ** 2];
const SEEDS = 96;
/** where the seeds sit */
const pips = (seed: number) => { const r = rnd(seed + 40); return Array.from({ length: SEEDS }, (_, k) => { const t = 0.13 + 0.8 * ((k + 0.5) / SEEDS) ** 0.9, a = k * 2.39996 + (r() - 0.5) * 0.25; return { t, a }; }); };
const bend = (seed: number) => { const a = (seed * 1.9) % TAU, k = 0.05 + ((seed * 0.37) % 1) * 0.07; return (p: V3): V3 => { const d = (p[1] + 0.2) ** 2 * k * 2; return [p[0] + Math.cos(a) * d, p[1], p[2] + Math.sin(a) * d]; }; };
/** the berry itself, with a dimple for every seed. half = cut lengthwise, flat side at z = 0 facing away */
export const strawberry = (seed = 1, half = false) => once(`sb${seed}${half}`, () => {
  const N = 44, M = 30, B = bend(seed), S = pips(seed).map(({ t, a }) => { const [r, y] = line(t); return [Math.cos(a) * r, y, Math.sin(a) * r] as V3; }), pos: number[] = [], uv: number[] = [], mk: number[] = [], idx: number[] = [], lump = (a: number, t: number) => 1 + 0.05 * Math.sin(a * 2 + seed) * (1 - t) + 0.035 * Math.sin(a * 3 + seed * 2.1);
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const t = (j / M) ** 0.94, a = (i / N) * TAU, [r0, y] = line(t), r = r0 * lump(a, t), p: V3 = [Math.cos(a) * r, y, Math.sin(a) * r]; let dip = 0; for (const s of S) { const d = (p[0] - s[0]) ** 2 + (p[1] - s[1]) ** 2 + (p[2] - s[2]) ** 2; if (d < 0.02) dip = Math.max(dip, Math.exp(-d / 0.0032)); } const k = 1 - (dip * 0.045) / Math.max(0.12, r0); let q = B([p[0] * k, p[1], p[2] * k]); if (half) q = [q[0], q[1], Math.max(0, q[2])]; pos.push(...q); uv.push(a * 0.5 + seed, t * 1.6); mk.push(1 - dip * 0.22, Math.max(0, 1 - t / 0.13) ** 1.3 * 0.85, 0); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  if (half) { const c = pos.length / 3; for (let j = 0; j <= M; j++) for (const s of [-1, 0, 1]) { const [r, y] = line((j / M) ** 0.94), q = B([s * r * lump(s < 0 ? Math.PI : 0, j / M), y, 0]); pos.push(q[0], q[1], -0.004); uv.push(s, j / M); mk.push(1, 0, 0); } for (let j = 0; j < M; j++) for (let i = 0; i < 2; i++) { const a = c + j * 3 + i, b = a + 3; idx.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = build(pos, uv, mk, idx); return half ? faced(g, (p, n) => [p[0] / 0.66, (p[1] + 0.2) / 0.78, n[2] < -0.9 && p[2] < 0 ? 1 : 0]) : g;
});
/** the seeds, one little drop in each dimple */
export const berrySeeds = (seed = 1, half = false) => once(`ss${seed}${half}`, () => { const B = bend(seed), one = finish(ball(0.017, 0.01, 0.03, { seg: 6, rough: 0 }), null, null); return join(pips(seed).filter(({ a }) => !half || Math.sin(a) > 0.12).map(({ t, a }) => { const [r, y] = line(t), [r2, y2] = line(t + 0.02), q = B([Math.cos(a) * r * 0.982, y, Math.sin(a) * r * 0.982]), tilt = Math.atan2(r2 - r, y - y2); return { g: one, at: q, rot: [Math.PI / 2 - tilt * 0, -a + Math.PI / 2, 0] as V3 }; })); });
/** the green star on top, with a bit of stalk */
export const calyx = (seed = 1, half = false) => once(`cx${seed}${half}`, () => { const r = rnd(seed + 5), n = 9, up = 0.42; return join([...Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU + r() * 0.4, L = 0.42 + r() * 0.16; return { g: leaf(L, 0.16, { seed: k + seed, seg: 7, cup: 0.35, curl: -0.55 + r() * 0.5, wavy: 0.03, tip: 1 }), at: [Math.cos(a) * L * 0.46, up + 0.05 + r() * 0.03, -Math.sin(a) * L * 0.46] as V3, rot: [0, a, 0.1 + r() * 0.25] as V3, keep: !half || Math.sin(a) < 0.25 }; }).filter((q) => q.keep), { g: sweep((t) => [t * t * 0.12, up + t * 0.34, 0], () => [0.028, 0.028], 6, 7, { up: [0, 0, 1] }), at: [0, 0, 0] as V3 }]); });

/** a torn, uneven piece of cooked meat: soft corners, long fibres, a few creases */
export const meat = (w: number, h: number, d: number, seed = 1, seg = 20) => once(`mt${w}|${h}|${d}|${seed}|${seg}`, () => { const S = seed * 11.7, r = rnd(seed * 3 + 1), tap = (r() - 0.5) * 0.5, tw = (r() - 0.5) * 0.7, g = ball(1, 1, 1, { seg, rough: 0 });
  return finish(g, (p) => { const q = p.map((v) => Math.sign(v) * Math.abs(v) ** 0.52) as V3, l = 1 + tap * q[0], c = Math.cos(tw * q[0]), s = Math.sin(tw * q[0]); let y = q[1] * l, z = q[2] * l; [y, z] = [y * c - z * s, y * s + z * c]; const big = (k: number) => (fbm3(q[0] * 0.9 + S + k, y * 0.9 + k * 2, z * 0.9 - S, 2) - 0.5) * 0.8, fib = (fbm3(q[0] * 0.7 + S, y * 5 + k2(z), z * 5, 2) - 0.5) * 0.24, crease = -0.16 * Math.max(0, 1 - Math.abs(fbm3(q[0] * 1.3 - S, y * 1.3, z * 1.3 + S, 2) - 0.5) * 22), m = 1 + fib + crease; return [(q[0] + big(1)) * w * 0.5 * m, (y + big(5)) * h * 0.5 * m, (z + big(9)) * d * 0.5 * m]; }, (p, n) => [1, 0, Math.min(1, Math.max(0, n[1]) * 0.5 + 0.55 * Math.max(0, fbm3(p[0] * 2 + S, p[1] * 2, p[2] * 2, 2) - 0.45) * 3)], (p) => [p[0] * 0.55 + p[2] * 0.2, p[2] * 1.5 + p[1] * 1.9]); });
const k2 = (z: number) => z * 0.4;
