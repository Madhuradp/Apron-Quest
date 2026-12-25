/** A real-looking hand. Shape: WebXR generic hand (MIT). Poses are set by curling the fingers. */
import { getSave } from '../core/store';
import { TONES } from '../data/hands';
import * as T from 'three';
import url from '../assets/hand.bin?inline';
import { ramp } from './foods3';
import { foodMat } from './mat';
import { fbm3 } from './noise';
import { mesh, linen } from './stuff';
import { sweep } from './shapes';

/** bytes of a packed file, whether it is a separate file or built into the page */
export async function bytes(u: string): Promise<ArrayBuffer> { if (u.startsWith('data:')) { const s = atob(u.slice(u.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; } return (await fetch(u)).arrayBuffer(); }
type Pack = { g: T.BufferGeometry; names: string[]; bind: T.Matrix4[] };
let pack: Pack | null = null;
export async function loadHand() {
  if (pack) return; const b = await bytes(url), d = new DataView(b), hl = d.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))); let o = 4 + hl; const n = h.n as number, q = new Uint16Array(b.slice(o, o + n * 6)); o += n * 6; const nn = new Int8Array(b.slice(o, o + n * 4)); o += n * 4; const J = new Uint8Array(b.slice(o, o + n * 4)); o += n * 4; const W = new Uint8Array(b.slice(o, o + n * 4)); o += n * 4; const I = new Uint16Array(b.slice(o, o + h.i * 2));
  const p = new Float32Array(n * 3), nr = new Float32Array(n * 3), uv = new Float32Array(n * 2), mk = new Float32Array(n * 3), wf = new Float32Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { p[i * 3 + k] = h.lo[k] + (q[i * 3 + k] / 65535) * (h.hi[k] - h.lo[k]); nr[i * 3 + k] = nn[i * 4 + k] / 127; } for (let k = 0; k < 4; k++) wf[i * 4 + k] = W[i * 4 + k] / 255; const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]; uv[i * 2] = z * 34 + x * 11; uv[i * 2 + 1] = y * 34 - x * 7; mk[i * 3] = 1 - 0.1 * Math.max(0, fbm3(x * 60, y * 60, z * 60, 2) - 0.5); mk[i * 3 + 1] = Math.max(0, -nr[i * 3]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nr, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('mask', new T.BufferAttribute(mk, 3)); g.setAttribute('skinIndex', new T.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(wf, 4)); g.setIndex(new T.BufferAttribute(I, 1)); pack = { g, names: h.names, bind: h.bind.map((m: number[]) => new T.Matrix4().fromArray(m)) };
}
/** five skin tones: back of the hand, palm */
const tone = () => Math.max(0, Math.min(4, getSave().set.tone ?? 2));
/** curl per finger (index, middle, ring, little) at its three joints, spread, thumb [across, in, bend] */
export interface Pose { curl: [number, number, number][]; spread?: number; thumb: [number, number, number] }
const all = (a: number, b: number, c: number) => [[a, b, c], [a, b, c], [a, b, c], [a, b, c]] as [number, number, number][];
export const POSE: Record<'flat' | 'relaxed' | 'knead' | 'fist' | 'pinch' | 'claw' | 'hold' | 'open' | 'point', Pose> = {
  flat: { curl: all(0.02, 0.06, 0.04), spread: 0.02, thumb: [0.05, 0, 0.1] }, open: { curl: all(-0.05, 0.08, 0.05), spread: 0.16, thumb: [-0.25, -0.1, 0.05] }, relaxed: { curl: [[0.25, 0.35, 0.2], [0.35, 0.45, 0.25], [0.45, 0.5, 0.3], [0.5, 0.55, 0.3]], spread: 0.05, thumb: [0.1, 0.1, 0.25] },
  knead: { curl: all(0.35, 0.75, 0.4), spread: 0.03, thumb: [0.15, 0.1, 0.3] }, fist: { curl: all(1.25, 1.55, 0.9), thumb: [0.6, 0.5, 0.7] }, pinch: { curl: [[0.72, 0.62, 0.3], [0.8, 0.62, 0.3], [1.0, 0.9, 0.5], [1.05, 1.0, 0.5]], thumb: [0.62, 0.38, 0.3] },
  point: { curl: [[0.32, 0.25, 0.12], [1.1, 1.3, 0.8], [1.2, 1.35, 0.8], [1.25, 1.35, 0.8]], thumb: [0.55, 0.45, 0.5] },
  claw: { curl: [[0.5, 1.05, 0.55], [0.5, 1.05, 0.55], [0.55, 1.0, 0.5], [0.6, 0.95, 0.5]], spread: 0.04, thumb: [0.35, 0.3, 0.5] }, hold: { curl: [[0.75, 0.95, 0.5], [0.85, 1.0, 0.55], [0.95, 1.0, 0.55], [1.0, 1.0, 0.55]], thumb: [0.7, 0.35, 0.35] },
};
const F = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'], S = 28; // metres to scene units (1 unit = 3.6 cm)
export class Hand3 {
  g = new T.Group(); inner = new T.Group(); bones: Record<string, T.Bone> = {}; rest: Record<string, T.Quaternion> = {}; m!: T.SkinnedMesh; cur: Pose = POSE.flat; on = 0; x = 0; z = 0;
  constructor(public left = false, pose: Pose = POSE.flat, sleeve = true) {
    if (!pack) return; const { g, names, bind } = pack, inv = bind.map((m) => m.clone().invert()), list: T.Bone[] = [], parent = (n: string) => { if (n === 'wrist') return null; if (n.startsWith('thumb')) return ({ 'thumb-metacarpal': 'wrist', 'thumb-phalanx-proximal': 'thumb-metacarpal', 'thumb-phalanx-distal': 'thumb-phalanx-proximal', 'thumb-tip': 'thumb-phalanx-distal' } as Record<string, string>)[n]; const f = F.find((k) => n.startsWith(k))!; return ({ metacarpal: 'wrist', 'phalanx-proximal': f + '-metacarpal', 'phalanx-intermediate': f + '-phalanx-proximal', 'phalanx-distal': f + '-phalanx-intermediate', tip: f + '-phalanx-distal' } as Record<string, string>)[n.slice(f.length + 1)]; };
    names.forEach((n) => { const b = new T.Bone(); b.name = n; this.bones[n] = b; list.push(b); }); names.forEach((n, i) => { const p = parent(n), m = bind[i].clone(); if (p) { m.premultiply(inv[names.indexOf(p)]); this.bones[p].add(this.bones[n]); } m.decompose(this.bones[n].position, this.bones[n].quaternion, this.bones[n].scale); this.rest[n] = this.bones[n].quaternion.clone(); });
    const [c, p] = TONES[tone()], mat = foodMat({ c: ramp([c, c]), skin: ramp([p, p]), rough: 0.48, wet: 0.12, sss: 0.75, tint: '#e06a4a', bump: 0.045, ns: 2.6, kind: 1, speck: 0.035, vary: 0, patch: 0 }, false, left); this.m = new T.SkinnedMesh(g, mat); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.inner.add(this.bones.wrist, this.m); this.m.bind(new T.Skeleton(list, inv), new T.Matrix4());
    // fingers along -z, palm down, wrist at the origin
    const w = new T.Vector3().setFromMatrixPosition(bind[0]); this.inner.position.set(-w.x, -w.y, -w.z); const t = new T.Group(); t.add(this.inner); t.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0))); const o = new T.Group(); o.add(t); o.scale.set(left ? -S : S, S, S); this.g.add(o);
    if (sleeve) { const arm = mesh(sweep((k) => [Math.sin(k * 0.6) * 0.5 * (left ? -1 : 1), 0.06 + k * 1.2, -0.55 + k * 7.4], (k) => { const e = Math.min(1, k * 1.7) ** 0.8; return [0.66 + 0.4 * e, 0.5 + 0.44 * e]; }, 18, 20), mat), cuff = mesh(sweep((k) => [Math.sin((0.45 + k * 0.55) * 0.6) * 0.5 * (left ? -1 : 1), 0.1 + (0.45 + k * 0.55) * 1.2, -0.12 + (0.45 + k * 0.55) * 7], (k) => [1.32 + 0.12 * Math.sin(k * 9) + k * 0.2, 1.2 + 0.1 * Math.sin(k * 8 + 1) + k * 0.2], 18, 24, { rough: 0.05 }), linen('#dfe6ef', 6)); this.g.add(arm, cuff); }
    this.pose(pose, 1);
  }
  /** k = how far to move towards the pose this frame */
  pose(p: Pose, k = 1) {
    if (!pack) return; const q = new T.Quaternion(), e = new T.Euler(), set = (n: string, x: number, y = 0, z = 0) => { q.setFromEuler(e.set(x, y, z)); this.bones[n].quaternion.slerp(this.rest[n].clone().multiply(q), k); };
    F.forEach((f, i) => { const [a, b, c] = p.curl[i], s = (p.spread ?? 0.03) * (i - 1.3); set(f + '-phalanx-proximal', -a, -s); set(f + '-phalanx-intermediate', -b); set(f + '-phalanx-distal', -c); }); set('thumb-metacarpal', -p.thumb[1], p.thumb[0]); set('thumb-phalanx-proximal', -p.thumb[2] * 0.8); set('thumb-phalanx-distal', -p.thumb[2]);
  }
  to(x: number, y: number, z: number, show: number, dt: number) { const k = Math.min(1, dt * 16 || 1); if (this.on < 0.05) { this.x = x; this.z = z; } this.x += (x - this.x) * k; this.z += (z - this.z) * k; this.on += (show - this.on) * Math.min(1, dt * 8); this.g.visible = this.on > 0.03; this.g.position.set(this.x + (1 - this.on) * 2, y + (1 - this.on) * 3, this.z + (1 - this.on) * 5); }
}
