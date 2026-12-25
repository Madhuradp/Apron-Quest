/** Things you flip in a pan. Each has a top, an underside and a rim that colour separately. */
import * as T from 'three';
import type { FlipShape } from '../core/types';
import { clamp } from '../core/util';
import { ramp } from './foods3';
import { Surf, foodMat } from './mat';
import { fbm3 } from './noise';
import { ball, block, finish, join, slab } from './shapes';
import { piece } from './foods3';
import { iron, mesh, turned } from './stuff';
import { EGG, friedEgg } from './vessel3';

const HUE: Record<FlipShape, string[]> = { pancake: ['#f6e6b4', '#f3d592', '#d08a38', '#7e4218'], crepe: ['#f7ecca', '#f4dfa6', '#d99a4c', '#86491b'], patty: ['#b8443a', '#9c5a44', '#5e3422', '#2f1910'], chicken: ['#eeb3a2', '#eed8b8', '#cc8a42', '#7a3e1a'], tortilla: ['#f3e4b0', '#f2daa0', '#cf9348', '#6a3a18'], naan: ['#f5e8cc', '#f4dfb4', '#cf8f48', '#4e2a14'], paratha: ['#ead09c', '#e6c07c', '#b9762f', '#643414'], sandwich: ['#f5e5bc', '#f0d08a', '#cf8a34', '#6f3a14'], bun: ['#f9ebc6', '#f3d99a', '#cf8f40', '#6f3a14'], toast: ['#f5e5bc', '#f0d08a', '#cf8a34', '#6f3a14'], paneer: ['#fbf5e6', '#f8e8c2', '#d9a04c', '#8a5024'], dosa: ['#f9f1dc', '#f5dea2', '#cf8a38', '#74401a'], round: ['#f5e8cc', '#f0d8a2', '#cf8f42', '#6f3a14'], gyoza: ['#f7f0e0', '#f3e3bf', '#cf9444', '#6f3a14'], egg: EGG.c.slice(0, 4), bacon: ['#d8766a', '#c8643e', '#9c3c1e', '#4e1e0e'], souffle: ['#fbf1cf', '#f8e4ac', '#dca04c', '#84491c'], tako: ['#f6e9c4', '#efd28c', '#c8833a', '#6a3514'] };
const SURF: Partial<Record<FlipShape, Partial<Surf>>> = { pancake: { patch: 0.85, bump: 0.45, rough: 0.55, wet: 0.22, sss: 0.45, ns: 0.75 }, crepe: { patch: 1.2, bump: 0.15, wet: 0.3, sss: 0.6, ns: 0.7 }, dosa: { patch: 1.3, bump: 0.35, rough: 0.45, wet: 0.35, ns: 0.9, sss: 0.5 }, patty: { patch: 1.1, bump: 2.6, ns: 1.5, rough: 0.45, wet: 0.75, sss: 0.15, speck: 0.12 }, chicken: { patch: 1.6, bump: 0.6, ns: 0.7, rough: 0.4, wet: 0.7, sss: 0.45 }, tortilla: { patch: 2.6, bump: 0.5, ns: 1.5, rough: 0.8, wet: 0.05, kind: 1 }, naan: { patch: 2.8, bump: 0.5, ns: 1.1, rough: 0.75, wet: 0.08 }, paratha: { patch: 2.2, bump: 0.8, ns: 1.2, rough: 0.55, wet: 0.4 }, paneer: { patch: 1.2, bump: 0.3, rough: 0.5, wet: 0.35, edge: 0.8 }, gyoza: { patch: 0.9, bump: 0.12, rough: 0.4, wet: 0.45, sss: 0.6 }, egg: { ...EGG }, bacon: { ...piece('bacon').surf }, souffle: { patch: 0.8, bump: 0.3, rough: 0.6, wet: 0.12, sss: 0.6, ns: 0.8, kind: 1 }, tako: { patch: 1.5, bump: 0.35, rough: 0.4, wet: 0.5, sss: 0.45, ns: 0.9 } };
const BREAD: Partial<Surf> = { patch: 0.9, bump: 0.55, kind: 1, ns: 3.2, rough: 0.85, wet: 0.08, sss: 0.3, edge: 0.6 };
/** outline of a slice of tin loaf, 1 = half width */
export const slice = (a: number) => { const c = Math.cos(a), s = Math.sin(a), k = 1 / (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** 0.2; return k * (s < 0 && Math.abs(c) > 0.55 ? 1.05 : 0.96) * 0.95; };
/** geometry with radius 1, so it can be scaled to size */
function geo(sh: FlipShape, seed: number): T.BufferGeometry {
  const w = (a: number, k: number, f = 1.3) => 1 + (fbm3(Math.cos(a) * f + seed * 5, Math.sin(a) * f, seed, 3) - 0.5) * k;
  if (sh === 'pancake' || sh === 'round') return slab((a) => w(a, 0.07), 0.15, { seg: 60, rings: 8, soft: 0.16, top: (x, z, k) => 0.035 * (1 - k * k) });
  if (sh === 'crepe' || sh === 'dosa') return slab((a) => w(a, 0.05, 2), 0.018, { seg: 72, rings: 12, soft: 0.03, top: (x, z, k) => 0.012 * fbm3(x * 3 + seed, z * 3, 2, 3) });
  if (sh === 'tortilla' || sh === 'naan' || sh === 'paratha') { const nn = sh === 'naan'; return slab((a) => { const c = Math.cos(a); return w(a, 0.08) * (nn ? (0.8 + 0.09 * c + 0.2 * c * c) : 1); }, nn ? 0.07 : 0.05, { seg: 72, rings: 14, soft: 0.07, top: (x, z, k) => (nn ? 0.12 : sh === 'paratha' ? 0.05 : 0.07) * Math.max(0, fbm3(x * 2.4 + seed * 3, z * 2.4, seed, 3) - 0.38) * 2 * (1 - k ** 6) }); }
  if (sh === 'patty') return finish(slab((a) => w(a, 0.24, 2.6), 0.24, { seg: 72, rings: 12, soft: 0.2 }), (p) => { const k = 0.05; return [p[0] + (fbm3(p[0] * 6, p[1] * 6 + seed, p[2] * 6, 2) - 0.5) * k, p[1] + (fbm3(p[0] * 7 + 9, p[1] * 7, p[2] * 7 + seed, 2) - 0.5) * k * 1.5, p[2] + (fbm3(p[0] * 6, p[1] * 6, p[2] * 6 + 5 + seed, 2) - 0.5) * k]; }, null);
  if (sh === 'chicken') return slab((a) => { const c = Math.cos(a), n = Math.sin(a); return w(a, 0.16) * (0.74 + 0.17 * c + 0.12 * c * c - 0.05 * n * c); }, 0.4, { seg: 64, rings: 12, soft: 0.42, top: (x, z, k) => 0.07 * (1 - k * k) + 0.07 * (fbm3(x * 2 + seed, z * 2, 4, 2) - 0.5) });
  if (sh === 'paneer') return block(2, 0.62, 1.6, { r: 0.1, seg: 6, rough: 0.02, seed });
  if (sh === 'gyoza') { const g = piece('gyoza').geos[seed % 3].clone(); g.scale(1.45, 1.45, 1.45); g.rotateY(0.1); return g; }
  if (sh === 'egg') return friedEgg(seed, 1);
  if (sh === 'bacon') { const g = piece('bacon').geos[seed % 4].clone(); return g; }
  if (sh === 'souffle') return slab((a) => w(a, 0.05), 0.62, { seg: 60, rings: 12, soft: 0.2, top: (x, z, k) => 0.06 * (1 - k * k) + 0.02 * (fbm3(x * 2 + seed, z * 2, 1, 2) - 0.5) });
  if (sh === 'tako') return ball(1, 0.97, 1, { seed, seg: 34, rough: 0.03, f: 1.5 });
  if (sh === 'bun') return slab((a) => w(a, 0.02), 0.5, { seg: 60, rings: 12, soft: 0.5, top: (x, z, k) => 0.2 * (1 - k * k) });
  return slab(slice, sh === 'sandwich' ? 0.42 : 0.24, { seg: 72, rings: 8, soft: 0.07 });
}
const rndOf = (s: number) => { let a = s * 9301 + 49297; return () => { a = (a * 9301 + 49297) % 233280; return a / 233280; }; };
/** a heavy iron plate with half-round hollows */
export function takoPan(at: [number, number][], R: number, top = 0.86) { const g = new T.Group(), sh = new T.Shape(); sh.absarc(0, 0, 4.12, 0, Math.PI * 2, false); for (const [x, z] of at) { const h = new T.Path(); h.absarc(x, -z, R, 0, Math.PI * 2, true); sh.holes.push(h); } const p = new T.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 48 }); p.rotateX(-Math.PI / 2); g.add(mesh(p, iron(), { at: [0, top - 0.15, 0] }), mesh(turned([[4.1, top], [4.16, top + 0.1], [4.24, top + 0.1], [4.2, top - 0.2], [3.7, -0.15], [0, -0.2]], 96), iron())); const cup = turned(Array.from({ length: 14 }, (_, i) => { const a = (i / 13) * Math.PI * 0.5; return [Math.sin(a) * R * 1.02, -Math.cos(a) * R * 0.96] as [number, number]; }), 48); for (const [x, z] of at) g.add(mesh(cup, iron(), { at: [x, top, z] })); return g; }
export class Flip3 {
  g = new T.Group(); m: T.Mesh; u: any; cheese: T.Mesh | null = null; extra: T.Mesh | null = null;
  constructor(public sh: FlipShape, seed = 1) {
    const bread = sh === 'sandwich' || sh === 'toast' || sh === 'bun', s: Surf = { c: ramp(HUE[sh]), rough: 0.5, wet: 0.3, bump: 0.3, sss: 0.4, patch: 1, ...(SURF[sh] ?? (bread ? BREAD : {})), sides: true }, mt = foodMat(s, false); this.m = mesh(geo(sh, seed), mt); this.u = mt.userData.u; this.u.uFx.value.set(0, seed * 0.37, 1, 0.4); this.g.add(this.m);
    if (sh === 'sandwich') { this.extra = mesh(finish(slab((a) => slice(a) * (1.0 + 0.045 * Math.sin(a * 9 + seed)), 0.1, { seg: 72, soft: 0.05 }), null, null), foodMat({ c: ramp(['#f2b64a', '#f0ad3c', '#c98030']), rough: 0.3, wet: 0.7, sss: 0.7, bump: 0.1 }, false)); this.g.add(this.extra); }
    if (sh === 'tako') { /* before the first turn only the wet top shows, level with the pan */ const g = slab((a) => 1.12 * (1 + 0.09 * Math.sin(a * 5 + seed) + 0.05 * Math.sin(a * 9 + seed * 2)), 0.05, { seg: 72, rings: 10, soft: 0.05, bottom: false, top: (x, z) => 0.03 * (fbm3(x * 2 + seed, z * 2, 3, 2) - 0.5) }); this.extra = mesh(g, foodMat({ c: ramp(['#f3e2b2', '#f1dca0', '#dca24c']), rough: 0.25, wet: 0.7, sss: 0.6, bump: 0.1 }, false)); this.bits = new T.Group(); const q = rndOf(seed), P = piece('octopus'), O = foodMat({ ...P.surf, c: P.surf.c }, false); for (let i = 0; i < 3; i++) { const o = mesh(P.geos[(seed + i) % 4], O, { at: [Math.cos(i * 2.1 + seed) * 0.42, 0.12, Math.sin(i * 2.1 + seed) * 0.42], rot: [q() * 0.5, q() * 6, 0] }); o.scale.setScalar(0.62); this.bits.add(o); } for (const [id, n] of [['springonion', 3], ['benishoga', 2]] as const) { const Q = piece(id), M = foodMat({ ...Q.surf, c: Q.surf.c }, false, true); for (let i = 0; i < n; i++) { const a = q() * 6.28, d = 0.25 + q() * 0.5, o = mesh(Q.geos[i % Q.geos.length], M, { at: [Math.cos(a) * d, 0.08, Math.sin(a) * d], rot: [0, q() * 6, 0] }); o.scale.setScalar(id === 'springonion' ? 0.6 : 0.42); this.bits.add(o); } } this.bits.visible = false; }
  }
  bits: T.Group | null = null;
  /** a slice of cheese that softens over the edge. k 0..1 */
  melt(k: number) { if (!this.cheese) { this.cheese = mesh(finish(slab((a) => Math.min(0.92 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), 1.24), 0.05, { seg: 56, rings: 10, soft: 0.05 }), (p) => { const d = Math.hypot(p[0], p[2]); return [p[0], p[1] - 0.62 * Math.max(0, d - 0.86) ** 1.3, p[2]]; }, null), foodMat({ c: ramp(['#f3a92c', '#f0a028']), rough: 0.28, wet: 0.7, sss: 0.75, bump: 0.05 }, false)); this.cheese.rotation.y = 0.5; this.g.parent?.add(this.cheese); } this.cheese.visible = k > 0; return this.cheese; }
  /** top = the side facing up before any flip; under = the side in contact first */
  set(o: { r: number; top: number; under: number; rim: number; pits?: number; press?: number; puff?: number }) { this.u.uSides.value.set(Math.min(4.6, o.top), Math.min(4.6, o.under), Math.min(4.6, o.rim), o.pits ?? 0); const p = o.press ?? 1, r = o.r / 100; this.m.scale.set(r, r * (this.sh === 'patty' || this.sh === 'paratha' ? 1 + (1 - p) * 1.6 : 1) * (1 + (o.puff ?? 0) * 1.4), r); if (this.sh === 'bacon') { const [w, h] = piece('bacon').shrink!(Math.max(o.under, o.top)); this.m.scale.set(r * w * 1.42, r * h, r * w); } if (this.extra) this.extra.scale.set(r, r, r); }
  /** half thickness at size r (units) */
  half(r: number) { if (this.sh === 'bacon') return Math.max(r / 100, this.m.scale.y) * 0.17; /* the lowest wave touches the pan */ const h: Partial<Record<FlipShape, number>> = { pancake: 0.09, round: 0.09, crepe: 0.012, dosa: 0.012, tortilla: 0.03, naan: 0.05, paratha: 0.05, patty: 0.13, chicken: 0.25, paneer: 0.31, gyoza: 0.2, bun: 0.27, sandwich: 0.21, toast: 0.12, egg: 0, bacon: 0.09, souffle: 0.33, tako: 0 }; return (h[this.sh]! * r) / 100; }
}
void clamp; void join;
