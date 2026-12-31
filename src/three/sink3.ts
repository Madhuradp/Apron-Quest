/** Work at the sink: washing grains and leaves in a bowl under the tap, and tipping a hot pot into the colander. */
import * as T from 'three';
import { food } from '../art/foods';
import { clamp, lerp } from '../core/util';
import type { Batch, Vessel } from '../play/kit';
import { Heap3 } from './field';
import { piece } from './foods3';
import { Hand3, POSE } from './hand3';
import { Bubbles, Liquid, Puffs, Rings } from './liquid';
import { noiseTex } from './noise';
import { BASIN, SPOUT } from './sets';
import { sweep } from './shapes';
import { brushed, mesh, steel, turned } from './stuff';
import { Pan3, RIM, bowlOf, floorAt, shellOf, wideAt } from './vessel3';

/** running water: clear in the middle, bright at the edges, with streaks that race down it */
const running = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uNoi: { value: noiseTex() }, uT: { value: 0 }, uC: { value: new T.Color('#eaf6fa') }, uA: { value: 0 } }, vertexShader: 'varying vec2 vU; varying vec3 vN; varying vec3 vV; uniform float uT; void main(){ vU = uv; vec3 p = position; p.xz += normal.xz * 0.05 * sin(uv.y * 26.0 - uT * 19.0 + position.x * 7.0); vec4 m = modelViewMatrix * vec4(p, 1.0); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform sampler2D uNoi; uniform vec3 uC; uniform float uT; uniform float uA; varying vec2 vU; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6), n = texture2D(uNoi, vec2(vU.x * 0.7, vU.y * 0.32 - uT * 0.9)).r; float a = (0.24 + 0.6 * f + 0.42 * smoothstep(0.52, 0.78, n)) * uA; gl_FragColor = vec4(uC * (0.95 + 0.7 * f), min(0.92, a)); }' });
export interface Wash { /** water in the bowl 0..1 */ level: number; /** 0 clear .. 1 milky */ cloud: number; /** tap open 0..1 */ tap: number; /** bowl tipped 0..1 */ tilt: number; x: number; y: number; dx: number; dy: number; on: boolean; seen: boolean; turn: number; w: number }
/** the steepest the bowl is held, and how high the water can stand in it at an angle before it runs over the lip */
const STEEP = 0.98, LIP: [number, number] = [3.86, 2.46]; export const holds = (tilt: number) => { const h = LIP[1] - Math.tan(tilt * STEEP) * LIP[0]; return clamp((h - 0.12) / 1.45); };

export class Wash3 {
  g = new T.Group(); bowl = new T.Group(); heap: Heap3; liq = new Liquid(); jet: T.Mesh; fall: T.Mesh; pool = new Liquid(40, 8); rings = new Rings(); splash = new Bubbles(46, true); hand: Hand3; bub = new Bubbles(40); lever: T.Object3D | null = null; wet = 0; ring = 0; k = 0;
  constructor(id: string) {
    const leafy = ['leaf', 'sprout'].includes(food(id).p), q = piece(id), n = leafy ? 46 : food(id).p === 'grain' ? 330 : 220; this.heap = new Heap3(2.75, q.surf.c, n, { rough: 0.35, wet: 0.7, sss: 0.8, bump: 0.05 }, leafy ? 0.8 : 0.55, 5, q.geos[0].clone()); if (leafy) (this.heap.mesh.material as T.Material).side = T.DoubleSide;
    this.bowl.add(bowlOf('bowl', 'glass'), this.heap.mesh, this.liq.mesh, this.rings.mesh, this.splash.mesh, this.bub.mesh); this.g.add(this.bowl, this.pool.mesh);
    this.jet = new T.Mesh(new T.CylinderGeometry(0.21, 0.15, 1, 18, 14, true), running()); this.jet.renderOrder = 5; this.fall = new T.Mesh(sweep((t) => [-0.95 * t ** 0.8, -(t ** 1.9), 0], (t) => [0.05 + 0.05 * t, 0.72 * (1 - 0.42 * t)], 22, 16), running()); this.fall.renderOrder = 5; this.g.add(this.jet, this.fall); this.hand = new Hand3(false, POSE.claw); this.g.add(this.hand.g); this.splash.op.value = 0.3; this.bub.op.value = 0.12;
  }
  step(t: number, dt: number, s: Wash) {
    const a = s.tilt * STEEP, tn = Math.tan(a), y0 = BASIN.y0 + 0.24, B = this.bowl, mix = new T.Color('#e2f1f3').lerp(new T.Color('#f3efe2'), clamp(s.cloud * 1.2)); this.k += (s.tilt - this.k) * Math.min(1, dt * 9 || 1);
    B.rotation.z = a; B.position.set(0.35 * s.tilt + 1.5 * Math.sin(a) * 0.8, y0 + 1.9 * Math.sin(a), 0.15); B.updateMatrixWorld();
    // the surface stays level while the bowl leans
    const h = Math.min(0.12 + s.level * 1.45, LIP[1] - tn * LIP[0]), line = (x: number) => h - tn * x, edge = (dir: number) => { let x = 0; for (let i = 0; i < 40; i++) { const r = x + dir * 0.1; if (Math.abs(r) > LIP[0] || floorAt('bowl', Math.abs(r)) > line(r)) break; x = r; } return x; }; let lo = edge(-1), hi = edge(1); if (floorAt('bowl', 0) > line(0)) { lo = -LIP[0]; let x = -LIP[0] + 0.02; while (x < 0 && floorAt('bowl', Math.abs(x)) < line(x)) x += 0.08; hi = x; lo = -LIP[0]; while (lo < hi && floorAt('bowl', Math.abs(lo)) > line(lo) + 0.2) lo += 0.08; }
    const cx = (lo + hi) / 2, half = Math.max(0, (hi - lo) / 2), show = s.level > 0.015 && half > 0.15, m = this.liq.mesh; m.visible = show;
    if (show) { this.liq.set({ c: '#' + mix.getHexString(), y: line(cx), R: half / Math.cos(a), depth: 0.4 + s.level, clear: lerp(0.95, 0.12, clamp(s.cloud) ** 0.6), thick: 0.04, boil: 0.04 + s.tap * 0.5 + (s.on ? 0.2 : 0), turn: s.turn, stir: s.on ? { x: s.x / 100, z: s.y / 100, dx: s.dx, dz: s.dy, k: Math.min(1, Math.hypot(s.dx, s.dy) / 700) } : null, t, dt }); m.position.x = cx; m.scale.z = Math.min(half / Math.cos(a), wideAt('bowl', Math.max(0.03, line(cx)))) * (a > 0.02 ? 0.96 : 1); m.rotation.z = -a; }
    const hx = s.x / 100, hz = s.y / 100; this.heap.turn = s.turn * 0.9; this.heap.step(1, 0, (r) => floorAt('bowl', r) + 0.1, { x: hx, z: hz, dx: (s.dx / 100) * dt, dz: (s.dy / 100) * dt, on: s.on && s.tilt < 0.1 }, dt, 0.2 + s.level * 0.7);
    // tap
    const [sx, sy, sz] = SPOUT, floor = y0 + (show ? h : 0.35), J = this.jet, uj = (J.material as T.ShaderMaterial).uniforms; uj.uT.value = t; uj.uA.value = clamp(s.tap * 1.3); J.visible = s.tap > 0.02; const H = sy - floor; J.scale.set(0.55 + 0.45 * s.tap, H, 0.55 + 0.45 * s.tap); J.position.set(sx, sy - H / 2, sz); if (this.lever) this.lever.rotation.x += (s.tap * 0.62 - this.lever.rotation.x) * Math.min(1, dt * 9);
    this.ring -= dt; if (s.tap > 0.3 && this.ring < 0) { this.ring = 0.17; this.rings.add(sx + (Math.random() - 0.5) * 0.3, sz - 0.15 + (Math.random() - 0.5) * 0.3, 0.9); } if (s.on && show && this.ring < -0.25 && Math.hypot(s.dx, s.dy) > 350) { this.ring = 0; this.rings.add(hx, hz, 0.7); } this.rings.step(dt, h); this.splash.col.value.set('#ffffff'); this.splash.step(dt, s.tap > 0.3 ? 1 : 0, h + 0.02, (r) => { const q = r() * 6.28, d = 0.12 + r() * 0.55; return [sx + Math.cos(q) * d, sz - 0.15 + Math.sin(q) * d, 0.03 + r() * 0.06, 0.16 + r() * 0.25]; }, 0.22);
    this.bub.col.value.copy(mix).lerp(new T.Color('#fff'), 0.5); this.bub.step(dt, show && s.tilt < 0.1 ? s.cloud * 0.9 : 0, h - 0.02, (r) => { const q = r() * 6.28, d = 2.4 + r() * 1.0; return [Math.cos(q) * d, Math.sin(q) * d, 0.05 + r() * 0.07, 1.2 + r() * 2]; });
    // over the lip and away
    const flow = clamp((s.level - holds(s.tilt) + 0.1) * 6) * (s.tilt > 0.2 && s.level > 0.03 ? 1 : 0), F = this.fall, uf = (F.material as T.ShaderMaterial).uniforms, lip = B.localToWorld(new T.Vector3(-LIP[0] - 0.12, LIP[1] + 0.04, 0)); uf.uT.value = t; uf.uA.value += (flow - uf.uA.value) * Math.min(1, dt * 12); (uf.uC.value as T.Color).copy(mix); F.visible = uf.uA.value > 0.03; F.position.copy(lip); F.scale.set(1, Math.max(0.1, lip.y - BASIN.y0 - 0.02), 1.5); this.wet = clamp(this.wet + (flow * 1.4 - 0.42) * dt); this.pool.mesh.visible = this.wet > 0.02; if (this.wet > 0.02) { this.pool.set({ c: '#' + mix.getHexString(), y: BASIN.y0 + 0.07, R: 0.9 + this.wet * 2.4, depth: 0.12, clear: 0.55, thick: 0.03, boil: flow * 0.8, t, dt }); this.pool.mesh.position.x = lerp(-3.4, lip.x - 0.6, this.wet); this.pool.mesh.position.z = lerp(2.4, 0.4, this.wet); this.pool.mesh.scale.x *= 0.8; }
    // one hand swirls; while pouring it holds the grains back at the lip
    const hold = s.tilt > 0.12, on = hold || ((s.on || s.seen) && s.tap < 0.3) ? 1 : 0; if (hold) { this.hand.to(lip.x + 1.5, lip.y + 0.35, 1.5, 1, dt); this.hand.g.rotation.set(0.55, 0.75, 0.3); this.hand.pose(POSE.relaxed, Math.min(1, dt * 9)); } else { this.hand.to(hx + 0.3, y0 + Math.max(0.9, h * 0.8) + 0.55, hz + 2.1, on, dt); this.hand.g.rotation.set(0.5, 0.1, 0); this.hand.pose(POSE.claw, Math.min(1, dt * 9)); }
  }
}

/** a steel colander on little feet */
export function colander() { const g = new T.Group(), P: [number, number][] = [[0, 0], [1.5, 0.03], [2.5, 0.3], [3.2, 0.9], [3.65, 1.7], [3.9, 2.5]]; g.add(mesh(turned(P, 80, 40), steel()), mesh(turned([[3.9, 2.5], [4.02, 2.56], [4.12, 2.48], [4.0, 2.4]], 80), steel())); const at: [number, number, number][] = []; for (let k = 1; k < 9; k++) { const r = 0.42 * k, n = Math.round(6 + k * 5); for (let i = 0; i < n; i++) at.push([r, (i / n) * 6.283 + k * 0.3, 0]); } const m = new T.InstancedMesh(new T.CircleGeometry(0.075, 10), new T.MeshBasicMaterial({ color: '#3a4046' }), at.length), o = new T.Object3D(); at.forEach(([r, a], i) => { const e = 0.05, n = new T.Vector3(-(floorAt('bowl', r + e) - floorAt('bowl', r)) / e, 1, 0).normalize(); o.position.set(Math.cos(a) * r, floorAt('bowl', r) + 0.02, Math.sin(a) * r); o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(n.x * Math.cos(a), n.y, n.x * Math.sin(a)).normalize()); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); g.add(m); for (const s of [0, Math.PI]) { const h = mesh(sweep((t) => { const b = -0.8 + t * 1.6; return [3.55 + Math.cos(b) * 1.0, 2.44, Math.sin(b) * 0.95]; }, () => [0.09, 0.09], 18, 8), brushed()); const q = new T.Group(); q.add(h); q.rotation.y = s + Math.PI / 2; g.add(q); } return g; }
/** the pot is tipped out: water runs through, the food stays */
export class Drain3 {
  g = new T.Group(); pot = new T.Group(); V: Vessel; pan: Pan3; fall: T.Mesh; steam = new Puffs(16); liq = new Liquid(); pool = new Liquid(40, 8); out = 0; wet = 0; hands: Hand3[]; drop = 1;
  constructor(kind: Vessel['kind'], public batches: Batch[], public c: string) {
    const col = colander(); this.V = { kind: 'pan', batches: [], liq: null, oil: 0, oilC: '#e8c65a', T: 30, lv: 0, char: 0 }; this.pan = new Pan3(this.V, { own: col, kind: 'bowl', fire: false }); this.pan.g.position.set(-0.9, BASIN.y0 + 0.25, 0.2); this.pot.add(shellOf(kind), this.liq.mesh); this.pot.scale.setScalar(0.86); this.g.add(this.pan.g, this.pot, this.pool.mesh, this.steam.mesh); this.kind = kind;
    this.fall = new T.Mesh(sweep((t) => [-0.95 * t ** 0.8, -(t ** 1.9), 0], (t) => [0.08 + 0.05 * t, 0.85 * (1 - 0.45 * t)], 22, 16), running()); this.fall.renderOrder = 5; this.g.add(this.fall); this.hands = [new Hand3(false, POSE.relaxed), new Hand3(true, POSE.relaxed)]; for (const h of this.hands) this.g.add(h.g);
  }
  kind: Vessel['kind'];
  /** tilt 0..1, left 1..0 what is still in the pot */
  step(t: number, dt: number, tilt: number, left: number) {
    const a = tilt * 1.75, [R, H] = RIM[this.kind], P = this.pot; P.rotation.z = a; P.position.set(lerp(6.2, 3.1, clamp(tilt * 2)), lerp(2.6, 4.4, clamp(tilt * 1.6)) , 0.2); P.updateMatrixWorld(); const flow = tilt > 0.42 && left > 0.02 ? 1 : 0, u = (this.fall.material as T.ShaderMaterial).uniforms, lip = P.localToWorld(new T.Vector3(-R - 0.05, H, 0));
    u.uT.value = t; u.uA.value += (flow - u.uA.value) * Math.min(1, dt * 10); (u.uC.value as T.Color).set(this.c).lerp(new T.Color('#fff'), 0.45); this.fall.visible = u.uA.value > 0.03; this.fall.position.copy(lip); this.fall.scale.set(1.25, Math.max(0.2, lip.y - 0.2), 1.75);
    if (flow && left < 0.72 && this.out < this.batches.length) { this.V.batches.push(...this.batches); this.out = this.batches.length; this.drop = 0; } this.drop = Math.min(1, this.drop + dt * 2.6); for (const s of this.pan.sets) if (s.nest) s.nest.visible = true;
    this.pan.update(t, dt, {}); for (const s of this.pan.sets) if (s.nest) { const k = 0.7 + 1.0 * this.drop; s.nest.scale.set(k, 0.5 + 0.7 * this.drop, k); s.nest.position.y = 0.15 + (1 - this.drop) ** 2 * 3; }
    this.liq.mesh.visible = left > 0.05 && a < 0.7; if (this.liq.mesh.visible) { this.liq.set({ c: this.c, y: H * 0.72, R: R * 0.93, depth: 1, clear: 0.6, thick: 0.05, boil: 0.1, t, dt }); this.liq.mesh.rotation.z = -a; }
    this.wet = clamp(this.wet + (flow * 1.3 - 0.4) * dt); this.pool.mesh.visible = this.wet > 0.02; if (this.wet > 0.02) { this.pool.set({ c: this.c, y: BASIN.y0 + 0.07, R: 1.5 + this.wet * 3, depth: 0.12, clear: 0.6, thick: 0.03, boil: flow, t, dt }); this.pool.mesh.position.set(-1.6, BASIN.y0 + 0.07, 0.6); this.pool.mesh.scale.x *= 0.95; }
    this.steam.step(t, dt, flow ? 1 : this.out ? 0.5 : 0.3, flow ? 2.4 : 1.4, flow ? 1.4 : 1.9, { up: 2 }); this.steam.mesh.position.x = flow || this.out ? -1 : 5; const gone = left < 0.02 && tilt < 0.4; this.hands.forEach((h, i) => { const s = i ? -1 : 1, w = P.localToWorld(new T.Vector3(0, H - 0.55, s * (R + 0.45))); h.to(w.x + (i ? 0.4 : 1.9), w.y + (i ? 0.1 : -0.3), w.z + (i ? -0.2 : 1.0), gone ? 0 : 1, dt); h.g.rotation.set(0.3, i ? 1.2 : 0.75, 0); });
  }
}
