/** How food moves when you push it about. The spoon shoves what it touches, soup and oil carry it round and keep turning after you stop, a dry pan holds it back. Only for show: the rules of a step never look at this. */
import { food } from '../art/foods';
import { clamp } from '../core/util';
import type { Batch } from './kit';

type Pt = Batch['pts'][number] & { vx?: number; vy?: number; vr?: number };
export interface Env { /** radius of the vessel */ R: number; /** 0 dry .. 1 deep enough to swim in */ wet: number; thick?: number; /** 0..1 how hard it boils */ boil?: number; /** a little fat under the food */ oil?: number; /** sides that let everything slide back to the middle: wok, bowl */ round?: number; /** half the width of the tool */ wide?: number }
const STRANDS = ['long', 'ribbon', 'noodle'];
export class Flow {
  /** how fast the liquid turns, radians a second, and how far it has turned */ w = 0; turn = 0;
  /** speed of the tool, units a second */ vx = 0; vy = 0; private lx = 0; private ly = 0; private was = false; private t = 0;
  step(dt: number, batches: Batch[], tool: { x: number; y: number; on: boolean }, e: Env) {
    if (dt <= 0) return; this.t += dt; const { R } = e, thick = e.thick ?? 0, boil = e.boil ?? 0, fresh = tool.on && !this.was, k0 = Math.min(1, dt * 26);
    let vx = 0, vy = 0; if (tool.on && !fresh) { vx = clamp((tool.x - this.lx) / dt, -1700, 1700); vy = clamp((tool.y - this.ly) / dt, -1700, 1700); } this.vx += (vx - this.vx) * k0; this.vy += (vy - this.vy) * k0; this.lx = tool.x; this.ly = tool.y; this.was = tool.on; vx = this.vx; vy = this.vy;
    const sp = Math.hypot(vx, vy), wide = e.wide ?? 66, swim = e.wet > 0.2, slip = Math.exp(-dt * (0.42 + thick * 7)), r2 = Math.max(tool.x ** 2 + tool.y ** 2, (R * 0.42) ** 2);
    if (tool.on && sp > 30) this.w += (clamp((tool.x * vy - tool.y * vx) / r2, -7, 7) * 0.62 - this.w) * Math.min(1, dt * 2.6 * (1 - thick * 0.5)); this.w *= slip; this.turn += this.w * dt;
    const n = dt > 0.026 ? 2 : 1, h = dt / n, big: [Pt, number][] = []; let i = 0;
    for (const b of batches) {
      const F = food(b.id); if (STRANDS.includes(F.p)) { const p = b.pts[0] as Pt; if (p) { const on = tool.on ? (tool.x * vy - tool.y * vx) / r2 : 0; p.vr = (p.vr ?? 0) + ((swim ? this.w * 0.9 : on * 0.42) - (p.vr ?? 0)) * Math.min(1, dt * (swim ? 2.4 : 7)); p.r += p.vr * dt; } continue; }
      const rad = F.s * 0.42, M = R - rad, crowd = b.pts.length < 60 && F.s > 34;
      for (const p of b.pts as Pt[]) {
        i++; let ax = p.vx ?? 0, ay = p.vy ?? 0, ar = p.vr ?? 0;
        for (let s = 0; s < n; s++) {
          const dx = p.x - tool.x, dy = p.y - tool.y, d = Math.hypot(dx, dy) || 1, near = tool.on ? Math.exp(-(d * d) / 26000) : 0;
          if (swim) { // it goes where the liquid goes
            let ux = -p.y * this.w, uy = p.x * this.w; if (near > 0.02) { ux += (vx * 0.85 - ux) * near; uy += (vy * 0.85 - uy) * near; }
            if (boil > 0.02) { const q = this.t * 0.9 + i * 0.05; ux += boil * 165 * Math.sin(p.y * 0.013 + q + Math.cos(p.x * 0.009 - q * 0.7)); uy += boil * 165 * Math.cos(p.x * 0.012 - q * 1.1 + Math.sin(p.y * 0.01 + q * 0.6)); }
            const g = Math.min(1, h * (4.6 + thick * 9)); ax += (ux - ax) * g; ay += (uy - ay) * g; { const m = Math.hypot(p.x, p.y) / R, c = (Math.abs(this.w) * 240 + 60) * Math.max(0, m - 0.3) * h * 2; ax -= (p.x / R) * c; ay -= (p.y / R) * c; } ar += (this.w + boil * Math.sin(i * 2.1 + this.t) * 1.4 - ar) * g;
          } else { const f = Math.exp(-h * (e.oil ? 5.2 : 8.5)); ax *= f; ay *= f; ar *= f; if (e.round) { const m = Math.hypot(p.x, p.y) / R, pull = e.round * 900 * Math.max(0, m - 0.35); ax -= (p.x / R) * pull * h; ay -= (p.y / R) * pull * h; } }
          const reach = wide + rad; if (tool.on && d < reach) { // and the tool itself pushes: carried along in front, shouldered aside at the edges
            const q = 1 - d / reach, g = Math.min(1, h * (10 + 26 * q)); ax += (vx * 0.96 - ax) * g; ay += (vy * 0.96 - ay) * g; const out = Math.min(sp, 900) * 1.9 * q * h * 9; const side = swim ? 0.2 : 0.42; ax += (dx / d) * out * side; ay += (dy / d) * out * side; ar += ((dx * vy - dy * vx) / (reach * reach)) * 0.5 * g; p.o = p.o * (1 - h * 2 * q) + (Math.random() - 0.5) * 0.7 * h * q; }
          p.x += ax * h; p.y += ay * h; p.r += ar * h;
          const m = Math.hypot(p.x, p.y); if (m > M && M > 1) { const nx = p.x / m, ny = p.y / m, v = ax * nx + ay * ny; p.x = nx * M; p.y = ny * M; if (v > 0) { ax -= nx * v * 1.25; ay -= ny * v * 1.25; } }
        }
        p.vx = ax; p.vy = ay; p.vr = ar; if (crowd && big.length < 90) big.push([p, rad]);
      }
    }
    // the larger pieces make room for each other
    for (let a = 0; a < big.length; a++) for (let c = a + 1; c < big.length; c++) { const [p, r1] = big[a], [q, r0] = big[c], dx = q.x - p.x, dy = q.y - p.y, need = (r1 + r0) * 0.86, d2 = dx * dx + dy * dy; if (d2 >= need * need || d2 < 1e-3) continue; const d = Math.sqrt(d2), o = (need - d) * Math.min(0.5, dt * 9), nx = dx / d, ny = dy / d; p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o; const v = ((q.vx ?? 0) - (p.vx ?? 0)) * nx + ((q.vy ?? 0) - (p.vy ?? 0)) * ny; if (v < 0) { p.vx! += nx * v * 0.45; p.vy! += ny * v * 0.45; q.vx! -= nx * v * 0.45; q.vy! -= ny * v * 0.45; } }
  }
  /** speed of the tool, 0..1 */
  get rush() { return clamp(Math.hypot(this.vx, this.vy) / 1300); }
}
