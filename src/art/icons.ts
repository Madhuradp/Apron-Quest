/** Pantry pictures. Every function draws inside a 100 x 100 box centred on 0,0. */
import { Ctx, blob, ell, fade, gloss, mix, paint, poly, rr, shadow, tone } from './paint';
import { TAU, rng } from '../core/util';

type D = (c: Ctx) => void;
const base = (c: Ctx, w = 34, y = 40) => shadow(c, 2, y, w, 9, 0.3);
const line = (c: Ctx, col: string, w: number, ...p: number[]) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); if (p.length === 4) c.lineTo(p[2], p[3]); else for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); c.stroke(); };
const lab = (c: Ctx, x: number, y: number, w: number, h: number, col: string, mark?: string) => {
  paint(c, () => rr(c, x, y, w, h, 3), col, { box: [x, y, w, h], line: 1.4, strokes: 3, light: 0.1, dark: 0.08 });
  if (mark) { c.fillStyle = mark; ell(c, x + w / 2, y + h / 2, w * 0.2, h * 0.24); c.fill(); line(c, fade(mark, 0.6), 1.6, x + 5, y + h - 4, x + w - 5, y + h - 4); }
};

export const bag = (col: string, mark: string): D => (c) => {
  base(c, 32); paint(c, () => { c.beginPath(); c.moveTo(-26, -26); c.lineTo(26, -26); c.quadraticCurveTo(31, 6, 28, 40); c.quadraticCurveTo(0, 45, -28, 40); c.quadraticCurveTo(-31, 6, -26, -26); c.closePath(); }, col, { box: [-30, -26, 60, 68], line: 2.2, seed: 3 });
  paint(c, () => rr(c, -27, -39, 54, 15, 3), tone(col, 0.18), { box: [-27, -39, 54, 15], line: 2, strokes: 4 }); lab(c, -17, -10, 34, 32, '#fffdf2', mark);
};
const TEX: Record<string, (c: Ctx, col: string, r: () => number) => void> = {
  fine: () => {},
  grain: (c, col, r) => { for (let i = 0; i < 60; i++) { const a = r() * TAU, k = Math.sqrt(r()); c.fillStyle = fade(tone(col, r() < 0.5 ? 0.35 : -0.25), 0.9); ell(c, Math.cos(a) * k * 25, -8 + Math.sin(a) * k * 11, 2.6, 1.1, r() * 3); c.fill(); } },
  seed: (c, col, r) => { for (let i = 0; i < 46; i++) { const a = r() * TAU, k = Math.sqrt(r()); c.fillStyle = tone(col, (r() - 0.55) * 0.6); ell(c, Math.cos(a) * k * 25, -8 + Math.sin(a) * k * 11, 2.7, 1.9, r() * 3); c.fill(); } },
  leaf: (c, col, r) => { for (let i = 0; i < 34; i++) { const a = r() * TAU, k = Math.sqrt(r()); c.fillStyle = tone(col, (r() - 0.5) * 0.5); ell(c, Math.cos(a) * k * 25, -10 + Math.sin(a) * k * 11, 5.4, 2.4, r() * 3); c.fill(); } },
  chunk: (c, col, r) => { for (let i = 0; i < 17; i++) { const a = r() * TAU, k = Math.sqrt(r()); const x = Math.cos(a) * k * 22, y = -11 + Math.sin(a) * k * 10; paint(c, () => blob(c, x, y, 7, 5.6, i + 1, 0.2, 6), tone(col, (r() - 0.5) * 0.25), { box: [x - 7, y - 6, 14, 12], line: 1, strokes: 0 }); } },
  liquid: (c, col) => { gloss(c, -9, -10, 11, 3.6, 0, 0.7); },
};
export const pinch = (col: string, tex = 'fine', dish = '#f7f5ee', rim = '#2446a6'): D => (c) => {
  base(c, 38, 34);
  paint(c, () => { c.beginPath(); c.moveTo(-37, -6); c.quadraticCurveTo(-33, 34, 0, 35); c.quadraticCurveTo(33, 34, 37, -6); c.closePath(); }, dish, { box: [-37, -6, 74, 42], line: 2.2, strokes: 5 });
  ell(c, 0, -6, 37, 14); c.fillStyle = tone(dish, -0.1); c.fill(); c.lineWidth = 3; c.strokeStyle = rim; c.stroke();
  const h = tex === 'liquid' ? 11 : 15;
  paint(c, () => { if (tex === 'liquid') ell(c, 0, -5, 31, 10); else { c.beginPath(); c.moveTo(-31, -5); c.quadraticCurveTo(-14, -9 - h * 1.5, 0, -9 - h); c.quadraticCurveTo(16, -8 - h * 1.4, 31, -5); c.quadraticCurveTo(0, 9, -31, -5); c.closePath(); } }, col, { box: [-31, -28, 62, 34], line: 1.2, strokes: 6, seed: 5 });
  TEX[tex]?.(c, col, rng(11));
};
export const bottle = (glass: string, cap: string, label: string, mark?: string): D => (c) => {
  base(c, 20, 43); paint(c, () => { c.beginPath(); c.moveTo(-7, -36); c.lineTo(7, -36); c.lineTo(7, -20); c.quadraticCurveTo(18, -12, 18, 2); c.lineTo(18, 38); c.quadraticCurveTo(18, 44, 11, 44); c.lineTo(-11, 44); c.quadraticCurveTo(-18, 44, -18, 38); c.lineTo(-18, 2); c.quadraticCurveTo(-18, -12, -7, -20); c.closePath(); }, glass, { box: [-18, -36, 36, 80], line: 2, strokes: 5 });
  paint(c, () => rr(c, -8.5, -46, 17, 13, 3), cap, { box: [-9, -46, 18, 13], line: 1.6, strokes: 2 }); lab(c, -16, 4, 32, 26, label, mark); gloss(c, -10, -6, 3, 13, 0.1, 0.8);
};
export const jar = (fill: string, lid: string, label?: string, mark?: string): D => (c) => {
  base(c, 30, 42); paint(c, () => rr(c, -27, -24, 54, 66, 11), fill, { box: [-27, -24, 54, 66], line: 2.2, strokes: 8 });
  paint(c, () => rr(c, -25, -39, 50, 17, 5), lid, { box: [-25, -39, 50, 17], line: 2, strokes: 3 }); if (label) lab(c, -20, -4, 40, 28, label, mark); gloss(c, -17, 0, 4, 22, 0.05, 0.75);
};
export const tin = (label: string, mark: string): D => (c) => {
  base(c, 30, 41); paint(c, () => { c.beginPath(); c.moveTo(-27, -28); c.lineTo(-27, 34); c.quadraticCurveTo(0, 48, 27, 34); c.lineTo(27, -28); c.closePath(); }, '#c9ccd2', { box: [-27, -28, 54, 72], line: 2, strokes: 4 });
  paint(c, () => { c.beginPath(); c.moveTo(-27, -18); c.quadraticCurveTo(0, -6, 27, -18); c.lineTo(27, 26); c.quadraticCurveTo(0, 40, -27, 26); c.closePath(); }, label, { box: [-27, -18, 54, 56], line: 1.4, strokes: 5 });
  paint(c, () => ell(c, 0, -28, 27, 9.5), '#e3e6ea', { box: [-27, -38, 54, 20], line: 2, strokes: 2 }); ell(c, 0, -28, 21, 6.5); c.strokeStyle = 'rgba(60,60,80,.4)'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#fffdf2'; ell(c, 0, 11, 14, 13); c.fill(); c.fillStyle = mark; ell(c, 0, 11, 8, 8); c.fill(); gloss(c, -17, 5, 4, 18, 0, 0.6);
};
export const carton = (col: string, stripe: string): D => (c) => {
  base(c, 28, 43); paint(c, () => poly(c, [[-22, -16], [22, -16], [22, 43], [-22, 43]]), col, { box: [-22, -16, 44, 60], line: 2.2, strokes: 4 });
  paint(c, () => poly(c, [[-22, -16], [-14, -36], [14, -36], [22, -16]]), tone(col, 0.2), { box: [-22, -36, 44, 20], line: 2.2, strokes: 2 }); paint(c, () => rr(c, -15, -46, 30, 11, 2), col, { box: [-15, -46, 30, 11], line: 2, strokes: 0 });
  c.fillStyle = stripe; c.beginPath(); c.moveTo(-21, 14); c.quadraticCurveTo(-8, 4, 2, 14); c.quadraticCurveTo(12, 24, 21, 12); c.lineTo(21, 42); c.lineTo(-21, 42); c.closePath(); c.fill(); gloss(c, -14, 2, 3, 14, 0, 0.6);
};
export const tub = (col: string, mark: string): D => (c) => {
  base(c, 34, 32); paint(c, () => { c.beginPath(); c.moveTo(-34, -14); c.lineTo(-27, 32); c.quadraticCurveTo(0, 40, 27, 32); c.lineTo(34, -14); c.closePath(); }, col, { box: [-34, -14, 68, 50], line: 2.2, strokes: 5 });
  paint(c, () => ell(c, 0, -15, 36, 11), tone(col, 0.25), { box: [-36, -26, 72, 22], line: 2.2, strokes: 2 }); c.fillStyle = mark; ell(c, 0, 12, 13, 10); c.fill();
};
export const root = (skin: string, kind: 'onion' | 'garlic' | 'potato' | 'ginger'): D => (c) => {
  base(c, 32, 32);
  if (kind === 'ginger') { paint(c, () => { c.beginPath(); c.moveTo(-36, 8); c.bezierCurveTo(-38, -12, -18, -10, -10, -8); c.bezierCurveTo(-14, -30, 6, -34, 8, -14); c.bezierCurveTo(20, -22, 38, -18, 34, -2); c.bezierCurveTo(38, 14, 18, 14, 12, 12); c.bezierCurveTo(12, 30, -8, 30, -8, 16); c.bezierCurveTo(-20, 24, -34, 20, -36, 8); c.closePath(); }, skin, { box: [-38, -32, 76, 62], line: 2.2, strokes: 14 }); for (const [a, b] of [[-22, 0], [2, -16], [20, -4], [0, 14]]) line(c, fade('#7c5a2c', 0.5), 1.4, a - 5, b, a, b + 3, a + 5, b); return; }
  if (kind === 'potato') { paint(c, () => blob(c, 0, 4, 37, 28, 4, 0.06, 9, -0.2), skin, { box: [-37, -24, 74, 56], line: 2.2, strokes: 14 }); for (const [a, b] of [[-16, -6], [10, 4], [-4, 16], [22, -8]]) { c.fillStyle = fade('#6b4a25', 0.55); ell(c, a, b, 2.6, 1.7, 0.4); c.fill(); } return; }
  const top = kind === 'garlic' ? -42 : -40;
  paint(c, () => { c.beginPath(); c.moveTo(0, top); c.bezierCurveTo(5, -26, 34, -24, 34, 6); c.bezierCurveTo(34, 30, 14, 36, 0, 36); c.bezierCurveTo(-14, 36, -34, 30, -34, 6); c.bezierCurveTo(-34, -24, -5, -26, 0, top); c.closePath(); }, skin, { box: [-34, -40, 68, 76], line: 2.2, strokes: 10, dir: 1.5 });
  for (const k of [-0.72, -0.3, 0.3, 0.72]) { c.strokeStyle = fade(tone(skin, -0.45), 0.5); c.lineWidth = 1.5; c.beginPath(); c.moveTo(k * 5, -28); c.bezierCurveTo(k * 40, -14, k * 40, 18, k * 8, 34); c.stroke(); } gloss(c, -14, -4, 6, 11, 0.4, 0.6);
};
export const fruit = (col: string, kind: 'tomato' | 'apple' | 'lemon' | 'mango' | 'cherry' | 'berry' | 'avo' | 'peach' = 'tomato'): D => (c) => {
  if (kind === 'cherry') { for (const [x, y, s] of [[-14, 14, 1], [15, 20, 2]]) { line(c, '#5a7a2c', 2.4, x, y - 14, x * 0.4, -22, 6, -40); paint(c, () => blob(c, x, y, 16, 15, s, 0.03), col, { box: [x - 16, y - 15, 32, 30], line: 2, strokes: 4 }); gloss(c, x - 5, y - 6, 4.5, 3, -0.6, 0.95); } paint(c, () => { c.beginPath(); c.moveTo(6, -40); c.quadraticCurveTo(28, -46, 34, -28); c.quadraticCurveTo(16, -24, 6, -40); c.closePath(); }, '#5f9a3b', { box: [6, -46, 28, 22], line: 1.6, strokes: 2 }); return; }
  base(c, 32, 34);
  if (kind === 'berry') { paint(c, () => { c.beginPath(); c.moveTo(0, 38); c.bezierCurveTo(-24, 24, -36, 0, -26, -16); c.bezierCurveTo(-14, -28, 14, -28, 26, -16); c.bezierCurveTo(36, 0, 24, 24, 0, 38); c.closePath(); }, col, { box: [-32, -24, 64, 62], line: 2.2, strokes: 6 }); const r = rng(4); c.fillStyle = '#ffe08a'; for (let i = 0; i < 18; i++) { ell(c, (r() - 0.5) * 44, -10 + r() * 34, 1.5, 2.2); c.fill(); } for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.6; paint(c, () => { c.beginPath(); c.moveTo(0, -18); c.quadraticCurveTo(Math.cos(a) * 20 - 6, -18 + Math.sin(a) * 14, Math.cos(a) * 26, -20 + Math.sin(a) * 18); c.quadraticCurveTo(Math.cos(a) * 14 + 6, -16, 0, -18); c.closePath(); }, '#5f9a3b', { box: [-26, -40, 52, 26], line: 1.2, strokes: 0 }); } gloss(c, -13, -4, 5, 9, 0.4, 0.7); return; }
  if (kind === 'avo') { paint(c, () => { c.beginPath(); c.moveTo(0, -38); c.bezierCurveTo(18, -38, 18, -14, 28, 6); c.bezierCurveTo(36, 28, 16, 38, 0, 38); c.bezierCurveTo(-16, 38, -36, 28, -28, 6); c.bezierCurveTo(-18, -14, -18, -38, 0, -38); c.closePath(); }, '#3f6b2f', { box: [-32, -38, 64, 76], line: 2.2 }); paint(c, () => { c.beginPath(); c.moveTo(0, -31); c.bezierCurveTo(13, -31, 13, -10, 22, 7); c.bezierCurveTo(28, 24, 12, 32, 0, 32); c.bezierCurveTo(-12, 32, -28, 24, -22, 7); c.bezierCurveTo(-13, -10, -13, -31, 0, -31); c.closePath(); }, '#d9e08a', { box: [-26, -31, 52, 63], line: 1.4 }); paint(c, () => ell(c, 0, 12, 12, 12), '#8a5a2e', { box: [-12, 0, 24, 24], line: 1.6 }); gloss(c, -4, 7, 4, 3, 0, 0.7); return; }
  const w = kind === 'lemon' ? 36 : kind === 'mango' ? 36 : 34, h = kind === 'lemon' ? 25 : kind === 'mango' ? 27 : 30;
  paint(c, () => { if (kind === 'lemon') { c.beginPath(); c.moveTo(-42, 5); c.bezierCurveTo(-30, -30, 26, -32, 38, 2); c.quadraticCurveTo(46, 5, 38, 8); c.bezierCurveTo(26, 38, -30, 36, -42, 5); c.closePath(); } else blob(c, 0, 5, w, h, kind === 'mango' ? 8 : 2, 0.035, 8, kind === 'mango' ? -0.35 : 0); }, col, { box: [-w, 5 - h, w * 2, h * 2], line: 2.2, strokes: 10 });
  if (kind === 'mango') { c.save(); blob(c, 0, 5, w, h, 8, 0.035, 8, -0.35); c.clip(); const g = c.createRadialGradient(22, -12, 2, 20, -10, 44); g.addColorStop(0, 'rgba(226,72,40,.75)'); g.addColorStop(1, 'rgba(226,72,40,0)'); c.fillStyle = g; c.fillRect(-50, -40, 100, 90); c.restore(); }
  if (kind === 'tomato') for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; line(c, '#4f8a3a', 4.4, 0, -21, Math.cos(a) * 9, -22 + Math.sin(a) * 4, Math.cos(a) * 17, -19 + Math.sin(a) * 7); }
  if (kind === 'apple' || kind === 'mango') { line(c, '#6b4527', 3, 0, -22, 2, -30, 5, -36); if (kind === 'apple') paint(c, () => { c.beginPath(); c.moveTo(4, -30); c.quadraticCurveTo(20, -44, 28, -32); c.quadraticCurveTo(16, -22, 4, -30); c.closePath(); }, '#5f9a3b', { box: [4, -42, 24, 18], line: 1.4, strokes: 2 }); }
  gloss(c, -13, -6, 8, 6, -0.5, 0.85);
};
export const longveg = (col: string, kind: 'carrot' | 'cuke' | 'aub' | 'celery' | 'chilli' | 'banana' | 'leek' | 'lemongrass'): D => (c) => {
  c.save(); c.rotate(-0.62); shadow(c, 0, 14, 46, 10, 0.25);
  if (kind === 'carrot') { for (let i = -2; i <= 2; i++) line(c, i % 2 ? '#5f9a3b' : '#4c8233', 3, 26, i * 2, 38, i * 7, 48, i * 9); paint(c, () => { c.beginPath(); c.moveTo(-46, 2); c.quadraticCurveTo(-10, -9, 24, -13); c.quadraticCurveTo(33, 0, 24, 13); c.quadraticCurveTo(-10, 9, -46, 2); c.closePath(); }, col, { box: [-46, -13, 76, 26], line: 2, dir: 1.5 }); for (const x of [-18, -4, 10]) line(c, fade(tone(col, -0.4), 0.6), 1.5, x, -6, x + 3, 0); }
  else if (kind === 'celery') { for (const y of [-9, 1, 11]) { paint(c, () => { c.beginPath(); c.moveTo(-44, y - 5); c.quadraticCurveTo(0, y - 11, 26, y - 5); c.lineTo(26, y + 4); c.quadraticCurveTo(0, y, -44, y + 6); c.closePath(); }, col, { box: [-44, y - 9, 72, 18], line: 1.8, dir: 0.05 }); c.fillStyle = '#5f9a3b'; blob(c, 36, y - 3, 11, 8, y + 20, 0.25); c.fill(); } }
  else if (kind === 'chilli') { paint(c, () => { c.beginPath(); c.moveTo(-42, 13); c.quadraticCurveTo(-8, 11, 26, -9); c.quadraticCurveTo(33, 0, 26, 8); c.quadraticCurveTo(-6, 26, -42, 13); c.closePath(); }, col, { box: [-42, -10, 74, 32], line: 2 }); line(c, '#4f7d33', 5, 27, 0, 36, -4, 42, -13); gloss(c, 2, 5, 14, 2.4, -0.35, 0.8); }
  else if (kind === 'banana') { paint(c, () => { c.beginPath(); c.moveTo(-42, -13); c.bezierCurveTo(-26, 20, 18, 24, 42, -8); c.lineTo(46, -13); c.lineTo(41, -17); c.bezierCurveTo(18, 0, -14, 0, -36, -19); c.closePath(); }, col, { box: [-44, -18, 90, 40], line: 2.2 }); for (const [x, y] of [[-14, 5], [6, 7], [20, 2]]) { c.fillStyle = 'rgba(110,70,20,.5)'; ell(c, x, y, 3, 1.5, -0.2); c.fill(); } }
  else if (kind === 'leek' || kind === 'lemongrass') { for (const y of [-9, 0, 9]) { paint(c, () => rr(c, -44, y - 4, 44, 8, 4), '#f6f7e6', { box: [-44, y - 4, 44, 8], line: 1.4, strokes: 3, dir: 0 }); paint(c, () => { c.beginPath(); c.moveTo(-2, y - 4); c.lineTo(44, y - 7); c.quadraticCurveTo(48, y, 44, y + 5); c.lineTo(-2, y + 4); c.closePath(); }, col, { box: [-2, y - 7, 50, 12], line: 1.4, strokes: 4, dir: 0 }); } }
  else { const w = kind === 'aub' ? 19 : 14; paint(c, () => { c.beginPath(); c.moveTo(-40, 0); c.bezierCurveTo(-42, -w * 1.25, 8, -w, 30, -w * 0.55); c.quadraticCurveTo(37, 0, 30, w * 0.55); c.bezierCurveTo(8, w, -42, w * 1.25, -40, 0); c.closePath(); }, col, { box: [-42, -w, 78, w * 2], line: 2.2, dir: 0 }); if (kind === 'aub') paint(c, () => { c.beginPath(); c.moveTo(24, -12); c.lineTo(38, -4); c.lineTo(48, -5); c.lineTo(48, 4); c.lineTo(38, 5); c.lineTo(24, 12); c.quadraticCurveTo(30, 0, 24, -12); c.closePath(); }, '#5f8f3f', { box: [24, -12, 24, 24], line: 1.6 }); else for (const y of [-6, 0, 6]) line(c, fade(tone(col, 0.45), 0.5), 1.5, -32, y, 26, y * 0.7); gloss(c, -12, -w * 0.42, 20, 3, 0, 0.55); }
  c.restore();
};
export const bunch = (col: string, kind: 'basil' | 'fine' | 'stick' | 'big' | 'curry' = 'basil'): D => (c) => {
  const r = rng(kind.length * 7 + 3); base(c, 26, 40);
  for (let i = -3; i <= 3; i++) line(c, tone(col, -0.12), 2.6, i * 1.4, 40, i * 3, 16, i * 8, -10);
  const n = kind === 'big' ? 9 : kind === 'fine' ? 34 : 17;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 2.5, d = 12 + r() * 28, x = Math.cos(a) * d * 0.95, y = -4 + Math.sin(a) * d, s = kind === 'big' ? 15 : kind === 'fine' ? 5.4 : kind === 'stick' ? 7.4 : 9.6, q = tone(col, (r() - 0.45) * 0.5), ro = a + (r() - 0.5) * 1.2;
    c.save(); c.translate(x, y); c.rotate(ro);
    if (kind === 'fine') { c.fillStyle = q; for (let k = 0; k < 3; k++) { ell(c, 3, (k - 1) * 3.4, 4.2, 2.8, (k - 1) * 0.6); c.fill(); } }
    else { paint(c, () => { c.beginPath(); c.moveTo(-s, 0); const b = kind === 'stick' ? 0.24 : 0.62; c.quadraticCurveTo(0, -s * b * 1.5, s, 0); c.quadraticCurveTo(0, s * b * 1.5, -s, 0); c.closePath(); }, q, { box: [-s, -s, s * 2, s * 2], line: 1.1, strokes: kind === 'big' ? 3 : 0 }); if (kind !== 'stick') line(c, fade(tone(col, 0.5), 0.6), 1, -s * 0.7, 0, s * 0.7, 0); }
    c.restore();
  }
  paint(c, () => rr(c, -9, 17, 18, 7, 3), '#d9a441', { box: [-9, 17, 18, 7], line: 1.3, strokes: 0 });
};
export const cheese = (col: string, kind: 'wedge' | 'ball' | 'block' | 'slice' | 'crumb'): D => (c) => {
  base(c, 36, 30);
  if (kind === 'ball') { paint(c, () => blob(c, 0, 2, 32, 28, 3, 0.04), col, { box: [-32, -26, 64, 56], line: 2 }); gloss(c, -10, -9, 11, 7, -0.4, 0.9); return; }
  if (kind === 'slice') { for (const k of [10, 0, -10]) paint(c, () => poly(c, [[-34, k + 2], [0, k - 12], [34, k + 2], [0, k + 16]]), col, { box: [-34, k - 12, 68, 28], line: 1.8, strokes: 3 }); return; }
  if (kind === 'block' || kind === 'crumb') { paint(c, () => poly(c, [[-36, -8], [8, -20], [36, -8], [-8, 6]]), tone(col, 0.25), { box: [-36, -20, 72, 26], line: 2, strokes: 4 }); paint(c, () => poly(c, [[-36, -8], [-8, 6], [-8, 30], [-36, 15]]), col, { box: [-36, -8, 28, 38], line: 2, strokes: 4 }); paint(c, () => poly(c, [[-8, 6], [36, -8], [36, 14], [-8, 30]]), tone(col, -0.1), { box: [-8, -8, 44, 38], line: 2, strokes: 4 }); return; }
  paint(c, () => poly(c, [[-38, 6], [18, -22], [38, -4]]), tone(col, 0.25), { box: [-38, -22, 76, 28], line: 2, strokes: 4 }); paint(c, () => poly(c, [[-38, 6], [38, -4], [38, 20], [-38, 30]]), col, { box: [-38, -4, 76, 34], line: 2.2, strokes: 6 });
  c.fillStyle = tone(col, -0.22); for (const [x, y, q] of [[-14, 16, 5], [12, 12, 6], [27, 5, 3.4]]) { ell(c, x, y, q, q * 0.9); c.fill(); }
};
export const butter: D = (c) => { cheese('#ffe07a', 'block')(c); line(c, '#fff6cf', 3, -22, -8, 6, -15); };
export const egg: D = (c) => { base(c, 34, 32); for (const [x, y, q] of [[13, 2, '#e8b98a'], [-13, 6, '#f6dcbd']] as [number, number, string][]) { paint(c, () => { c.beginPath(); c.moveTo(x, y - 30); c.bezierCurveTo(x + 17, y - 30, x + 25, y - 2, x + 22, y + 10); c.bezierCurveTo(x + 18, y + 30, x - 18, y + 30, x - 22, y + 10); c.bezierCurveTo(x - 25, y - 2, x - 17, y - 30, x, y - 30); c.closePath(); }, q, { box: [x - 24, y - 30, 48, 58], line: 2.1 }); gloss(c, x - 7, y - 10, 6, 9, 0.4, 0.75); } };
export const meat = (col: string, kind: 'mince' | 'chicken' | 'slab' | 'prawn' | 'fish'): D => (c) => {
  const r = rng(8);
  if (kind === 'prawn') { for (const [x, y, s] of [[-13, -8, 1], [12, 10, -1]]) { c.save(); c.translate(x, y); c.scale(s, 1); paint(c, () => { c.beginPath(); c.arc(0, 0, 22, -2.5, 1.6); c.arc(-1, 1, 9, 1.4, -2.3, true); c.closePath(); }, col, { box: [-22, -22, 44, 44], line: 2 }); for (const a of [-1.7, -0.9, -0.1, 0.7]) line(c, fade('#d2603f', 0.7), 1.8, Math.cos(a) * 11, Math.sin(a) * 11, Math.cos(a) * 21, Math.sin(a) * 21); paint(c, () => poly(c, [[0, 14], [-15, 10], [-14, 25]]), '#e8704a', { box: [-15, 10, 15, 15], line: 1.4, strokes: 0 }); c.restore(); } return; }
  paint(c, () => rr(c, -42, -20, 84, 50, 9), '#fbfaf4', { box: [-42, -20, 84, 50], line: 2, strokes: 3 });
  if (kind === 'mince') { for (let i = 0; i < 64; i++) { const x = (r() - 0.5) * 66, y = 5 + (r() - 0.5) * 34; line(c, tone(col, (r() - 0.45) * 0.6), 4.4, x - 5, y, x, y - 3 + r() * 6, x + 5, y + (r() - 0.5) * 5); } }
  else if (kind === 'chicken') { for (const [x, y, s] of [[-14, 2, 1], [15, 9, 2]]) { paint(c, () => blob(c, x, y, 23, 15, s, 0.09, 8, -0.3), col, { box: [x - 23, y - 15, 46, 30], line: 1.8 }); line(c, fade('#fff', 0.6), 1.6, x - 12, y + 2, x, y - 5, x + 12, y - 3); } }
  else if (kind === 'fish') { paint(c, () => { c.beginPath(); c.moveTo(-34, 14); c.quadraticCurveTo(-30, -12, 4, -13); c.quadraticCurveTo(34, -12, 36, 8); c.quadraticCurveTo(30, 24, -10, 23); c.quadraticCurveTo(-32, 23, -34, 14); c.closePath(); }, col, { box: [-34, -13, 70, 36], line: 1.9 }); for (let i = -2; i < 4; i++) line(c, 'rgba(255,240,225,.8)', 2.2, i * 11 - 6, -10, i * 11 - 13, 4, i * 11 - 4, 21); }
  else { paint(c, () => rr(c, -33, -10, 66, 31, 6), col, { box: [-33, -10, 66, 31], line: 1.8 }); for (const y of [-4, 5, 14]) line(c, 'rgba(255,240,226,.95)', 5.4, -31, y, -10, y - 4, 4, y + 1, 18, y + 4, 31, y - 1); }
};
export const pasta = (col: string, kind: 'long' | 'mac' | 'sheet' | 'nest' | 'pillow' | 'dumpling'): D => (c) => {
  const r = rng(6); base(c, 34, 34);
  if (kind === 'long') { for (let i = 0; i < 26; i++) { const k = (i / 25 - 0.5) * 2; line(c, tone(col, (r() - 0.5) * 0.4), 2.5, k * 20, -42 + r() * 4, k * 7, 0, k * 22, 40 - r() * 4); } paint(c, () => rr(c, -11, -5, 22, 9, 3), '#2446a6', { box: [-11, -5, 22, 9], line: 1.4, strokes: 0 }); return; }
  if (kind === 'sheet') { for (let i = 4; i >= 0; i--) paint(c, () => poly(c, [[-34, -10 + i * 6], [6, -24 + i * 6], [36, -10 + i * 6], [-4, 6 + i * 6]]), tone(col, i * 0.03), { box: [-34, -24 + i * 6, 70, 30], line: 1.6, strokes: 3 }); return; }
  if (kind === 'nest') { for (const [x, y] of [[-16, 10], [17, 12], [0, -10]]) for (let i = 0; i < 13; i++) { c.strokeStyle = tone(col, (r() - 0.5) * 0.4); c.lineWidth = 3.4; ell(c, x + (r() - 0.5) * 5, y + (r() - 0.5) * 4, 8 + r() * 11, 5 + r() * 7, r() * 3); c.stroke(); } return; }
  for (let i = 0; i < (kind === 'mac' ? 22 : 11); i++) { const a = r() * TAU, k = Math.sqrt(r()), x = Math.cos(a) * k * 30, y = 6 + Math.sin(a) * k * 24; c.save(); c.translate(x, y); c.rotate(r() * TAU);
    if (kind === 'mac') { c.lineCap = 'butt'; c.strokeStyle = tone(col, -0.45); c.lineWidth = 8.6; c.beginPath(); c.arc(0, 0, 7, 0.3, 3.3); c.stroke(); c.strokeStyle = tone(col, (r() - 0.4) * 0.3); c.lineWidth = 6.2; c.stroke(); }
    else if (kind === 'dumpling') paint(c, () => { c.beginPath(); c.arc(0, 0, 14, Math.PI, 0); c.quadraticCurveTo(0, 8, -14, 0); c.closePath(); }, col, { box: [-14, -14, 28, 20], line: 1.4, strokes: 2 }); else paint(c, () => blob(c, 0, 0, 11, 8, i + 1, 0.05), col, { box: [-11, -8, 22, 16], line: 1.4, strokes: 2 }); c.restore(); }
};
export const bread = (kind: 'loaf' | 'bun' | 'flat' | 'fingers' | 'sheet' | 'dough' | 'cake' | 'pie' | 'bis'): D => (c) => {
  base(c, 38, 32);
  if (kind === 'bun') { paint(c, () => { c.beginPath(); c.moveTo(-36, 10); c.bezierCurveTo(-38, -34, 38, -34, 36, 10); c.closePath(); }, '#d98a3a', { box: [-36, -26, 72, 36], line: 2.2 }); paint(c, () => rr(c, -36, 12, 72, 16, 8), '#e5a85c', { box: [-36, 12, 72, 16], line: 2.2 }); c.fillStyle = '#fff3cf'; for (const [x, y] of [[-14, -10], [0, -16], [14, -9], [-4, -5], [22, 0], [-24, 0]]) { ell(c, x, y, 2.8, 1.7, x); c.fill(); } gloss(c, -14, -12, 12, 5, -0.4, 0.6); return; }
  if (kind === 'flat') { for (let i = 3; i >= 0; i--) paint(c, () => ell(c, 0, 14 - i * 7, 38, 15), '#f0d69b', { box: [-38, -1 - i * 7, 76, 30], line: 1.6, seed: i + 2 }); for (const [x, y] of [[-14, -8], [8, -11], [18, -4], [-2, -3]]) { c.fillStyle = 'rgba(150,90,30,.5)'; ell(c, x, y, 4.4, 2, 0.3); c.fill(); } return; }
  if (kind === 'fingers') { for (let i = 0; i < 5; i++) { paint(c, () => rr(c, -38, -26 + i * 11, 74, 10, 5), '#efc98a', { box: [-38, -26 + i * 11, 74, 10], line: 1.5, seed: i + 1 }); } return; }
  if (kind === 'sheet') { paint(c, () => poly(c, [[-34, 4], [4, -26], [38, -4], [0, 28]]), '#20352c', { box: [-34, -26, 72, 54], line: 1.8, strokes: 22, sa: 0.5 }); return; }
  if (kind === 'dough') { paint(c, () => blob(c, 0, 4, 36, 27, 6, 0.04), '#f4e3bd', { box: [-36, -23, 72, 54], line: 2.1 }); gloss(c, -12, -8, 13, 7, -0.3, 0.7); return; }
  if (kind === 'cake') { paint(c, () => { c.beginPath(); c.moveTo(-36, -8); c.lineTo(-36, 18); c.quadraticCurveTo(0, 36, 36, 18); c.lineTo(36, -8); c.closePath(); }, '#5b3322', { box: [-36, -8, 72, 40], line: 2.1 }); paint(c, () => ell(c, 0, -8, 36, 14), '#6e4029', { box: [-36, -22, 72, 28], line: 2.1 }); return; }
  if (kind === 'pie') { paint(c, () => ell(c, 0, 6, 40, 24), '#d9a65a', { box: [-40, -18, 80, 48], line: 2.1 }); paint(c, () => ell(c, 0, 5, 31, 17), '#f2d59a', { box: [-31, -12, 62, 34], line: 1.6 }); return; }
  if (kind === 'bis') { for (const [x, y] of [[-12, 12], [12, 10], [0, -10]]) { paint(c, () => ell(c, x, y, 22, 16), '#d9a05a', { box: [x - 22, y - 16, 44, 32], line: 1.8 }); c.fillStyle = 'rgba(110,60,20,.5)'; for (const q of [-7, 0, 7]) { ell(c, x + q, y, 1.6, 1.6); c.fill(); } } return; }
  paint(c, () => { c.beginPath(); c.moveTo(-34, 28); c.lineTo(-34, -6); c.bezierCurveTo(-48, -34, 48, -34, 34, -6); c.lineTo(34, 28); c.closePath(); }, '#b9722f', { box: [-40, -28, 80, 56], line: 2.2 }); paint(c, () => { c.beginPath(); c.moveTo(-28, 23); c.lineTo(-28, -4); c.bezierCurveTo(-38, -26, 38, -26, 28, -4); c.lineTo(28, 23); c.closePath(); }, '#f6e2b5', { box: [-32, -22, 64, 46], line: 1.2, strokes: 12 });
};
export const choc = (chips = false): D => (c) => { if (chips) return pinch('#5a3020', 'chunk')(c); base(c, 34, 34); c.save(); c.rotate(-0.12); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) paint(c, () => rr(c, -33 + i * 22, -36 + j * 17.5, 20.6, 16.4, 3), '#5a3020', { box: [-33 + i * 22, -36 + j * 17.5, 21, 16], line: 1.3, strokes: 1, light: 0.32 }); c.restore(); };
export const mushroom: D = (c) => { base(c, 30, 36); for (const [x, y, s] of [[15, 6, 0.8], [-11, 2, 1]]) { c.save(); c.translate(x, y); c.scale(s, s); paint(c, () => { c.beginPath(); c.moveTo(-8, 2); c.quadraticCurveTo(-6, 20, -10, 32); c.quadraticCurveTo(0, 37, 10, 32); c.quadraticCurveTo(6, 20, 8, 2); c.closePath(); }, '#f7ecd6', { box: [-10, 2, 20, 34], line: 1.9 }); paint(c, () => { c.beginPath(); c.moveTo(-31, 5); c.bezierCurveTo(-31, -37, 31, -37, 31, 5); c.quadraticCurveTo(0, 14, -31, 5); c.closePath(); }, '#b98a5c', { box: [-31, -28, 62, 38], line: 2.1 }); gloss(c, -11, -14, 9, 6, -0.4, 0.6); c.restore(); } };
export const pepper = (col: string): D => (c) => { base(c, 30, 38); paint(c, () => { c.beginPath(); c.moveTo(0, -22); c.bezierCurveTo(20, -34, 40, -20, 33, 6); c.bezierCurveTo(28, 38, 12, 42, 0, 35); c.bezierCurveTo(-12, 42, -28, 38, -33, 6); c.bezierCurveTo(-40, -20, -20, -34, 0, -22); c.closePath(); }, col, { box: [-34, -28, 68, 68], line: 2.2 }); line(c, fade(tone(col, -0.5), 0.5), 2, 0, -20, -7, 6, 0, 33); line(c, '#4f7d33', 7, 0, -22, 1, -32, 7, -39); gloss(c, -18, -4, 6, 13, 0.25, 0.8); };
export const head = (col: string, kind: 'lettuce' | 'cabbage' | 'spinach'): D => (c) => { if (kind === 'spinach') return bunch(col, 'big')(c); base(c, 36, 34); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; paint(c, () => blob(c, Math.cos(a) * 14, 3 + Math.sin(a) * 9, 25, 22, i + 3, kind === 'lettuce' ? 0.17 : 0.06, 13), tone(col, i % 2 ? 0.12 : -0.05), { box: [-40, -30, 80, 66], line: 1.7, seed: i }); } for (const a of [-1.2, -0.4, 0.4, 1.2]) line(c, 'rgba(255,255,235,.8)', 2.4, 0, 24, a * 12, 2, a * 21, -15); };
export const sprouts: D = (c) => { const r = rng(2); base(c, 34, 32); for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 56, y = 6 + (r() - 0.5) * 38, a = r() * 6; line(c, '#f4f2e0', 4, x, y, x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a + 0.7) * 19, y + Math.sin(a + 0.7) * 17); c.fillStyle = '#e6d489'; ell(c, x, y, 4, 3); c.fill(); } };
export const kettle: D = (c) => { base(c, 30, 40); paint(c, () => { c.beginPath(); c.moveTo(-22, -34); c.lineTo(20, -34); c.lineTo(25, 38); c.quadraticCurveTo(0, 46, -27, 38); c.closePath(); }, '#d8ecf2', { box: [-27, -34, 52, 78], line: 2, strokes: 3 }); c.save(); c.globalAlpha = 0.8; paint(c, () => { c.beginPath(); c.moveTo(-24, -14); c.quadraticCurveTo(0, -8, 22, -14); c.lineTo(25, 37); c.quadraticCurveTo(0, 45, -27, 37); c.closePath(); }, '#8fd0e6', { box: [-27, -14, 52, 56], line: 1.2, strokes: 4 }); c.restore(); c.strokeStyle = '#7fa8b8'; c.lineWidth = 5; c.beginPath(); c.arc(25, 0, 14, -1.3, 1.4); c.stroke(); gloss(c, -14, 8, 4, 16, 0, 0.8); };
export const stick: D = (c) => { base(c, 34, 24); for (const y of [-9, 5]) { paint(c, () => rr(c, -38, y - 7, 76, 14, 7), '#a5622e', { box: [-38, y - 7, 76, 14], line: 1.9, dir: 0 }); ell(c, 34, y, 4, 5); c.strokeStyle = '#5e3416'; c.lineWidth = 1.7; c.stroke(); } };
export const mallow: D = (c) => { base(c, 32, 30); for (const [x, y, q] of [[-14, 8, '#fff'], [15, 10, '#ffd6dd'], [0, -12, '#fff8f0']] as [number, number, string][]) { paint(c, () => rr(c, x - 14, y - 11, 28, 23, 9), q, { box: [x - 14, y - 11, 28, 23], line: 1.8, strokes: 2 }); } };
