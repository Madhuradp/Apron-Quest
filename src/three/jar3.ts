/** A glass jar you shake: ice, a drink and the foam that builds up. */
import * as T from 'three';
import { clamp, lerp } from '../core/util';
import { ramp } from './foods3';
import { foodMat } from './mat';
import { rnd } from './noise';
import { block, masked, slab } from './shapes';
import { brushed, glass, mesh, turned } from './stuff';

export class Jar3 {
  g = new T.Group(); jar = new T.Group(); liq: T.Mesh; foam: T.Mesh; ice: { m: T.Mesh; v: number; y: number; a: number; r: number; s: number }[] = []; a: T.Color; b: T.Color; tilt = 0; y = 0; vy = 0; bub: T.InstancedMesh; o = new T.Object3D();
  constructor(hue: [string, string]) {
    this.a = new T.Color(hue[0]); this.b = new T.Color(hue[1]); const j = this.jar, body = (r: number, h: number) => masked(turned([[0, 0], [r * 0.86, 0], [r, 0.16], [r, h], [0, h]], 56));
    this.liq = mesh(body(1.5, 1), foodMat({ c: ramp([hue[0], hue[0]]), rough: 0.16, wet: 0.5, sss: 0.6, bump: 0.02, patch: 0, speck: 0, vary: 0 }, false), { cast: false }); this.foam = mesh(slab(() => 1.5, 1, { seg: 56, rings: 8, soft: 0.02, top: (x, z) => 0.05 * Math.sin(x * 5) * Math.cos(z * 5) }), foodMat({ c: ramp(['#fbf1de', '#f6e6cb']), rough: 0.6, wet: 0.2, sss: 0.8, bump: 0.9, kind: 1, ns: 2.4, patch: 0 }, false), { cast: false });
    const im = foodMat({ c: ramp(['#dff2f8', '#dff2f8']), rough: 0.1, wet: 0.9, coat: 0.7, sss: 0.9, bump: 0.06, patch: 0 }, false), r = rnd(4); for (let i = 0; i < 6; i++) { const m = mesh(block(0.86, 0.8, 0.82, { r: 0.16, seg: 5, rough: 0.05, seed: i }), im); this.ice.push({ m, v: 0, y: 0, a: i * 1.05 + r() * 0.4, r: i ? 0.72 + r() * 0.14 : 0.05, s: 0.86 + r() * 0.2 }); j.add(m); }
    const n = 60, bm = new T.MeshPhysicalMaterial({ color: '#fff6e4', roughness: 0.3, transparent: true, opacity: 0.55, depthWrite: false }); this.bub = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), bm, n); this.bub.count = 0; j.add(this.bub);
    j.add(this.liq, this.foam, mesh(turned([[0, -0.05], [1.45, -0.05], [1.62, 0.12], [1.62, 4.9], [1.4, 5.25], [1.4, 5.55]], 72), glass('#eef6f4', 0.08), { cast: false }), mesh(turned([[0, 6.12], [1.4, 6.1], [1.52, 6.0], [1.52, 5.4], [1.44, 5.36]], 56), brushed()));
    this.g.add(j);
  }
  /** k 0..1 how far along; y = the hand's height, speed 0..1 */
  step(t: number, dt: number, s: { k: number; x: number; y: number; on: boolean; speed: number }) {
    const ty = s.on ? clamp(1.1 - s.y / 190, -0.2, 2.6) : 0, py = this.y; this.y += (ty - this.y) * Math.min(1, dt * 16 || 1); const v = dt ? (this.y - py) / dt : 0, acc = v - this.vy; this.vy = v; this.tilt += ((s.on ? clamp(s.x / 420, -0.7, 0.7) : 0) - this.tilt) * Math.min(1, dt * 9 || 1); this.jar.position.set(Math.sin(this.tilt) * 0.9, 0.05 + this.y, 0); this.jar.rotation.z = -this.tilt * 0.62 + Math.sin(t * 40) * 0.012 * s.speed;
    const k = clamp(s.k), H = 2.9, up = clamp(Math.abs(v) / 9), c = this.a.clone().lerp(this.b, k); (this.liq.material as T.MeshPhysicalMaterial).userData.u.uC.value.forEach((q: T.Color, i: number) => { if (i < 2) q.copy(c); }); this.liq.scale.y = H; this.liq.position.y = 0.12; this.foam.position.y = 0.12 + H + 0.5 * (0.06 + k * 1.0) + up * 0.15; this.foam.scale.set(0.995, 0.06 + k * (1.0 + up * 0.5), 0.995);
    for (const q of this.ice) { q.v += (-dt * 26 - acc * 0.55 * (0.6 + q.s * 0.5)) ; q.y += q.v * dt; const lo = H - 0.25 + q.s * 0.2 + (q.r < 0.2 ? 0.42 : 0); if (q.y < lo) { q.y = lerp(q.y, lo, Math.min(1, dt * 16)); if (q.v < -2.5) q.v = -q.v * 0.42; else q.v *= 0.6; } if (q.y > 4.45) { q.y = 4.45; q.v = -Math.abs(q.v) * 0.4; } q.a += dt * (0.2 + s.speed * 1.4); q.m.position.set(Math.cos(q.a) * q.r, q.y + 0.1, Math.sin(q.a) * q.r); q.m.rotation.set(q.a * 0.6 + q.y * 0.3, q.a * 1.3, q.y * 0.5); q.m.scale.setScalar(q.s); }
    this.bub.count = Math.round(60 * clamp(k * 1.2 + up * 0.4)); for (let i = 0; i < this.bub.count; i++) { const a = i * 2.39 + t * 0.2, h = ((i * 0.618 + t * (0.18 + up * 0.5)) % 1); this.o.position.set(Math.cos(a) * 1.5, 0.3 + h * (H - 0.1), Math.sin(a) * 1.5); this.o.scale.setScalar(0.022 + ((i * 7) % 5) * 0.011); this.o.updateMatrix(); this.bub.setMatrixAt(i, this.o.matrix); } this.bub.instanceMatrix.needsUpdate = true;
  }
}
