/** Lines that grow under the finger: ropes of dough, piped batter, icing, sauce, ketchup. */
import * as T from 'three';
import type { Look, TraceWhat } from '../core/types';
import { clamp } from '../core/util';
import { newVessel } from '../play/vessel';
import { rect, tin, pan3 } from './bake3';
import { dish3 } from './dish3b';
import { Hand3, POSE } from './hand3';
import { reach } from './hands3';
import { Surf, foodMat } from './mat';
import { ramp } from './foods3';
import { dust } from './mix3';
import { fbm3 } from './noise';
import { GINGER, Rope, boatRim, manGeo, pretzelBody, rope } from './rope';
import { slab } from './shapes';
import { mesh, plain } from './stuff';
import { Heights } from './surface3';
import { toolMesh } from './tools';
import { Pan3 } from './vessel3';

type V3 = [number, number, number];
const M = (c: string | string[], o: Partial<Surf> = {}) => foodMat({ c: ramp(typeof c === 'string' ? [c, c] : c), patch: 0, vary: 0, speck: 0.03, rough: 0.55, wet: 0.2, sss: 0.45, bump: 0.2, ...o, skin: o.skin && ramp(o.skin) }, false);
const DOUGH: Partial<Surf> = { rough: 0.68, wet: 0.08, bump: 0.2, sss: 0.55 };
export interface TraceState { strokes: number[][][]; /** lengths of the planned lines */ full: number[]; cur: number; on: boolean; x: number; y: number; made: number }
export class Trace3 {
  g = new T.Group(); view: { box: V3; pitch: number; at: V3; yaw: number } = { box: [9.4, 1, 9], pitch: 56, at: [0, 0.3, 0.15], yaw: 0 }; plane = 0.2; tubes: (T.Mesh | null)[] = []; seen: number[] = []; mat: T.MeshPhysicalMaterial; o: Rope; hand: Hand3 | null = null; tool: T.Object3D | null = null; pan: Pan3 | null = null; H: Heights | null = null; made: T.Object3D[] = []; tip = new T.Vector3(3, 3, 3);
  constructor(public what: TraceWhat, public w: number, hue: string, r: T.WebGLRenderer, rid: string, look: Look, bare: string[]) {
    const g = this.g, rad = w / 100; this.o = { w: rad };
    if (what === 'pretzel') { g.add(dust(6)); this.o = { w: rad, over: 'ends', body: pretzelBody }; this.mat = M(hue, DOUGH); this.hand = new Hand3(false, POSE.pinch); this.view.box = [8.6, 1, 7.8]; }
    else if (what === 'spiral') { const V = newVessel('pan'); V.oil = 1; V.T = 175; V.lv = 6; V.liq = { c: '#e8bc4c', lvl: 0.42, thick: 0.05 }; this.pan = new Pan3(V); g.add(this.pan.g); const y = this.pan.level() - rad * 0.3; this.plane = y; this.o = { w: rad, base: () => y, over: 'late' }; this.mat = M([hue, '#f0b040', '#d8741c'], { rough: 0.35, wet: 0.6, sss: 0.7, bump: 0.12 }); this.tool = toolMesh('bag'); }
    else if (what === 'lines') { g.add(pan3((a) => rect(4.5, 3.8)(a), 0.24, tin(), 0.01, 0.01, 0.12), mesh(slab(rect(4.3, 3.6, 14), 0.03, { seg: 96, rings: 14, soft: 0.01, top: (x, z) => 0.03 * (fbm3(x * 0.7, z * 0.7, 3, 3) - 0.5) }), plain('#eadfc6', 0.85), { at: [0, 0.16, 0] })); this.plane = 0.2; this.o = { w: rad, lobes: 8, base: () => 0.18, over: 'late' }; this.mat = M(hue, { ...DOUGH, rough: 0.5, wet: 0.3 }); this.tool = toolMesh('bag'); }
    else if (what === 'boat') { g.add(mesh(slab(rect(4.6, 3, 10), 0.03, { seg: 96, rings: 14, soft: 0.01, top: (x, z) => 0.03 * (fbm3(x * 0.7, z * 0.7, 3, 3) - 0.5) }), plain('#d8b98c', 0.85), { at: [0, 0.03, 0] })); this.mat = M(hue, DOUGH); g.add(mesh(slab(boatRim(1.02), 0.16, { seg: 120, rings: 16, soft: 0.1, top: (x, z) => 0.06 * (fbm3(x * 1.2, z * 1.2, 4, 3) - 0.5) }), this.mat, { at: [0, 0.12, 0] })); this.o = { w: rad, base: () => 0.12, over: null, body: (t) => 0.62 + 0.42 * Math.sin(Math.PI * clamp(t)) ** 0.7 }; this.hand = new Hand3(false, POSE.pinch); this.plane = 0.3; this.view.box = [9.2, 1, 6.4]; }
    else if (what === 'icing') { g.add(mesh(manGeo(0.34), M(['#b87a3e', '#a5652c', '#7e4418'], GINGER), { at: [0, 0.02, 0] })); this.plane = 0.36; this.o = { w: rad, flat: 0.8, base: () => 0.34, over: null }; this.mat = M('#fbf7ee', { rough: 0.45, wet: 0.35, sss: 0.7, bump: 0.02 }); this.tool = toolMesh('bag'); this.view = { box: [7.6, 1, 8.6], pitch: 58, at: [0, 0.2, 0], yaw: 0 }; }
    else { const d = dish3(rid, { ...look, doodle: undefined, bare: [...(look.bare ?? []), ...bare] }); g.add(d.g); this.H = new Heights(r).read(d.g); const H = this.H; this.plane = d.plane; this.view = { box: d.box, pitch: Math.max(d.pitch, 50), at: d.at, yaw: d.yaw }; this.o = { w: rad, flat: 0.55, base: (x, z) => H.at(x, z) - rad * 0.12, over: null }; this.mat = M(hue, { rough: 0.16, wet: 0.85, sss: 0.45, bump: 0.02 }); this.tool = toolMesh('squeezy'); }
    if (this.tool) { this.tool.scale.setScalar(what === 'icing' ? 0.5 : what === 'zigzag' || what === 'free' ? 0.6 : 0.66); g.add(this.tool); } if (this.hand) { this.hand.g.visible = false; g.add(this.hand.g); }
  }
  h(x: number, z: number) { return this.H ? this.H.at(x, z) : this.plane; }
  step(t: number, dt: number, s: TraceState) {
    s.strokes.forEach((p, i) => { if ((this.seen[i] ?? 0) === p.length) return; this.seen[i] = p.length; const old = this.tubes[i]; if (old) { this.g.remove(old); old.geometry.dispose(); this.tubes[i] = null; } if (!p.length) return; const k = mesh(rope(p, { ...this.o, full: (s.full[i] ?? 0) / 100 || undefined }), this.mat); this.tubes[i] = k; this.g.add(k); });
    const x = s.x / 100, z = s.y / 100, y = this.h(x, z);
    if (this.tool) { const up = s.on ? 0.1 : 0.9, v = new T.Vector3(x, y + this.o.w * 1.5 + up, z); this.tip.lerp(v, Math.min(1, dt * 14 || 1)); this.tool.position.copy(this.tip); this.tool.rotation.set(0.72, 0, -0.78 + 0.03 * Math.sin(t * 3), 'ZXY'); }
    if (this.hand) { this.hand.pose(s.on ? POSE.pinch : POSE.relaxed, Math.min(1, dt * 10)); reach(this.hand, x, y + this.o.w * 1.6 + 0.35, z, s.on ? 1 : 0, dt, { len: 1.95, yaw: 0.8, pitch: 0.5 }); }
    if (this.pan) this.pan.update(t, dt, { sizzle: s.strokes.some((p) => p.length > 3) ? 0.35 : 0.05, boil: s.strokes.some((p) => p.length > 3) ? 0.12 : 0, steam: 0.12 });
  }
  /** the finished one moves to the back of the table and the next one starts */
  shelve() { const q = new T.Group(); for (const m of this.tubes) if (m) { this.g.remove(m); q.add(m); } this.tubes = []; this.seen = []; const i = this.made.length; q.scale.setScalar(0.3); q.position.set(-3.1 + i * 2.2, 0, -3.35); this.made.push(q); this.g.add(q); }
}
