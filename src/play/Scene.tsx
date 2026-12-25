/** The picture you cook on: a canvas that fills its box, 1000 units across its short side, with touch and mouse in the same units. */
import { useEffect, useRef } from 'preact/hooks';
import { Ctx, canvas, fade, grain, paint, rr, shadow, tone } from '../art/paint';
import { rng } from '../core/util';

export interface View { w: number; h: number; s: number; hw: number; hh: number; t: number; dt: number }
export interface Pt { x: number; y: number; dx: number; dy: number; sp: number }
export type Bg = 'wood' | 'marble' | 'stove' | 'cloth' | 'oven' | 'dark';
export interface SceneProps { draw: (c: Ctx, v: View) => void; down?: (p: Pt) => void; move?: (p: Pt) => void; up?: (p: Pt) => void; hover?: (p: Pt) => void; bg?: Bg; label: string; cloth?: string; cursor?: string }

export function paintBg(c: Ctx, w: number, h: number, bg: Bg, cloth = '#2446a6') {
  const r = rng(bg.length * 31 + 5);
  if (bg === 'wood' || bg === 'dark') {
    const base = bg === 'dark' ? '#5b3a26' : '#d9a463'; c.fillStyle = base; c.fillRect(0, 0, w, h); const ph = Math.max(54, Math.min(w, h) / 4.6);
    for (let y = 0, i = 0; y < h; y += ph, i++) {
      const q = tone(base, (r() - 0.5) * 0.18); c.fillStyle = q; c.fillRect(0, y, w, ph);
      for (let k = 0; k < 26; k++) { const yy = y + r() * ph, a = r() * 0.18; c.strokeStyle = fade(tone(q, r() < 0.6 ? -0.35 : 0.35), a); c.lineWidth = 0.6 + r() * 2.4; c.beginPath(); c.moveTo(0, yy); c.bezierCurveTo(w * 0.3, yy + (r() - 0.5) * 14, w * 0.7, yy + (r() - 0.5) * 14, w, yy + (r() - 0.5) * 6); c.stroke(); }
      if (r() < 0.75) { const kx = r() * w, ky = y + ph * (0.3 + r() * 0.4); for (let k = 5; k > 0; k--) { c.strokeStyle = fade(tone(q, -0.45), 0.16); c.lineWidth = 1.6; c.beginPath(); c.ellipse(kx, ky, k * 6.4, k * 2.8, 0, 0, 7); c.stroke(); } }
      c.fillStyle = fade(tone(base, -0.55), 0.55); c.fillRect(0, y, w, 1.6); c.fillStyle = 'rgba(255,240,210,.28)'; c.fillRect(0, y + 1.6, w, 1.4);
    }
  } else if (bg === 'marble') {
    c.fillStyle = '#eef0ee'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h; c.strokeStyle = `rgba(120,132,150,${0.05 + r() * 0.13})`; c.lineWidth = 0.8 + r() * 5; c.beginPath(); c.moveTo(x, y); let a = -0.7 + r() * 0.5, X = x, Y = y; for (let k = 0; k < 8; k++) { a += (r() - 0.5) * 0.9; X += Math.cos(a) * 44; Y -= Math.sin(a) * 44; c.lineTo(X, Y); } c.stroke(); }
    for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(255,252,240,${r() * 0.9})`; c.beginPath(); c.arc(r() * w, r() * h, r() * 1.8, 0, 7); c.fill(); }
  } else if (bg === 'stove') {
    c.fillStyle = '#f4f3ea'; c.fillRect(0, 0, w, h); const g = c.createRadialGradient(w * 0.3, h * 0.1, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.8); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(120,110,140,.32)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2446a6'; c.lineWidth = 7; rr(c, 8, 8, w - 16, h - 16, 26); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.6; rr(c, 6, 6, w - 12, h - 12, 28); c.stroke();
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(36,40,90,${0.1 + r() * 0.25})`; c.beginPath(); c.arc(r() * w, r() * h, 0.6 + r() * 1.6, 0, 7); c.fill(); }
    const m = Math.min(w, h), X = w / 2, Y = h / 2; c.lineCap = 'round'; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { c.strokeStyle = 'rgba(30,20,40,.25)'; c.lineWidth = m * 0.045; c.beginPath(); c.moveTo(X + a * m * 0.2 + 3, Y + b * m * 0.2 + 6); c.lineTo(X + a * m * 0.475 + 3, Y + b * m * 0.475 + 6); c.stroke(); c.strokeStyle = '#2f2f3a'; c.lineWidth = m * 0.036; c.beginPath(); c.moveTo(X + a * m * 0.2, Y + b * m * 0.2); c.lineTo(X + a * m * 0.475, Y + b * m * 0.475); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = m * 0.008; c.beginPath(); c.moveTo(X + a * m * 0.2 - 3, Y + b * m * 0.2 - 4); c.lineTo(X + a * m * 0.47 - 3, Y + b * m * 0.47 - 4); c.stroke(); }
  } else if (bg === 'cloth') {
    c.fillStyle = '#fffefa'; c.fillRect(0, 0, w, h); const q = Math.max(26, Math.min(w, h) / 13); c.fillStyle = fade(cloth, 0.3); for (let x = -q / 2; x < w; x += q * 2) c.fillRect(x, 0, q, h); for (let y = -q / 2; y < h; y += q * 2) c.fillRect(0, y, w, q);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; for (let x = 0; x < w; x += 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } const g = c.createRadialGradient(w * 0.35, h * 0.2, 0, w / 2, h / 2, Math.max(w, h) * 0.75); g.addColorStop(0, 'rgba(255,250,225,.5)'); g.addColorStop(1, 'rgba(60,30,60,.22)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  } else {
    c.fillStyle = '#ffd66b'; c.fillRect(0, 0, w, h); const q = Math.max(34, Math.min(w, h) / 9); for (let y = 0, i = 0; y < h; y += q, i++) for (let x = -(i % 2) * q; x < w; x += q * 2) { c.fillStyle = fade(tone('#ffd66b', (r() - 0.4) * 0.3), 0.9); rr(c, x + 1.5, y + 1.5, q * 2 - 3, q - 3, 4); c.fill(); c.strokeStyle = 'rgba(190,120,30,.22)'; c.lineWidth = 1.2; c.stroke(); }
  }
  if (bg !== 'cloth' && bg !== 'oven' && bg !== 'stove') { const g = c.createRadialGradient(w * 0.3, h * 0.12, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.8); g.addColorStop(0, 'rgba(255,246,214,.34)'); g.addColorStop(1, 'rgba(50,20,40,.26)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  grain(c, w, h, 0.45);
}

export function Scene(p: SceneProps) {
  const ref = useRef<HTMLCanvasElement>(null), api = useRef(p); api.current = p;
  useEffect(() => {
    const el = ref.current!, c = el.getContext('2d')!; let bgC: HTMLCanvasElement | null = null, bgK = '', raf = 0, last = performance.now(), t0 = last, W = 0, H = 0, dpr = 1, alive = true;
    const size = () => { const b = el.getBoundingClientRect(); W = Math.max(60, b.width); H = Math.max(60, b.height); dpr = Math.min(2, window.devicePixelRatio || 1); el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); bgK = ''; };
    const ro = new ResizeObserver(size); ro.observe(el); size();
    const frame = (now: number) => {
      if (!alive) return; raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (document.hidden) return;
      const { draw, bg = 'wood', cloth } = api.current, k = bg + W + 'x' + H + cloth;
      if (k !== bgK) { const [b, g] = canvas(W * dpr, H * dpr); g.scale(dpr, dpr); paintBg(g, W, H, bg, cloth); bgC = b; bgK = k; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bgC!, 0, 0); const s = Math.min(W, H) / 1000; c.setTransform(dpr * s, 0, 0, dpr * s, (W / 2) * dpr, (H / 2) * dpr);
      try { draw(c, { w: W, h: H, s, hw: W / 2 / s, hh: H / 2 / s, t: (now - t0) / 1000, dt }); } catch (e) { alive = false; throw e; }
    };
    raf = requestAnimationFrame(frame);
    let lx = 0, ly = 0, lt = 0, on = -1; const pt = (e: PointerEvent): Pt => { const b = el.getBoundingClientRect(), s = Math.min(W, H) / 1000, x = (e.clientX - b.left - W / 2) / s, y = (e.clientY - b.top - H / 2) / s, n = performance.now(), d = Math.max(1, n - lt) / 1000, dx = lt ? x - lx : 0, dy = lt ? y - ly : 0; lx = x; ly = y; lt = n; return { x, y, dx, dy, sp: Math.hypot(dx, dy) / d }; };
    const dn = (e: PointerEvent) => { if (on !== -1) return; on = e.pointerId; try { el.setPointerCapture(on); } catch { /* synthetic pointers */ } lt = 0; api.current.down?.(pt(e)); e.preventDefault(); };
    const mv = (e: PointerEvent) => { if (e.pointerId === on) api.current.move?.(pt(e)); else if (on === -1) api.current.hover?.(pt(e)); };
    const up = (e: PointerEvent) => { if (e.pointerId !== on) return; const q = pt(e); on = -1; lt = 0; api.current.up?.(q); };
    el.addEventListener('pointerdown', dn); el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); el.removeEventListener('pointerdown', dn); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
  }, []);
  return <canvas ref={ref} class="scene" role="img" aria-label={p.label} style={p.cursor ? { cursor: p.cursor } : undefined} />;
}

/* ---------- tools drawn over the scene ---------- */
export function spoon(c: Ctx, x: number, y: number, rot = -0.7, kind: 'wood' | 'whisk' | 'spatula' | 'fork' | 'brush' | 'knife' | 'offset' = 'wood', len = 430) {
  c.save(); c.translate(x, y); c.rotate(rot); shadow(c, len * 0.5 + 12, 26, len * 0.6, 26, 0.25);
  if (kind === 'whisk') { c.lineCap = 'round'; for (let i = -3; i <= 3; i++) { c.strokeStyle = '#7e828c'; c.lineWidth = 5; c.beginPath(); c.moveTo(150, i * 3); c.bezierCurveTo(90, i * 24, -30, i * 26, -34, 0); c.stroke(); c.strokeStyle = '#eef0f4'; c.lineWidth = 2; c.stroke(); } paint(c, () => rr(c, 145, -13, len - 145, 26, 13), '#e8452c', { box: [145, -13, len - 145, 26], line: 3, dir: 0 }); }
  else if (kind === 'knife') { paint(c, () => { c.beginPath(); c.moveTo(-10, -6); c.lineTo(250, -34); c.lineTo(250, 30); c.quadraticCurveTo(90, 34, -10, -6); c.closePath(); }, '#d9dee6', { box: [-10, -34, 260, 68], line: 3, dir: 0 }); paint(c, () => rr(c, 248, -30, 170, 40, 14), '#5b3322', { box: [248, -30, 170, 40], line: 3, dir: 0 }); }
  else if (kind === 'brush') { paint(c, () => rr(c, 60, -13, len - 60, 26, 13), '#d9a463', { box: [60, -13, len - 60, 26], line: 3, dir: 0 }); paint(c, () => rr(c, 34, -24, 40, 48, 5), '#c9ccd2', { box: [34, -24, 40, 48], line: 3 }); paint(c, () => { c.beginPath(); c.moveTo(36, -22); c.quadraticCurveTo(-14, -30, -24, -6); c.quadraticCurveTo(-24, 22, 36, 22); c.closePath(); }, '#f3e2b8', { box: [-24, -26, 60, 50], line: 2.4, dir: 0, strokes: 14 }); }
  else if (kind === 'offset') { paint(c, () => rr(c, -30, -21, 230, 42, 20), '#dfe4ea', { box: [-30, -21, 230, 42], line: 3, dir: 0 }); paint(c, () => rr(c, 196, -17, len - 196, 34, 14), '#2446a6', { box: [196, -17, len - 196, 34], line: 3, dir: 0 }); }
  else if (kind === 'spatula') { paint(c, () => rr(c, -34, -40, 118, 80, 16), '#c9ccd2', { box: [-34, -40, 118, 80], line: 3 }); for (const y of [-18, 0, 18]) { c.strokeStyle = 'rgba(40,40,60,.5)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, y); c.lineTo(50, y); c.stroke(); } paint(c, () => rr(c, 82, -12, len - 82, 24, 12), '#5b3322', { box: [82, -12, len - 82, 24], line: 3, dir: 0 }); }
  else if (kind === 'fork') { c.lineCap = 'round'; for (const y of [-15, -5, 5, 15]) { c.strokeStyle = '#7e828c'; c.lineWidth = 7; c.beginPath(); c.moveTo(-34, y); c.lineTo(50, y); c.stroke(); c.strokeStyle = '#eef0f4'; c.lineWidth = 3.4; c.stroke(); } paint(c, () => rr(c, 44, -20, 46, 40, 16), '#d9dee6', { box: [44, -20, 46, 40], line: 3 }); paint(c, () => rr(c, 86, -8, len - 86, 16, 8), '#d9dee6', { box: [86, -8, len - 86, 16], line: 3, dir: 0 }); }
  else { paint(c, () => { c.beginPath(); c.moveTo(-44, 0); c.bezierCurveTo(-46, -48, 50, -50, 82, -12); c.lineTo(len, -13); c.quadraticCurveTo(len + 15, 0, len, 13); c.lineTo(82, 12); c.bezierCurveTo(50, 50, -46, 48, -44, 0); c.closePath(); }, '#c98a4a', { box: [-44, -44, len + 50, 88], line: 3.4, dir: 0, strokes: 12 }); c.fillStyle = 'rgba(80,40,20,.2)'; c.beginPath(); c.ellipse(6, 0, 36, 25, 0, 0, 7); c.fill(); }
  c.restore();
}
