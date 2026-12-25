/**
 * Painting helpers. Everything in the game is drawn in code: soft gouache-like fills,
 * brush strokes, warm outlines and a wet shine on food.
 */
import { TAU, clamp, lerp, rng } from '../core/util';

export type Ctx = CanvasRenderingContext2D;
export type RGB = [number, number, number];

const memo = new Map<string, RGB>();
export function rgb(c: string): RGB {
  const hit = memo.get(c); if (hit) return hit;
  let r: RGB = [0, 0, 0];
  if (c[0] === '#') {
    const h = c.length === 4 ? c.slice(1).split('').map((x) => x + x).join('') : c.slice(1, 7);
    r = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  } else { const m = c.match(/[\d.]+/g); if (m) r = [+m[0], +m[1], +m[2]]; }
  if (memo.size < 4000) memo.set(c, r);
  return r;
}
export const css = (c: RGB, a = 1) => a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const mix = (a: string, b: string, t: number): string => { const x = rgb(a), y = rgb(b); t = clamp(t); return css([lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)]); };
export const fade = (c: string, a: number) => css(rgb(c), a);
/** amt > 0 lightens towards warm white, < 0 darkens towards warm brown. */
export const tone = (c: string, amt: number) => amt >= 0 ? mix(c, '#fff8e6', amt) : mix(c, '#2b1420', -amt);
/** Walk through a list of colours: ramp(['raw','golden','burnt'], 0..n-1) */
export const ramp = (cs: string[], t: number) => { t = clamp(t, 0, cs.length - 1); const i = Math.min(cs.length - 2, Math.floor(t)); return cs.length < 2 ? cs[0] : mix(cs[i], cs[i + 1], t - i); };

export function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return [c, c.getContext('2d')!];
}

/** Closed wobbly outline through n points. */
export function blob(ctx: Ctx, x: number, y: number, rx: number, ry: number, seed = 1, amp = 0.06, n = 10, rot = 0) {
  const r = rng(seed), px: number[] = [], py: number[] = [], off = r() * TAU;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + off, k = 1 + (r() - 0.5) * 2 * amp;
    const ux = Math.cos(a) * rx * k, uy = Math.sin(a) * ry * k;
    px.push(x + ux * Math.cos(rot) - uy * Math.sin(rot)); py.push(y + ux * Math.sin(rot) + uy * Math.cos(rot));
  }
  ctx.beginPath();
  ctx.moveTo((px[n - 1] + px[0]) / 2, (py[n - 1] + py[0]) / 2);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; ctx.quadraticCurveTo(px[i], py[i], (px[i] + px[j]) / 2, (py[i] + py[j]) / 2); }
  ctx.closePath();
}
export function ell(ctx: Ctx, x: number, y: number, rx: number, ry = rx, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); }
export function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[]) {
  ctx.beginPath(); const q = Array.isArray(r) ? r : [r, r, r, r], m = Math.min(Math.abs(w), Math.abs(h)) / 2;
  const [a, b, c, d] = q.map((v) => Math.min(v, m));
  ctx.moveTo(x + a, y); ctx.lineTo(x + w - b, y); ctx.quadraticCurveTo(x + w, y, x + w, y + b);
  ctx.lineTo(x + w, y + h - c); ctx.quadraticCurveTo(x + w, y + h, x + w - c, y + h);
  ctx.lineTo(x + d, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - d); ctx.lineTo(x, y + a); ctx.quadraticCurveTo(x, y, x + a, y); ctx.closePath();
}
export function poly(ctx: Ctx, pts: number[][], close = true) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); if (close) ctx.closePath(); }

/** Soft wet highlight. */
export function gloss(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = -0.5, a = 0.6) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(255,255,250,${a})`); g.addColorStop(0.55, `rgba(255,255,250,${a * 0.5})`); g.addColorStop(1, 'rgba(255,255,250,0)');
  ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
}
export function shadow(ctx: Ctx, x: number, y: number, rx: number, ry: number, a = 0.35, c = '#2b1420') {
  ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 1);
  g.addColorStop(0, fade(c, a)); g.addColorStop(1, fade(c, 0)); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
}

export interface PaintOpts { light?: number; dark?: number; line?: number; lineA?: number; seed?: number; strokes?: number; sw?: number; dir?: number; sa?: number; box: [number, number, number, number]; }
/** Fill the current path like gouache: light from the top left, brush strokes inside, a warm outline. */
export function paint(ctx: Ctx, path: () => void, color: string, o: PaintOpts) {
  const [x, y, w, h] = o.box, r = rng(o.seed ?? 7);
  ctx.save(); path();
  const g = ctx.createLinearGradient(x + w * 0.15, y, x + w * 0.8, y + h);
  g.addColorStop(0, tone(color, o.light ?? 0.22)); g.addColorStop(0.45, color); g.addColorStop(1, tone(color, -(o.dark ?? 0.2)));
  ctx.fillStyle = g; ctx.fill();
  const n = o.strokes ?? 10;
  if (n) {
    ctx.clip(); ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const sx = x + r() * w, sy = y + r() * h, L = (0.15 + r() * 0.3) * Math.max(w, h), a = (o.dir ?? 0.4) + (r() - 0.5) * 0.5;
      ctx.strokeStyle = fade(tone(color, r() < 0.5 ? 0.3 : -0.22), (o.sa ?? 0.2) * (0.5 + r()));
      ctx.lineWidth = (o.sw ?? Math.min(w, h) * 0.12) * (0.4 + r());
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + Math.cos(a) * L * 0.5 + (r() - 0.5) * L * 0.2, sy + Math.sin(a) * L * 0.5 + (r() - 0.5) * L * 0.2, sx + Math.cos(a) * L, sy + Math.sin(a) * L); ctx.stroke();
    }
  }
  ctx.restore();
  if (o.line !== 0) { ctx.save(); path(); ctx.lineJoin = 'round'; ctx.lineWidth = o.line ?? 3; ctx.strokeStyle = fade(tone(color, -0.62), o.lineA ?? 0.75); ctx.stroke(); ctx.restore(); }
}

/** A tile of paper grain laid over finished paintings. */
let grainC: HTMLCanvasElement | null = null;
export function grain(ctx: Ctx, w: number, h: number, a = 0.5) {
  if (!grainC) {
    const [c, g] = canvas(220, 220), r = rng(99), d = g.createImageData(220, 220);
    for (let i = 0; i < d.data.length; i += 4) { const v = 255 - (r() ** 3) * 46; d.data[i] = v; d.data[i + 1] = v - 2; d.data[i + 2] = v - 5; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); grainC = c;
  }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = a; ctx.fillStyle = ctx.createPattern(grainC, 'repeat')!; ctx.fillRect(0, 0, w, h); ctx.restore();
}

/** Cached little pictures (food pieces are drawn hundreds of times). */
const sprites = new Map<string, HTMLCanvasElement>();
export function sprite(key: string, size: number, draw: (ctx: Ctx, s: number) => void): HTMLCanvasElement {
  let c = sprites.get(key);
  if (!c) {
    if (sprites.size > 1400) sprites.clear();
    const px = Math.min(420, Math.ceil(size * 1.6)); const made = canvas(px, px); c = made[0];
    made[1].translate(px / 2, px / 2); made[1].scale(px / size, px / size); draw(made[1], size); sprites.set(key, c);
  }
  return c;
}
export function stamp(ctx: Ctx, c: HTMLCanvasElement, x: number, y: number, size: number, rot = 0, sx = 1, sy = 1) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(sx, sy); ctx.drawImage(c, -size / 2, -size / 2, size, size); ctx.restore();
}

/* ---------- tableware, seen from above ---------- */
export function plate(ctx: Ctx, r: number, base = '#fbfaf4', rim = '#2446a6', y = 0) {
  shadow(ctx, r * 0.05, y + r * 0.1, r * 1.16, r * 1.14, 0.42);
  paint(ctx, () => ell(ctx, 0, y, r), base, { box: [-r, y - r, r * 2, r * 2], light: 0.3, dark: 0.12, line: r * 0.012, strokes: 14, sa: 0.12 });
  ctx.save(); ell(ctx, 0, y, r * 0.965); ctx.lineWidth = r * 0.035; ctx.strokeStyle = fade(rim, 0.9); ctx.stroke();
  const g = ctx.createRadialGradient(-r * 0.12, y - r * 0.14, r * 0.5, 0, y, r * 0.76);
  g.addColorStop(0, tone(base, 0.2)); g.addColorStop(0.86, tone(base, -0.02)); g.addColorStop(1, tone(base, -0.16));
  ell(ctx, 0, y, r * 0.74); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = r * 0.008; ctx.strokeStyle = fade(tone(base, -0.5), 0.35); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = r * 0.03; ctx.beginPath(); ctx.arc(0, y, r * 0.87, -2.7, -1.9); ctx.stroke(); ctx.restore();
}
export function bowl(ctx: Ctx, r: number, out = '#3f63bd', inn = '#f6f3e8', y = 0) {
  shadow(ctx, r * 0.05, y + r * 0.12, r * 1.18, r * 1.14, 0.45);
  paint(ctx, () => ell(ctx, 0, y, r), out, { box: [-r, y - r, r * 2, r * 2], light: 0.35, dark: 0.35, line: r * 0.014, strokes: 12 });
  ctx.save(); ell(ctx, 0, y, r * 0.93); const g = ctx.createRadialGradient(r * 0.1, y + r * 0.14, r * 0.1, 0, y, r * 0.95);
  g.addColorStop(0, tone(inn, 0.1)); g.addColorStop(0.7, tone(inn, -0.08)); g.addColorStop(1, tone(inn, -0.34)); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = r * 0.012; ctx.strokeStyle = fade(tone(inn, -0.6), 0.4); ctx.stroke();
  ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = r * 0.025; ctx.beginPath(); ctx.arc(0, y, r * 0.965, -2.75, -1.8); ctx.stroke(); ctx.restore();
}

/** Steam that curls upward. Call every frame. */
export function steam(ctx: Ctx, t: number, x: number, y: number, w: number, n = 5, a = 0.35, h = 300) {
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const p = (t * 0.22 + i / n + (i * 0.37) % 1) % 1, k = Math.sin(p * Math.PI);
    const sx = x + ((i * 0.618) % 1 - 0.5) * w + Math.sin(t * 1.1 + i * 2.1 + p * 5) * 26 * p, sy = y - p * h, rad = 26 + p * 62;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad); g.addColorStop(0, `rgba(255,255,255,${a * k * 0.55})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
  }
  ctx.restore();
}
export function smoke(ctx: Ctx, t: number, x: number, y: number, w: number, k: number) {
  if (k <= 0) return; ctx.save();
  for (let i = 0; i < 7; i++) {
    const p = (t * 0.3 + i / 7) % 1, sx = x + (((i * 0.618) % 1) - 0.5) * w + Math.sin(t * 0.9 + i + p * 4) * 40 * p, sy = y - p * 380, rad = 40 + p * 110;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad); g.addColorStop(0, `rgba(60,52,56,${0.42 * k * Math.sin(p * Math.PI)})`); g.addColorStop(1, 'rgba(60,52,56,0)');
    ctx.fillStyle = g; ctx.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
  }
  ctx.restore();
}
