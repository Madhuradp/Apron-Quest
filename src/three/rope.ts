/** Ropes, piped lines and cut-out shapes that several scenes share. */
import * as T from 'three';
import { clamp, lerp } from '../core/util';
import { MAN, boatAt } from '../play/guides';
import type { Surf } from './mat';
import { ball, build, masked } from './shapes';
import { mesh } from './stuff';

const TAU = Math.PI * 2;
export interface Rope { /** half thickness in world units */ w: number; /** ridges, for a star nozzle */ lobes?: number; /** height against width, 1 = round */ flat?: number; /** height of what it lies on */ base?: (x: number, z: number) => number; /** when two parts cross: the later one on top, or the ends */ over?: 'late' | 'ends' | null; /** thickness along the way, 0 to 1 */ body?: (t: number) => number; /** planned length, so the thickness is right while it is still being drawn */ full?: number; sides?: number }
/** a rope through the given points (x, y in game units, and a thickness factor). It climbs over itself where it crosses */
export function rope(raw: number[][], o: Rope): T.BufferGeometry {
  let p = raw.map((q) => [q[0] / 100, q[1] / 100, q[2] ?? 1]); const w = o.w, base = o.base ?? (() => 0);
  if (p.length < 2 || p.every((q) => Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) < w * 0.5)) { const [x, z, k] = p[0]; const b = ball(w * 1.9 * k, w * 1.25 * k, w * 1.9 * k, { seg: 16, rough: 0.02, flat: 0.5 }); b.translate(x, base(x, z) + w * 0.7 * k, z); return b; }
  for (let s = 0; s < 2; s++) p = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return i && i < p.length - 1 ? [(a[0] + q[0] * 2 + b[0]) / 4, (a[1] + q[1] * 2 + b[1]) / 4, (a[2] + q[2] * 2 + b[2]) / 4] : q; });
  let L = 0; const at = [0]; for (let i = 1; i < p.length; i++) at.push((L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))); const n = Math.max(3, Math.min(230, Math.round(L / Math.max(0.05, w * 0.5)))), ds = L / n, c: number[][] = []; for (let i = 0, j = 0; i <= n; i++) { const d = i * ds; while (j < p.length - 2 && at[j + 1] < d) j++; const k = clamp((d - at[j]) / Math.max(1e-5, at[j + 1] - at[j])); c.push([0, 1, 2].map((a) => lerp(p[j][a], p[j + 1][a], k))); }
  const full = Math.max(L, o.full ?? L), thick = c.map((q, i) => w * q[2] * (o.body ? o.body((i * ds) / full) : 1)), lift = new Float32Array(n + 1);
  if (o.over !== null) { const rank = (i: number) => (o.over === 'ends' ? Math.abs((i * ds) / full - 0.5) * 1000 + i * 0.001 : i), raw2 = new Float32Array(n + 1), gap = Math.ceil((w * 3.4) / ds); for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { if (Math.abs(i - j) < gap || rank(j) > rank(i)) continue; const d = Math.hypot(c[i][0] - c[j][0], c[i][1] - c[j][1]), r = (thick[i] + thick[j]) * 0.92; if (d < r) raw2[i] = Math.max(raw2[i], Math.sqrt(r * r - d * d)); } const reachW = Math.ceil((w * 4.2) / ds); for (let i = 0; i <= n; i++) if (raw2[i] > 0) for (let j = Math.max(0, i - reachW); j <= Math.min(n, i + reachW); j++) { const q = 1 - Math.abs(i - j) / (reachW + 1); lift[j] = Math.max(lift[j], raw2[i] * q * q * (3 - 2 * q)); } }
  const m = o.sides ?? (o.lobes ? o.lobes * 4 : w > 0.18 ? 16 : 10), flat = o.flat ?? 1, pos: number[] = [], uv: number[] = [], mk: number[] = [], ix: number[] = [], y0 = c.map(([x, z], i) => base(x, z) + thick[i] * flat * (flat < 0.95 ? 0.75 : 0.96) + lift[i]); for (let s = 0; s < 2; s++) for (let i = 1; i < n; i++) y0[i] = (y0[i - 1] + y0[i] * 2 + y0[i + 1]) / 4;
  for (let i = 0; i <= n; i++) { const a = c[Math.max(0, i - 1)], b = c[Math.min(n, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, sx = -dz / l, sz = dx / l, sl = (y0[Math.min(n, i + 1)] - y0[Math.max(0, i - 1)]) / l, end = Math.min(i, n - i) * ds, e = end >= thick[i] ? 1 : Math.sqrt(Math.max(0, 1 - (1 - end / thick[i]) ** 2)), R = Math.max(0.004, thick[i] * e); for (let j = 0; j < m; j++) { const q = (j / m) * TAU, k = o.lobes ? 1 + 0.17 * Math.cos(q * o.lobes) : 1, u = Math.cos(q) * R * k, v = Math.sin(q) * R * k * flat; pos.push(c[i][0] + sx * u - (dx / l) * v * sl * 0.6, y0[i] + v, c[i][1] + sz * u - (dz / l) * v * sl * 0.6); uv.push(i * ds, (j / m) * 2 * Math.PI * w); mk.push(1, 0, 0); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); ix.push(a, a + m, b, b, a + m, b + m); } return build(pos, uv, mk, ix);
}
/** the gingerbread man, flat on the table and as thick as asked */
export function manGeo(th = 0.3, s = 1, puff = 0.05) { const sh = new T.Shape(), q = MAN; q.forEach(([x, y], i) => (i ? sh.lineTo((x / 100) * s, (-y / 100) * s) : sh.moveTo((x / 100) * s, (-y / 100) * s))); const g = new T.ExtrudeGeometry(sh, { depth: th * 0.6, bevelEnabled: true, bevelThickness: th * 0.2, bevelSize: th * 0.24, bevelOffset: -th * 0.1, bevelSegments: 4, curveSegments: 2 }); g.rotateX(-Math.PI / 2); g.translate(0, th * 0.2, 0); void puff; const p = g.getAttribute('position'), v = g.getAttribute('uv'); for (let i = 0; i < p.count; i++) v.setXY(i, p.getX(i) * 0.9 + p.getY(i) * 0.3, p.getZ(i) * 0.9); return masked(g); }
/** flat dough of a cheese boat, with pointed tips */
const BOAT = Array.from({ length: 721 }, (_, i) => { const [x, y] = boatAt((i / 720) * Math.PI * 2); return [Math.atan2(y, x), Math.hypot(x, y) / 100]; });
/** distance from the middle to the edge in direction a */
export const boatRim = (k = 1) => (a: number) => { const q = Math.atan2(Math.sin(a), Math.cos(a)); let best = 0, d = 9; for (let i = 0; i < 721; i += 6) { const e = Math.abs(BOAT[i][0] - q); if (e < d) { d = e; best = i; } } for (let i = Math.max(0, best - 6); i <= Math.min(720, best + 6); i++) { const e = Math.abs(BOAT[i][0] - q); if (e < d) { d = e; best = i; } } return BOAT[best][1] * k; };
/** thick in the belly, thin at the ends */
export const pretzelBody = (t: number) => 0.62 + 0.5 * Math.sin(Math.PI * clamp(t)) ** 1.4;
export const GINGER: Partial<Surf> = { rough: 0.86, wet: 0.04, bump: 0.75, kind: 2, ns: 1.5, sss: 0.2, patch: 0.7, speck: 0.12 };

/** drawn lines laid over a finished dish */
export const drawn = (strokes: number[][][], w: number, base: (x: number, z: number) => number, m: T.Material) => { const g = new T.Group(); for (const s of strokes) if (s.length) g.add(mesh(rope(s, { w, flat: 0.55, base, over: null }), m)); return g; };
