/** Soft stuff you can push around: a surface that keeps the marks of a whisk, a ball of dough, a heap of crumbs. */
import * as T from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, lerp } from '../core/util';
import { ramp } from './foods3';
import { Surf, foodMat } from './mat';
import { fbm3, noise3, rnd } from './noise';
import { ball } from './shapes';
import { mesh } from './stuff';

const N = 76;
/** a round pool of batter, cream or paste. It takes grooves from a tool and lets them sink back, slowly when stiff */
export class Field3 {
  mesh: T.Mesh; h = new Float32Array(N * N); m = new Float32Array(N * N); tmp = new Float32Array(N * N); g = new T.BufferGeometry(); u: any; amp = 1; base: ((r: number) => number) | null = null;
  constructor(a: string, b: string, public R: number, surf: Partial<Surf> = {}, seed = 3) {
    const n = N * N, p = new Float32Array(n * 3), nr = new Float32Array(n * 3), uv = new Float32Array(n * 2), mk = new Float32Array(n * 3), ix: number[] = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x = (i / (N - 1)) * 2.04 - 1.02, z = (j / (N - 1)) * 2.04 - 1.02; p.set([x, 0, z], k * 3); nr[k * 3 + 1] = 1; uv.set([x * R, z * R], k * 2); mk[k * 3] = 1; this.m[k] = clamp((fbm3(x * 1.7 + seed, z * 1.7, seed, 2) - 0.5) * 5 + 0.5); if (i < N - 1 && j < N - 1) ix.push(k, k + N, k + 1, k + 1, k + N, k + N + 1); }
    this.g.setAttribute('position', new T.BufferAttribute(p, 3)); this.g.setAttribute('normal', new T.BufferAttribute(nr, 3)); this.g.setAttribute('uv', new T.BufferAttribute(uv, 2)); this.g.setAttribute('mask', new T.BufferAttribute(mk, 3)); this.g.setIndex(ix);
    const mt = foodMat({ c: ramp([a, a]), skin: ramp([b, b]), rough: 0.32, wet: 0.45, sss: 0.6, bump: 0.1, ns: 0.8, speck: 0.02, patch: 0, ...surf }, false); mt.defines!.FOOD_DISC = ''; this.u = mt.userData.u; this.u.uFx.value.set(0, 0.3, 1, 0.4); this.mesh = mesh(this.g, mt, { cast: false }); this.mesh.scale.set(R, 1, R);
  }
  colours(a: string, b: string) { const A = ramp([a, a]), B = ramp([b, b]); for (let i = 0; i < 6; i++) { (this.u.uC.value[i] as T.Color).set(A[i]); (this.u.uS.value[i] as T.Color).set(B[i]); } }
  /** x z = tool, dx dz = movement (world units). stiff 0 runs like milk, 1 stands in peaks. blend 0..1 how even the colour is */
  step(dt: number, o: { x: number; z: number; dx: number; dz: number; on: boolean; stiff: number; blend: number; width?: number; deep?: number; rough?: number }) {
    const { h, m, tmp } = this, R = this.R, C = (v: number) => ((v / R + 1.02) / 2.04) * (N - 1), cx = C(o.x), cz = C(o.z), w = ((o.width ?? 0.5) / R / 2.04) * (N - 1), sp = Math.hypot(o.dx, o.dz), d = (o.deep ?? 0.34) * Math.min(1, sp * 3), gx = (o.dx / R / 2.04) * (N - 1), gz = (o.dz / R / 2.04) * (N - 1);
    if (o.on && sp > 0.002) { const r = Math.ceil(w * 1.9), x0 = Math.max(1, Math.floor(cx - r)), x1 = Math.min(N - 2, Math.ceil(cx + r)), z0 = Math.max(1, Math.floor(cz - r)), z1 = Math.min(N - 2, Math.ceil(cz + r)); for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const e = Math.hypot(i - cx, j - cz) / w; if (e > 1.9) continue; const k = j * N + i, cut = e < 1 ? -((1 - e * e) ** 1.5) : 0.5 * Math.sin(((e - 1) / 0.9) * Math.PI); h[k] += (cut * d - (e < 1 ? h[k] * 0.12 : 0)) * 0.55; if (e < 1.4) { const X = clamp(i - gx, 0, N - 1.01), Z = clamp(j - gz, 0, N - 1.01), a = Math.floor(X), b = Math.floor(Z), u = X - a, v = Z - b, q = b * N + a, up = (m[q] * (1 - u) + m[q + 1] * u) * (1 - v) + (m[q + N] * (1 - u) + m[q + N + 1] * u) * v; tmp[k] = m[k] + (up - m[k]) * 0.85 * (1 - e / 1.5); } else tmp[k] = m[k]; h[k] = clamp(h[k], -0.75, 0.7); }
      for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) if (Math.hypot(i - cx, j - cz) / w < 1.4) m[j * N + i] = tmp[j * N + i]; }
    const rel = Math.min(1, dt * lerp(5.5, 0.05, o.stiff ** 0.7)), dif = Math.min(0.24, dt * lerp(9, 0.7, o.stiff)), bl = Math.min(1, dt * 0.5 * o.blend), P = this.g.getAttribute('position') as T.BufferAttribute, Q = this.g.getAttribute('normal') as T.BufferAttribute, M = this.g.getAttribute('mask') as T.BufferAttribute, pa = P.array as Float32Array, qa = Q.array as Float32Array, ma = M.array as Float32Array, st = (2.04 / (N - 1)) * R, rg = o.rough ?? 0;
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i, av = (h[k - 1] + h[k + 1] + h[k - N] + h[k + N]) / 4; tmp[k] = (h[k] + (av - h[k]) * dif * 2) * (1 - rel); m[k] += (1 - m[k]) * bl; }
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; h[k] = tmp[k]; const x = pa[k * 3], z = pa[k * 3 + 2], b = this.base ? this.base(Math.hypot(x, z)) : 0; pa[k * 3 + 1] = (h[k] + b + (rg ? (noise3(x * 9, z * 9, 3) - 0.5) * rg : 0)) * this.amp; const nx = -(pa[k * 3 + 4] - pa[k * 3 - 2]) / (2 * st), nz = -(pa[(k + N) * 3 + 1] - pa[(k - N) * 3 + 1]) / (2 * st), l = Math.hypot(nx, 1, nz); qa[k * 3] = (nx / l) * R; qa[k * 3 + 1] = 1 / l; qa[k * 3 + 2] = (nz / l) * R; ma[k * 3] = clamp(1 + h[k] * 0.35, 0.72, 1.08); ma[k * 3 + 1] = lerp(m[k], 1, o.blend); }
    P.needsUpdate = Q.needsUpdate = M.needsUpdate = true;
  }
}

/** a ball of dough: ragged at first, satin at the end, soft under the hand */
export class Dough3 {
  mesh: T.Mesh; g: T.BufferGeometry; dir: Float32Array; ns: Float32Array; u: any; dent = 0; dx = 0; dz = 0; private flat = 0;
  constructor(a: string, b: string, public R = 2.3, surf: Partial<Surf> = {}, seed = 4) {
    const g = new T.IcosahedronGeometry(1, 16); g.deleteAttribute('normal'); g.deleteAttribute('uv'); this.g = mergeVertices(g, 1e-4); const p = this.g.getAttribute('position') as T.BufferAttribute, n = p.count; this.dir = new Float32Array(p.array as Float32Array); this.ns = new Float32Array(n * 2); const uv = new Float32Array(n * 2), mk = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const [x, y, z] = [this.dir[i * 3], this.dir[i * 3 + 1], this.dir[i * 3 + 2]]; this.ns[i * 2] = fbm3(x * 2.6 + seed, y * 2.6, z * 2.6, 4) - 0.5; this.ns[i * 2 + 1] = fbm3(x * 1.1 + seed, y * 1.1, z * 1.1, 2) - 0.5; uv.set([x * 2.2 + y, z * 2.2 - y], i * 2); mk[i * 3] = 1; mk[i * 3 + 1] = clamp((noise3(x * 3, y * 3 + seed, z * 3) - 0.35) * 2); } this.g.setAttribute('uv', new T.BufferAttribute(uv, 2)); this.g.setAttribute('mask', new T.BufferAttribute(mk, 3)); this.g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3));
    const mt = foodMat({ c: ramp([a, a]), skin: ramp([b, b]), rough: 0.55, wet: 0.2, sss: 0.55, bump: 1.4, ns: 0.9, speck: 0.03, patch: 0, ...surf }, false); this.u = mt.userData.u; this.u.uFx.value.set(0, 0.4, 1, 0.3); this.mesh = mesh(this.g, mt); this.mesh.frustumCulled = false; this.shape(0.05, 0, 0, 0);
  }
  /** t 0 ragged .. 1 smooth; squash -1..1 along z; dent where the hand presses; rise 0..1 swells it */
  shape(t: number, squash: number, turn: number, dent: number, x = 0, z = 0, rise = 0, low = 0.62) {
    const p = this.g.getAttribute('position') as T.BufferAttribute, a = p.array as Float32Array, R = this.R * (1 + rise * 0.28), sx = 1 + squash * 0.26, sz = 1 - squash * 0.24, H = R * low * (1 - Math.abs(squash) * 0.16) * (1 + rise * 0.25), sh = 0.3 * (1 - t) ** 1.4, big = 0.12 * (1 - t * 0.75); this.flat += (dent - this.flat) * 0.4;
    for (let i = 0; i < p.count; i++) { const X = this.dir[i * 3], Y = this.dir[i * 3 + 1], Z = this.dir[i * 3 + 2], k = 1 + this.ns[i * 2] * sh * 1.6 + this.ns[i * 2 + 1] * big; let x0 = X * R * sx * k, y0 = Y < 0 ? Y * H * 0.55 * k : Y ** 0.9 * H * k; const z0 = Z * R * sz * k; if (Y > -0.2 && this.flat > 0.01) { const d = Math.hypot(x0 - x, z0 - z); y0 -= this.flat * H * 0.6 * Math.exp(-(d * d) / 0.55) - this.flat * 0.12 * Math.exp(-((d - 1.25) ** 2) / 0.12); } a[i * 3] = x0; a[i * 3 + 1] = Math.max(0.02, y0 + H * 0.5); a[i * 3 + 2] = z0; x0 = 0; } p.needsUpdate = true; this.g.computeVertexNormals(); this.mesh.rotation.y = turn; this.u.uP.value.z = lerp(1.5, 0.08, Math.min(1, t * 1.15)); this.top = H * 1.5;
  }
  top = 1;
}

/** loose crumbs, grains, sugar lumps: many small pieces in a heap */
export class Heap3 {
  mesh: T.InstancedMesh; fx: T.InstancedBufferAttribute; at: Float32Array; o = new T.Object3D(); n: number;
  constructor(public R: number, c: string[], n = 420, surf: Partial<Surf> = {}, public high = 0.7, seed = 8, geo?: T.BufferGeometry) { this.n = n; const mt = foodMat({ c: ramp(c), rough: 0.75, wet: 0.1, bump: 0.6, sss: 0.4, vary: 0.14, patch: 0, ...surf }, true); this.mesh = new T.InstancedMesh(geo ?? ball(1, 0.86, 0.94, { seed: 2, seg: 8, rough: 0.35, f: 2 }), mt, n); this.fx = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.mesh.geometry.setAttribute('fx', this.fx); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.at = new Float32Array(n * 6); const r = rnd(seed); for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R; this.at.set([Math.cos(a) * d, Math.sin(a) * d, r(), r() * 6.3, 0.55 + r() * 0.9, r()], i * 6); } }
  /** size of the pieces; floor(r) = height of the bowl at a distance */
  step(size: number, tone: number, floor: (r: number) => number, push?: { x: number; z: number; dx: number; dz: number; on: boolean }) { const { at, o, R } = this; for (let i = 0; i < this.n; i++) { const k = i * 6; if (push?.on) { const d = Math.hypot(at[k] - push.x, at[k + 1] - push.z); if (d < 1.3) { const q = (1 - d / 1.3) * 0.6; at[k] += push.dx * q + (Math.random() - 0.5) * 0.06 * q; at[k + 1] += push.dz * q + (Math.random() - 0.5) * 0.06 * q; at[k + 3] += q * 0.5; at[k + 2] = clamp(at[k + 2] + (Math.random() - 0.5) * 0.12 * q); const l = Math.hypot(at[k], at[k + 1]); if (l > R) { at[k] *= R / l; at[k + 1] *= R / l; } } } const l = Math.hypot(at[k], at[k + 1]) / R, s = size * at[k + 4]; o.position.set(at[k], floor(l * R) + s * 0.6 + at[k + 2] ** 0.6 * this.high * Math.max(0.05, 1 - l * l), at[k + 1]); o.rotation.set(at[k + 3], at[k + 3] * 1.7, at[k + 5] * 6); o.scale.setScalar(s); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); this.fx.setXYZW(i, clamp(tone + (at[k + 5] - 0.5) * 0.5, 0, 4), at[k + 5], 0.62 + 0.38 * at[k + 2], 0.2); } this.mesh.instanceMatrix.needsUpdate = this.fx.needsUpdate = true; }
}
