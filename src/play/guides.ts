/** The lines you follow with your finger when you twist, pipe or draw. In game units: x to the right, y towards you. */
import { TAU } from '../core/util';
import type { TraceWhat } from '../core/types';
export type P2 = [number, number];
export interface Guide { /** each one is a single stroke. One point only = a dot to tap */ strokes: P2[][]; /** half the thickness of what comes out */ w: number; /** how close the finger has to be */ tol: number; /** does speed change the thickness? */ squeeze: boolean }

/** a smooth line through a few points */
export function through(c: P2[], n = 14): P2[] { const o: P2[] = []; for (let i = 0; i < c.length - 1; i++) { const a = c[Math.max(0, i - 1)], b = c[i], d = c[i + 1], e = c[Math.min(c.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t2 + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t3); o.push([f(0), f(1)]); } } o.push(c[c.length - 1]); return o; }
const flip = (p: P2[]): P2[] => p.map(([x, y]) => [-x, y] as P2);

/** up from the belly, round once with its neighbour, over the shoulder, along the bottom, and back the same way */
const half: P2[] = [[-138, 196], [-92, 150], [-34, 104], [30, 62], [34, 14], [-24, -34], [-104, -96], [-196, -178], [-290, -150], [-322, -30], [-276, 100], [-168, 206]];
export const PRETZEL: P2[] = through([...half, [0, 246], ...flip(half).reverse()], 9);
/** where the three spirals sit in the pan */
export const JALEBI: P2[] = [[-182, -92], [182, -92], [0, 196]];
const coil = ([cx, cy]: P2, R = 150, turns = 2.75, s = 0): P2[] => { const N = 84, o: P2[] = []; for (let i = 0; i <= N; i++) { const t = i / N, a = s + t * TAU * turns, r = 16 + t * (R - 16); o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } const e = o[o.length - 1]; for (let k = 1; k <= 7; k++) o.push([e[0] + (cx - e[0]) * (k / 7) * 0.92, e[1] + (cy - e[1]) * (k / 7) * 0.92]); return o; };
const line = (x0: number, y0: number, x1: number, y1: number, n = 16): P2[] => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n] as P2);
/** rim of the cheese boat: the back edge from tip to tip, then the front edge */
export const boatAt = (a: number): P2 => { const c = Math.cos(a), s = Math.sin(a); return [c * 380 * (1 - 0.0 * s), s * 205 * (1 - 0.34 * Math.abs(c) ** 5)]; };
const edge = (a0: number, a1: number, n = 28): P2[] => Array.from({ length: n + 1 }, (_, i) => boatAt(a0 + ((a1 - a0) * i) / n));
/** a wavy cuff between two points */
const wave = (x0: number, y0: number, x1: number, y1: number, amp = 13, w = 3): P2[] => Array.from({ length: 25 }, (_, i) => { const t = i / 24, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), q = Math.sin(t * w * TAU) * amp; return [x0 + dx * t - (dy / l) * q, y0 + dy * t + (dx / l) * q] as P2; });
/** the gingerbread man, as an outline round the middle: head up, arms out. Same shape in 3D */
export const MAN: P2[] = through([[0, -372], [88, -346], [128, -262], [104, -176], [72, -140], [150, -118], [262, -122], [322, -74], [300, -8], [214, 16], [120, 22], [112, 90], [150, 190], [204, 296], [172, 366], [92, 370], [44, 290], [0, 196], [-44, 290], [-92, 370], [-172, 366], [-204, 296], [-150, 190], [-112, 90], [-120, 22], [-214, 16], [-300, -8], [-322, -74], [-262, -122], [-150, -118], [-72, -140], [-104, -176], [-128, -262], [-88, -346], [0, -372]], 6);
export const ICING: P2[][] = [[[-46, -276]], [[46, -276]], through([[-62, -218], [-34, -190], [0, -180], [34, -190], [62, -218]], 6), [[0, -84]], [[0, -14]], [[0, 56]], wave(-246, -112, -232, 8, 12, 2.5), wave(246, -112, 232, 8, 12, 2.5), wave(-196, 268, -84, 300, 12, 2.5), wave(84, 300, 196, 268, 12, 2.5)];
export const ZIG: P2[] = Array.from({ length: 97 }, (_, i) => { const t = i / 96, k = t * 7, f = k - Math.floor(k), up = Math.floor(k) % 2 ? 1 - f : f, e = Math.sqrt(Math.max(0.05, 1 - ((t - 0.5) * 1.75) ** 2)); return [(-0.5 + t) * 520, (up - 0.5) * 520 * e] as P2; });

export function guideFor(what: TraceWhat): Guide {
  switch (what) {
    case 'pretzel': return { strokes: [PRETZEL], w: 36, tol: 62, squeeze: false };
    case 'spiral': return { strokes: JALEBI.map((c, i) => coil(c, 150, 2.75, i * 2.1)), w: 11.5, tol: 40, squeeze: true };
    case 'lines': return { strokes: [-250, -125, 0, 125, 250].map((y) => line(-300, y, 300, y, 22)), w: 25, tol: 54, squeeze: true };
    case 'boat': return { strokes: [edge(Math.PI, TAU), edge(Math.PI, 0)], w: 40, tol: 74, squeeze: false };
    case 'icing': return { strokes: ICING, w: 8.5, tol: 46, squeeze: true };
    case 'zigzag': return { strokes: [ZIG], w: 9, tol: 60, squeeze: true };
    default: return { strokes: [], w: 10, tol: 0, squeeze: true };
  }
}
/** what was drawn, small enough to save */
export const pack = (s: number[][][]) => s.map((p) => { const o: number[][] = []; for (const q of p) { const l = o[o.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 13) o.push(q); } return o.map((q) => `${Math.round(q[0])},${Math.round(q[1])}`).join(' '); }).filter(Boolean).slice(0, 24).join(';').slice(0, 2400);
export const unpack = (s = ''): number[][][] => s.split(';').map((p) => p.trim().split(' ').map((q) => q.split(',').map(Number)).filter((q) => q.length === 2 && q.every(Number.isFinite))).filter((p) => p.length);
