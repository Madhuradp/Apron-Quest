/** Shows a mixing step in 3D: bowl, blender, mortar or worktop, with dough, batter, cream, crumbs or pieces in it. */
import * as T from 'three';
import { food } from '../art/foods';
import { clamp, lerp } from '../core/util';
import type { Batch, Vessel } from '../play/kit';
import { Dough3, Field3, Heap3 } from './field';
import { Hand3, POSE } from './hand3';
import { Liquid } from './liquid';
import { noiseTex } from './noise';
import { piece, pieceMat } from './foods3';
import { ball } from './shapes';
import { Tool, ToolKind } from './tools';
import { Kind, Pan3, bowlOf, floorAt, lidOf } from './vessel3';

export type Mix3Opts = { where: 'board' | 'bowl' | 'blender' | 'mortar' | 'pan'; tex: string; hue: [string, string]; pieces: Batch[]; long?: string; tool: ToolKind | 'hand' | 'hands' | null; look?: string; rice?: string; how: string };
export type Mix3State = { t: number; T: number; over: number; x: number; y: number; dx: number; dy: number; on: boolean; seen: boolean; sq: number; rot: number; a: number; hit: number };

/** flour or sugar dusted on a surface */
export function dust(R = 5, c = '#fffaf0', k = 0.5) { const m = new T.Mesh(new T.PlaneGeometry(R * 2, R * 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNoi: { value: noiseTex() }, uC: { value: new T.Color(c) }, uK: { value: k } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D uNoi; uniform vec3 uC; uniform float uK; varying vec2 vU; void main(){ float d = length(vU) * 2.0; float n = texture2D(uNoi, vU * 0.9).r, f = texture2D(uNoi, vU * 7.0).b, c = texture2D(uNoi, vU * 3.1 + 0.4).r; float a = smoothstep(1.0, 0.2, d + (n - 0.5) * 0.9) * (0.35 + 0.65 * smoothstep(0.35, 0.75, f * 0.5 + c * 0.6)) * uK; gl_FragColor = vec4(uC * 0.82, a); }' })); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 1; return m; }

export class Mix3 {
  g = new T.Group(); level = 1.05; field: Field3 | null = null; dough: Dough3 | null = null; heap: Heap3 | null = null; pan: Pan3 | null = null; liq: Liquid | null = null; chunks: { m: T.InstancedMesh; b: Batch; fx: T.InstancedBufferAttribute }[] = []; tool: Tool | null = null; hands: Hand3[] = []; blades: T.Object3D | null = null; spin = 0; body: T.Object3D | null = null; k: Kind = 'bowl'; o = new T.Object3D(); lift = 0;
  constructor(public p: Mix3Opts) {
    const { where, tex, hue } = p, inPan = where === 'pan', k: Kind = (this.k = where === 'blender' ? 'blender' : where === 'mortar' ? 'mortar' : inPan ? 'pan' : 'bowl'), loose = ['pieces', 'salad', 'pasta'].includes(tex) || !!p.long;
    if (where === 'board') { this.g.add(dust(5.2, '#fffaf0', 0.6)); this.dough = new Dough3(hue[0], hue[1], 2.35); this.g.add(this.dough.mesh); }
    else if (loose || tex === 'water') {
      const V: Vessel = { kind: 'pan', batches: tex === 'water' ? [] : [...p.pieces, ...(p.long ? [{ id: p.long, t: 1, pts: [{ x: 0, y: 0, r: 0, v: 0, o: 0 }] }] : [])], liq: null, oil: 0, oilC: '#e8c65a', T: 22, lv: 0, char: 0 }; const RAW = /^(katsu|cod|beefsirloin|chicken|chickenbreast|biryanichicken|prawns)$/; for (const b of V.batches) b.t = tex === 'salad' || (p.how === 'toss' && RAW.test(b.id)) ? 0.02 : b.id === 'churros' ? 1.5 : Math.max(b.t, tex === 'water' ? 0 : 0.9); this.pan = new Pan3(V, { kind: inPan ? undefined : 'bowl', look: p.look, fire: inPan }); this.g.add(this.pan.g);
      if (tex === 'water') { const id = p.rice ?? 'basmati', q = piece(id); this.heap = new Heap3(2.7, q.surf.c, 260, { rough: 0.35, wet: 0.7, sss: 0.8, bump: 0.05 }, 0.5, 5, q.geos[0].clone()); this.liq = new Liquid(); this.g.add(this.heap.mesh, this.liq.mesh); }
    } else {
      this.body = bowlOf(k, p.look); this.g.add(this.body); this.blades = this.body.getObjectByName('blades') ?? null; this.level = k === 'mortar' ? 0.72 : k === 'blender' ? 1.5 : 1.05; const R = k === 'mortar' ? 2.48 : k === 'blender' ? 2.94 : 3.33;
      if (tex === 'dough') { this.dough = new Dough3(hue[0], hue[1], 2.15); this.dough.mesh.position.y = 0.25; this.g.add(this.dough.mesh); }
      else if (tex === 'crumbs') { this.heap = new Heap3(3.1, [hue[0], hue[1]], 560, { rough: 0.85, wet: 0.05, bump: 0.8 }, 0.75); this.g.add(this.heap.mesh); }
      else { this.field = new Field3(hue[0], hue[1], R, tex === 'cream' ? { rough: 0.42, wet: 0.35, sss: 0.75, bump: 0.05 } : tex === 'paste' ? { rough: 0.5, wet: 0.45, bump: 0.9, ns: 1.3, sss: 0.35 } : { rough: 0.24, wet: 0.6, sss: 0.55, bump: 0.05 }); this.field.mesh.position.y = this.level; this.g.add(this.field.mesh); if (tex === 'batter') { this.heap = new Heap3(R * 0.88, [hue[0], hue[1]], 70, { rough: 0.6, wet: 0.3 }, 0); this.g.add(this.heap.mesh); } }
      for (const b of p.pieces) { const q = piece(b.id); if (!q.geos.length) continue; const n = Math.min(46, b.pts.length * Math.max(1, Math.round(q.mult / 2))), m = new T.InstancedMesh(q.geos[0].clone(), pieceMat(b.id), n), fx = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); m.geometry.setAttribute('fx', fx); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.g.add(m); this.chunks.push({ m, b, fx }); }
    }
    if (p.tool === 'hands') { this.hands = [new Hand3(false, POSE.knead), new Hand3(true, POSE.knead)]; } else if (p.tool === 'hand') this.hands = [new Hand3(false, p.how === 'rinse' || p.how === 'rub' ? POSE.claw : POSE.relaxed)]; else if (p.tool) this.tool = new Tool(p.tool, p.tool === 'masher' || p.tool === 'pestle' ? 0.32 : 0.86); if (this.tool) this.g.add(this.tool.g); for (const h of this.hands) this.g.add(h.g);
  }
  /** x, z where the tool is; t 0..1 how far along */
  step(t: number, dt: number, s: Mix3State) {
    const { p } = this, k = clamp(s.t), x = s.x / 100, z = s.y / 100, dx = s.dx / 100, dz = s.dy / 100, soft = p.how === 'whip' || p.how === 'cream' ? clamp(k * 1.05) : p.tex === 'paste' ? 0.75 : p.tex === 'cream' ? 0.55 : 0.12, R = this.k === 'mortar' ? 2.1 : this.k === 'blender' ? 2.4 : 2.9, l = Math.hypot(x, z), q = l > R ? R / l : 1, X = x * q, Z = z * q; let floor = this.level;
    if (p.how === 'blend') { this.spin += ((s.on ? 1 : 0) - this.spin) * Math.min(1, dt * 4); if (this.blades) this.blades.rotation.y += dt * 40 * this.spin; }
    if (this.field) { const w = s.over > 0 ? 0.12 * s.over : 0; this.field.base = this.spin > 0.02 ? (r) => -0.75 * this.spin * Math.exp(-r * r * 5) + 0.12 * this.spin * r : p.how === 'pound' || p.how === 'mash' ? (r) => 0.12 * r * r : null; this.field.amp = 1; const sp = p.how === 'blend' ? { x: Math.cos(s.a) * 1.3, z: Math.sin(s.a) * 1.3, dx: -Math.sin(s.a) * 0.5 * this.spin, dz: Math.cos(s.a) * 0.5 * this.spin, on: s.on } : { x: X, z: Z, dx, dz, on: s.on || s.hit > 0.5 }; this.field.step(dt, { ...sp, dx: s.hit > 0.5 ? 0.3 : sp.dx, stiff: soft, blend: k ** 1.3, width: p.how === 'whisk' || p.how === 'whip' || p.how === 'beat' ? 0.42 : 0.62, deep: 0.2 + soft * 0.75, rough: p.tex === 'paste' ? 0.32 * (1 - k * 0.75) : w }); }
    if (this.dough) { const press = s.on ? clamp(0.35 + s.sq) : 0; this.dough.shape(k, p.how === 'knead' ? s.sq : 0, s.rot, press, X, Z); floor = this.dough.top + (p.where === 'board' ? 0 : 0.25) - press * 0.55; }
    if (this.heap && p.tex === 'crumbs') this.heap.step(lerp(0.26, 0.085, k), k, (r) => floorAt('bowl', r) + 0.42, { x: X, z: Z, dx, dz, on: s.on }); else if (this.heap && p.tex === 'batter') { this.heap.mesh.visible = k < 0.92; this.heap.step(0.17 * (1 - k) + 0.01, k * 0.6, () => this.level - 0.1, { x: X, z: Z, dx, dz, on: s.on }); }
    if (this.liq && this.heap) { this.heap.step(1, 0, (r) => floorAt('bowl', r) + 0.1, { x: X, z: Z, dx, dz, on: s.on }); this.liq.set({ c: k < 0.6 ? '#eeeade' : '#dfeceb', y: 1.35, R: 3.52, depth: 1, clear: lerp(0.2, 0.95, k ** 0.7), thick: 0.05, boil: s.on ? 0.25 : 0.05, t, dt }); floor = 0.9; }
    if (this.pan) { if (p.tex !== 'water') this.pan.coat = { c: p.hue[1], k: p.tex === 'salad' ? k * 0.35 : k * 0.72 }; this.pan.update(t, dt, { stir: { x: X, y: Z, dx: s.dx, dy: s.dy, on: s.on ? 1 : 0 } }); if (p.tex !== 'water') floor = p.where === 'pan' ? 0.2 : 0.75; }
    for (const { m, b, fx } of this.chunks) { const n = m.count, paste = p.tex === 'paste', size = paste ? lerp(1.15, 0.22, clamp(k * 1.15)) : p.tex === 'dough' ? 0.8 : 1, hide = p.tex === 'dough' ? 0.4 : 0; m.visible = !(p.tex === 'batter' && k > 0.985 && p.how !== 'fold'); for (let i = 0; i < n; i++) { const c = b.pts[i % b.pts.length], a = i * 2.39, d = i < b.pts.length ? 0 : 0.35, Rm = R * 0.92; let px = c.x / 100 + Math.cos(a) * d, pz = c.y / 100 + Math.sin(a) * d; const ll = Math.hypot(px, pz); if (ll > Rm) { px *= Rm / ll; pz *= Rm / ll; } const up = this.field ? 0.02 + this.sample(px, pz) : 0.2; this.o.position.set(px, (this.dough ? (this.dough.top ?? 1) * Math.sqrt(Math.max(0, 1 - (Math.hypot(px, pz) / (this.dough.R * 1.05)) ** 2)) * 0.98 + 0.2 - hide * k : this.level + up) - (paste ? k * 0.06 : 0.05), pz); this.o.rotation.set(Math.sin(i * 7) * 0.7, c.r + i, Math.cos(i * 5) * 0.7); this.o.scale.setScalar(this.dough && Math.hypot(px, pz) > this.dough.R ? 0.001 : size); this.o.updateMatrix(); m.setMatrixAt(i, this.o.matrix); fx.setXYZW(i, b.t, (i * 0.37) % 1, 0.9, 0.5); } m.instanceMatrix.needsUpdate = fx.needsUpdate = true; }
    const hitUp = p.how === 'pound' || p.how === 'mash' ? (1 - s.hit) * 0.9 : 0, on = s.on || s.seen ? 1 : 0; this.tool?.to(X, floor * (this.field ? 0.62 : 1) + hitUp + (p.tool === 'masher' ? 0.15 : 0), Z, p.how === 'pound' || p.how === 'mash' ? 1 : on, dt);
    if (this.hands.length === 2) { const [r, f] = this.hands, y = floor + 0.32; r.to(X + 1.0, y, Z + 1.9, on, dt); f.to(X - 1.0, y, Z + 1.9, on, dt); r.g.rotation.set(0.35 - s.sq * 0.2, 0.22, 0); f.g.rotation.set(0.35 - s.sq * 0.2, -0.22, 0); } else if (this.hands.length) { const h = this.hands[0]; h.to(X + 0.3, floor + (p.how === 'rinse' ? 0.75 : 0.95), Z + 2.1, on, dt); h.g.rotation.set(0.5, 0.1, 0); h.pose(p.how === 'rub' ? (Math.sin(s.a * 6) > 0 ? POSE.pinch : POSE.claw) : p.how === 'rinse' ? POSE.claw : POSE.relaxed, Math.min(1, dt * 9)); }
  }
  private sample(x: number, z: number) { const f = this.field!; const N = 76, i = Math.round(((x / f.R + 1.02) / 2.04) * (N - 1)), j = Math.round(((z / f.R + 1.02) / 2.04) * (N - 1)); return f.h[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)] ?? 0; }
}
void food; void ball; void lidOf;
