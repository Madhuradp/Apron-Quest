/** Pots and pans seen from above, and the food moving around inside them. */
import { food, noodles, pieceSprite } from '../art/foods';
import { Ctx, blob, ell, fade, gloss, mix, paint, rr, shadow, sprite, stamp, tone } from '../art/paint';
import { TAU, clamp, rng } from '../core/util';
import type { Batch, Vessel } from './kit';

export const RAD: Record<Vessel['kind'], number> = { pan: 392, pot: 370, saucepan: 326, wok: 420, cooker: 366 };
export const inner = (k: Vessel['kind']) => RAD[k] * (k === 'wok' ? 0.86 : k === 'pan' ? 0.88 : 0.9);
export const newVessel = (kind: Vessel['kind']): Vessel => ({ kind, batches: [], liq: null, oil: 0, oilC: '#e8c65a', T: 22, lv: 0, char: 0 });
const COUNT: Record<string, number> = { dice: 40, bit: 32, slice: 28, coin: 14, strip: 20, chunk: 11, crumb: 34, mush: 18, leaf: 24, seed: 44, bean: 38, grain: 175, mac: 42, prawn: 8, dump: 8, rav: 9, gnoc: 22, ball: 8, pat: 2, shred: 44, cube: 12, wedge: 13, ring: 26, round: 5, stick: 3, bay: 3, egg: 1, cherry: 18, half: 14, sprout: 30 };
export function newBatch(id: string, R: number, n?: number, seed = 1): Batch {
  const F = food(id), r = rng(seed * 97 + F.s), k = n ?? COUNT[F.p] ?? 0, big = F.s > 60, pts: Batch['pts'] = [];
  for (let i = 0; i < k; i++) { let x = 0, y = 0; for (let tr = 0; tr < (big ? 24 : 3); tr++) { const a = r() * TAU, d = Math.sqrt(r()) * (R - F.s * 0.5); x = Math.cos(a) * d; y = Math.sin(a) * d; if (!pts.some((p) => Math.hypot(p.x - x, p.y - y) < F.s * 0.82)) break; } pts.push({ x, y, r: r() * TAU, v: i % 4, o: (r() - 0.5) * 0.5 }); }
  return { id, t: 0, pts };
}
export function stirAt(V: Vessel, x: number, y: number, dx: number, dy: number, R: number) {
  const reach = 150; for (const b of V.batches) for (const p of b.pts) { const d = Math.hypot(p.x - x, p.y - y); if (d > reach) continue; const k = (1 - d / reach) * 0.85; p.x += dx * k + (Math.random() - 0.5) * 10 * k; p.y += dy * k + (Math.random() - 0.5) * 10 * k; p.r += (dx + dy) * 0.006 * k; p.o = p.o * (1 - 0.1 * k) + (Math.random() - 0.5) * 0.09 * k; const m = Math.hypot(p.x, p.y), M = R - food(b.id).s * 0.42; if (m > M) { p.x *= M / m; p.y *= M / m; } }
}
export function flames(c: Ctx, R: number, lv: number, t: number) {
  if (lv <= 0) return; const n = 34; c.save(); c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, h = (14 + lv * 8.4) * (0.82 + 0.18 * Math.sin(t * 13 + i * 1.9)), w = 13 + lv * 0.9; c.save(); c.rotate(a); c.translate(R - 8, 0); const g = c.createLinearGradient(0, 0, h, 0); g.addColorStop(0, 'rgba(60,120,240,.95)'); g.addColorStop(0.55, 'rgba(110,180,255,.85)'); g.addColorStop(1, lv > 7 ? 'rgba(255,170,70,.75)' : 'rgba(200,230,255,.15)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -w); c.quadraticCurveTo(h * 0.5, -w * 0.7, h, 0); c.quadraticCurveTo(h * 0.5, w * 0.7, 0, w); c.closePath(); c.fill(); c.restore(); } c.restore();
}
export function vesselBody(c: Ctx, kind: Vessel['kind']) {
  const R = RAD[kind], I = inner(kind); shadow(c, 14, 34, R * 1.14, R * 1.12, 0.5);
  const handle = (a: number, len: number, w: number, col: string) => { c.save(); c.rotate(a); paint(c, () => rr(c, R - 22, -w / 2, len, w, w * 0.36), col, { box: [R - 22, -w / 2, len, w], line: 5, dir: 0 }); c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, R, -w * 0.32, len - 40, w * 0.18, 6); c.fill(); c.restore(); };
  if (kind === 'pan') handle(0.62, 380, 74, '#2f2f3a'); else if (kind === 'saucepan') handle(0.62, 360, 58, '#2f2f3a'); else if (kind === 'wok') { handle(0.62, 330, 62, '#6b4527'); handle(0.62 + Math.PI, 70, 90, '#33333e'); } else { handle(0, 66, 150, kind === 'cooker' ? '#2f2f3a' : '#2446a6'); handle(Math.PI, 66, 150, kind === 'cooker' ? '#2f2f3a' : '#2446a6'); }
  const out = kind === 'pan' || kind === 'wok' ? '#3a3a46' : kind === 'pot' ? '#2f57bd' : '#c3c8d0', inn = kind === 'pan' ? '#45454f' : kind === 'wok' ? '#3f3e47' : kind === 'pot' ? '#f1efe4' : '#b9bfc8';
  paint(c, () => ell(c, 0, 0, R), out, { box: [-R, -R, R * 2, R * 2], line: 6, light: 0.36, dark: 0.36, strokes: 16 });
  ell(c, 0, 0, R * 0.975); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 5; c.stroke();
  const g = c.createRadialGradient(I * 0.12, I * 0.18, I * 0.1, 0, 0, I); g.addColorStop(0, tone(inn, 0.12)); g.addColorStop(0.72, inn); g.addColorStop(0.9, tone(inn, -0.26)); g.addColorStop(1, tone(inn, -0.5)); ell(c, 0, 0, I); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(20,14,30,.55)'; c.lineWidth = 5; c.stroke();
  c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, R * 0.955, -2.7, -1.95); c.stroke(); for (let i = 1; i < 5; i++) { ell(c, 0, 0, I * i * 0.19); c.strokeStyle = 'rgba(255,255,255,.035)'; c.lineWidth = 4; c.stroke(); }
}
const bodies = new Map<string, HTMLCanvasElement>();
/** Draw the vessel with everything in it. `boil` 0 still .. 1 rolling. */
export function drawVessel(c: Ctx, V: Vessel, t: number, o: { boil?: number; sizzle?: number; foam?: number; hot?: number; cover?: 'glass' | 'steel' | null; shake?: number } = {}) {
  const I = inner(V.kind), boil = o.boil ?? 0; flames(c, RAD[V.kind], V.lv, t); c.save(); if (o.shake) c.translate(Math.sin(t * 60) * o.shake * 5, 0);
  let b = bodies.get(V.kind); if (!b) { b = document.createElement('canvas'); b.width = b.height = 1100; const g = b.getContext('2d')!; g.translate(550, 550); g.scale(0.55, 0.55); vesselBody(g, V.kind); bodies.set(V.kind, b); } c.drawImage(b, -1000, -1000, 2000, 2000);
  c.save(); ell(c, 0, 0, I - 3); c.clip();
  if (V.oil > 0) { c.fillStyle = fade(V.oilC, 0.42 + V.oil * 0.18); blob(c, 0, 10, I * (0.6 + V.oil * 0.32), I * (0.58 + V.oil * 0.32), 4, 0.07); c.fill(); const sh = clamp((V.T - 120) / 60); for (let i = 0; i < 9; i++) { const a = i * 0.7 + t * 0.35 * sh, d = I * (0.2 + ((i * 0.37) % 1) * 0.6); c.strokeStyle = `rgba(255,250,215,${0.16 + sh * 0.3})`; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, 26 + 10 * Math.sin(t * 3 + i), a, a + 1.4 + sh); c.stroke(); } }
  const L = V.liq, solids = () => {
    const jig = o.sizzle ?? 0; for (const B of V.batches) { const F = food(B.id); if (F.p === 'long' || F.p === 'ribbon' || F.p === 'noodle') { const bk = Math.round(clamp(B.t, 0, 3.6) * 4) / 4, w = F.p === 'ribbon' ? 25 : F.p === 'long' ? 12 : 15, sp = sprite(`tangle|${B.id}|${bk}|${V.kind}`, 760, (g) => { const col = pieceCol(B.id, bk); noodles(g, 330, col, F.p === 'ribbon' ? 50 : 78, w, 3, 0, 1, 0.55); }); stamp(c, sp, B.pts[0]?.x ?? 0, B.pts[0]?.y ?? 0, 760 * (I / 340), (B.pts[0]?.r ?? 0) + Math.sin(t * 2.2) * 0.02 * (1 + boil * 2)); continue; }
      const im = B.pts.length > 90; for (let i = 0; i < B.pts.length; i++) { const p = B.pts[i], tt = B.t + (B.t > 0.2 ? p.o : 0); const jx = boil > 0.35 ? Math.sin(t * 5 + i * 1.7) * 9 * boil : jig ? Math.sin(t * 34 + i * 2.3) * 1.4 * jig : 0, jy = boil > 0.35 ? Math.cos(t * 4.4 + i * 2.1) * 9 * boil : 0; stamp(c, pieceSprite(B.id, tt + (V.char > 0.1 ? V.char * (1.2 + p.o * 2) : 0), p.v), p.x + jx, p.y + jy, F.s * 1.5 * (im ? 1.05 : 1), p.r); } }
  };
  if (L && L.lvl > 0.02) { const deep = clamp(L.lvl * 1.4), g = c.createRadialGradient(-I * 0.2, -I * 0.25, 0, 0, 0, I); const a = 0.55 + deep * 0.4; g.addColorStop(0, fade(tone(L.c, 0.16), a)); g.addColorStop(0.75, fade(L.c, a)); g.addColorStop(1, fade(tone(L.c, -0.2), a)); c.fillStyle = g; blob(c, 0, 0, I * (0.72 + deep * 0.32), I * (0.72 + deep * 0.32), 2, 0.03 * (1 - deep), 14); c.fill();
    solids(); c.fillStyle = fade(L.c, clamp(L.lvl * (0.16 + L.thick * 0.34), 0, 0.52)); ell(c, 0, 0, I); c.fill();
    const nb = Math.floor(boil * 46 * (1 - L.thick * 0.55)); for (let i = 0; i < nb; i++) { const ph = (t * (1.1 + ((i * 0.31) % 1) * 1.5) * (1 - L.thick * 0.5) + i * 0.37) % 1, a = i * 2.39996 + Math.floor(t * 0.7 + i * 0.37) * 1.3, d = I * Math.sqrt((i * 0.618) % 1) * 0.93, q = (8 + ((i * 7) % 5) * 5 + L.thick * 18) * Math.sin(ph * Math.PI) * (0.5 + boil * 0.7); if (q < 2) continue; const x = Math.cos(a) * d, y = Math.sin(a) * d; ell(c, x, y, q, q * 0.94); c.fillStyle = fade(tone(L.c, 0.34), 0.55); c.fill(); c.strokeStyle = fade(tone(L.c, -0.25), 0.45); c.lineWidth = 2.4; c.stroke(); gloss(c, x - q * 0.3, y - q * 0.36, q * 0.34, q * 0.2, -0.5, 0.9); }
    if (boil < 0.35 && V.T > 60) for (let i = 0; i < 26; i++) { const a = i * 0.26 + 0.1, q = 3 + ((i * 3) % 4) + Math.sin(t * 5 + i) * 1.6; ell(c, Math.cos(a) * I * 0.95, Math.sin(a) * I * 0.95, q, q); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill(); }
    gloss(c, -I * 0.36, -I * 0.44, I * 0.3, I * 0.1, -0.6, 0.42);
  } else solids();
  if (o.foam && o.foam > 0.02) { const f = clamp(o.foam), col = L ? tone(L.c, 0.5) : '#fff6e0'; for (let i = 0; i < 90; i++) { const a = i * 2.39996, d = I * (1 - Math.sqrt((i * 0.618) % 1) * f * 0.98), q = 24 + ((i * 11) % 7) * 6; paint(c, () => ell(c, Math.cos(a) * d, Math.sin(a) * d, q, q), col, { box: [Math.cos(a) * d - q, Math.sin(a) * d - q, q * 2, q * 2], line: 1.6, strokes: 0, lineA: 0.35 }); } }
  if (V.char > 0.05) { const r = rng(9); for (let i = 0; i < V.char * 34; i++) { const a = r() * TAU, d = Math.sqrt(r()) * I * 0.9; c.fillStyle = `rgba(20,10,8,${0.35 + r() * 0.4})`; blob(c, Math.cos(a) * d, Math.sin(a) * d, 9 + r() * 26, 6 + r() * 14, i, 0.3, 7, r() * 3); c.fill(); } }
  c.restore();
  if (o.cover) { const R = RAD[V.kind] * 0.94; if (o.cover === 'steel') { paint(c, () => ell(c, 0, 0, R), '#c9ced6', { box: [-R, -R, R * 2, R * 2], line: 6, strokes: 22, light: 0.5, dark: 0.3 }); ell(c, 0, 0, R * 0.72); c.strokeStyle = 'rgba(70,80,100,.35)'; c.lineWidth = 5; c.stroke(); paint(c, () => rr(c, -R * 0.2, -26, R * 1.15, 52, 20), '#2f2f3a', { box: [-R * 0.2, -26, R * 1.2, 52], line: 5, dir: 0 }); paint(c, () => ell(c, -R * 0.36, -R * 0.1, 40), '#8a909c', { box: [-R * 0.36 - 40, -R * 0.1 - 40, 80, 80], line: 5 }); gloss(c, -R * 0.4, -R * 0.55, R * 0.3, R * 0.12, -0.6, 0.8); }
    else { ell(c, 0, 0, R); c.fillStyle = 'rgba(222,238,246,.36)'; c.fill(); c.lineWidth = 16; c.strokeStyle = 'rgba(210,216,226,.95)'; c.stroke(); c.lineWidth = 3; c.strokeStyle = 'rgba(60,70,90,.5)'; c.stroke(); for (let i = 0; i < 46; i++) { const a = i * 2.4, d = R * 0.9 * Math.sqrt((i * 0.618) % 1), q = 5 + ((i * 7) % 5) * 2; ell(c, Math.cos(a) * d, Math.sin(a) * d + ((t * 6 * (i % 3)) % 14), q, q * 1.25); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill(); } paint(c, () => ell(c, 0, 0, 46), '#2f2f3a', { box: [-46, -46, 92, 92], line: 5 }); gloss(c, -R * 0.4, -R * 0.5, R * 0.34, R * 0.13, -0.6, 0.75); } }
  c.restore();
}
import { pieceColor } from '../art/foods';
const pieceCol = (id: string, t: number) => pieceColor(id, t);
