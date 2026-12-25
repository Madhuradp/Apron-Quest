/** Shapes for pieces of food. Every shape carries a `mask`: x = shade, y = how much of it is skin, z = how exposed it is (edges brown first). */
import { BoxGeometry, BufferAttribute, BufferGeometry, SphereGeometry } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fbm3, noise3, rnd } from './noise';

type P = [number, number, number];
export type Mask = (p: P, n: P) => P;
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** moves every point, recomputes normals, adds uv and mask */
export function finish(g: BufferGeometry, move: ((p: P) => P) | null, mask: Mask | null, uvs?: (p: P, n: P) => [number, number], keepUv = false) {
  const pos = g.getAttribute('position') as BufferAttribute, n = pos.count;
  if (move) for (let i = 0; i < n; i++) { const q = move([pos.getX(i), pos.getY(i), pos.getZ(i)]); pos.setXYZ(i, q[0], q[1], q[2]); }
  g.computeVertexNormals(); const nor = g.getAttribute('normal') as BufferAttribute, uv = new Float32Array(n * 2), mk = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const p: P = [pos.getX(i), pos.getY(i), pos.getZ(i)], q: P = [nor.getX(i), nor.getY(i), nor.getZ(i)], t = uvs ? uvs(p, q) : [p[0] + p[2] * 0.62 + q[1] * 0.1, p[1] * 1.1 + p[2] * 0.71 - p[0] * 0.18] as [number, number], k = mask ? mask(p, q) : [1, 0, 0] as P; uv[i * 2] = t[0]; uv[i * 2 + 1] = t[1]; mk[i * 3] = k[0]; mk[i * 3 + 1] = k[1]; mk[i * 3 + 2] = k[2]; }
  if (!keepUv) g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setAttribute('mask', new BufferAttribute(mk, 3)); return g;
}
const bare = (g: BufferGeometry) => { const k = g.clone(); k.deleteAttribute('normal'); k.deleteAttribute('uv'); return mergeVertices(k, 1e-4); };

/** a block with soft corners, then bent out of shape a little: diced vegetables, cubes, chunks of meat */
export function block(w: number, h: number, d: number, o: { r?: number; seg?: number; rough?: number; seed?: number; f?: number; mask?: Mask; bend?: number; taper?: number; twist?: number } = {}) {
  const { r = 0.2, seg = 3, rough = 0.06, seed = 1, f = 1.3, bend = 0, taper = 0, twist = 0 } = o, R = Math.min(w, h, d) * r, g = bare(new BoxGeometry(w, h, d, seg, seg, seg)), H: P = [w / 2, h / 2, d / 2], s = Math.max(w, h, d), S = seed * 17.3;
  const edge = (p: P) => { const a = [0, 1, 2].map((i) => Math.abs(p[i]) / H[i]).sort((x, y) => y - x); return cl((a[1] - 0.62) / 0.38); };
  const E = new Float32Array(g.getAttribute('position').count); { const p = g.getAttribute('position'); for (let i = 0; i < E.length; i++) E[i] = edge([p.getX(i), p.getY(i), p.getZ(i)]); }
  let i = 0; const m = finish(g, (p) => {
    const q = p.map((v, k) => cl(v, -H[k] + R, H[k] - R)) as P, dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2], l = Math.hypot(dx, dy, dz) || 1, on = Math.hypot(dx, dy, dz) > 1e-6; let x = q[0] + (on ? (dx / l) * R : 0), y = q[1] + (on ? (dy / l) * R : 0), z = q[2] + (on ? (dz / l) * R : 0);
    if (taper) { const t = 1 - taper * (y / H[1]) * 0.5; x *= t; z *= t; } if (twist) { const a = twist * (y / H[1]), c = Math.cos(a), n = Math.sin(a); [x, z] = [x * c - z * n, x * n + z * c]; }
    if (bend) { const a = bend * (x / H[0]); y += (1 - Math.cos(a)) * w * 0.5; }
    const k = (rough * s) / 0.5, N = (a: number) => fbm3((x / s) * f * 2 + S + a, (y / s) * f * 2 + a * 3.1, (z / s) * f * 2 - S, 2) - 0.5; return [x + N(0) * k, y + N(5) * k, z + N(9) * k];
  }, null); const mk = m.getAttribute('mask') as BufferAttribute, pos = m.getAttribute('position'), nor = m.getAttribute('normal'); for (i = 0; i < mk.count; i++) { const k = o.mask ? o.mask([pos.getX(i), pos.getY(i), pos.getZ(i)], [nor.getX(i), nor.getY(i), nor.getZ(i)]) : [1, 0, 0]; mk.setXYZ(i, k[0], k[1], E[i]); } return m;
}

/** a patch cut out of a hollow ball, like diced onion or a chip of pepper: curved, with a skin side */
export function shell(R: number, w: number, d: number, th: number, o: { seed?: number; seg?: number; skin?: number; ragged?: number; layers?: number } = {}) {
  const { seed = 1, seg = 4, skin = 0, ragged = 0.08 } = o, r = rnd(seed * 31 + 5), c = [0, 1, 2, 3].map(() => 1 + (r() - 0.5) * 2 * ragged * 3), g = bare(new BoxGeometry(1, 1, 1, seg, 1, seg)), H = 0.5;
  return finish(g, (p) => {
    const u = p[0] / H, v = p[2] / H, k = ((c[0] * (1 - u) * (1 - v) + c[1] * (1 + u) * (1 - v) + c[2] * (1 - u) * (1 + v) + c[3] * (1 + u) * (1 + v)) / 4), a = (u * w * 0.5 * k) / R, b = (v * d * 0.5 * k) / R, top = p[1] > 0, rr = R + (top ? th : 0) * (1 - 0.18 * (Math.abs(u) ** 6 + Math.abs(v) ** 6)) + (noise3(u * 2 + seed, v * 2, top ? 1 : 5) - 0.5) * th * 0.35;
    return [Math.sin(a) * Math.cos(b) * rr, Math.cos(a) * Math.cos(b) * rr - R - th / 2, Math.sin(b) * rr];
  }, (p, n) => { const e = Math.max(Math.abs(p[0]) / (w / 2), Math.abs(p[2]) / (d / 2)); return [1, skin && n[1] > 0.55 ? skin : 0, ss(0.72, 1, e)]; });
}

/** a lumpy ball or half ball */
export function ball(rx: number, ry: number, rz: number, o: { seed?: number; seg?: number; rough?: number; f?: number; mask?: Mask; half?: boolean; flat?: number } = {}) {
  const { seed = 1, seg = 14, rough = 0.05, f = 1.4, flat = 0 } = o, g = bare(new SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.62)))), S = seed * 9.7, k = rough * 2;
  return finish(g, (p) => { let y = p[1]; if (o.half) y = y < 0 ? -0.02 - (0.05 * (1 - Math.hypot(p[0], p[2]))) : y; if (flat) y = y < -1 + flat ? -1 + flat + (y + 1 - flat) * 0.25 : y; const N = (a: number) => (fbm3(p[0] * f + S + a, p[1] * f + a, p[2] * f - S, 2) - 0.5) * k; return [(p[0] + N(1)) * rx, (y + N(4)) * ry, (p[2] + N(7)) * rz]; }, o.mask ?? null);
}

/** a leaf: a cupped sheet with a midrib. L long, W wide */
export function leaf(L: number, W: number, o: { seed?: number; seg?: number; cup?: number; curl?: number; wavy?: number; tip?: number; teeth?: number; vein?: number } = {}) {
  const { seed = 1, seg = 9, cup = 0.35, curl = 0.35, wavy = 0.06, tip = 1, teeth = 0, vein = 0.03 } = o, nx = seg, ny = 6, pos: number[] = [], idx: number[] = [], mk: number[] = [], uv: number[] = [];
  for (let i = 0; i <= nx; i++) { const t = i / nx, w = (Math.sin(Math.PI * Math.pow(t, 0.72)) ** 0.8) * (1 - 0.25 * t * tip) + 0.02; for (let j = 0; j <= ny; j++) { const s = (j / ny) * 2 - 1, e = teeth ? 1 + teeth * (i % 2 ? 1 : -1) * Math.abs(s) ** 3 : 1, x = (t - 0.5) * L, z = s * w * W * 0.5 * e, side = Math.abs(s); pos.push(x, cup * W * 0.5 * side * side * w - curl * L * (t - 0.4) ** 2 + (noise3(t * 5 + seed * 3.1, s * 2.4, seed) - 0.5) * wavy * L * side * 2 + (side < 0.01 ? -vein * W : 0) + Math.sin(t * 24 + side * 7) * vein * W * 0.22 * side, z); mk.push(1 - (side < 0.01 ? 0 : 0.05), side < 0.01 ? 0.75 : 0, ss(0.6, 1, side) * 0.7 + ss(0.75, 1, t) * 0.5); uv.push(t * L * 1.5, s * W * 0.8); } }
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('mask', new BufferAttribute(new Float32Array(mk), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** a slice across something round: carrot coins, onion rings (hole), cucumber */
export function coin(R: number, th: number, o: { seed?: number; seg?: number; hole?: number; oval?: number; skin?: number; dish?: number; core?: number; rough?: number } = {}) {
  const { seed = 1, seg = 20, hole = 0, oval = 1, skin = 1, dish = 0, core = 0, rough = 0.03 } = o, prof: [number, number, number, number][] = []; // r, y, skin, edge
  const h = th / 2, b = Math.min(th * 0.25, R * 0.08); if (hole) prof.push([hole, -h, 0, 0.4], [hole, h, 0, 0.4]); else { prof.push([0, -h, 0, 0]); }
  const ring: [number, number, number, number][] = [[R * 0.55, -h, 0, 0], [R - b, -h, 0, 0.5], [R, -h + b, skin, 1], [R, h - b, skin, 1], [R - b, h, 0, 0.5], [R * 0.55, h, 0, 0]], P2 = hole ? [prof[0], ...ring.filter((q) => q[0] > hole + 0.01), prof[1], prof[0]] : [prof[0], ...ring, [0, h, 0, 0] as [number, number, number, number]];
  const pos: number[] = [], mk: number[] = [], idx: number[] = [], uv: number[] = []; P2.forEach(([r, y, s, e]) => { for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, w = 1 + (noise3(Math.cos(a) * 1.4 + seed * 5, Math.sin(a) * 1.4, seed) - 0.5) * rough * 4; pos.push(Math.cos(a) * r * w * oval, y + dish * (r / R) ** 2 * th, Math.sin(a) * r * w); mk.push(1, s + (core && r <= R * 0.6 ? core : 0), e); uv.push(Math.cos(a) * r * 1.4 + seed * 0.37, Math.sin(a) * r * 1.4 + y); } });
  for (let k = 0; k < P2.length - 1; k++) for (let i = 0; i < seg; i++) { const a = k * (seg + 1) + i, c = a + seg + 1; idx.push(a, c, a + 1, c, c + 1, a + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('mask', new BufferAttribute(new Float32Array(mk), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

type V = [number, number, number];
/** a tube along a path. rad gives [width, height] along it; used for beans, stems, prawns, noodles, onion arcs */
export function sweep(path: (t: number) => V, rad: (t: number) => [number, number], n: number, m: number, o: { up?: V; mask?: (t: number, a: number) => P; square?: boolean; closed?: boolean; seed?: number; rough?: number; twist?: number; /** fibres run along the length instead of around */ along?: boolean } = {}) {
  const pos: number[] = [], idx: number[] = [], mk: number[] = [], uv: number[] = [], up0 = o.up ?? [0, 1, 0]; let len = 0, last: V | null = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = path(t), e = 1e-3, a = path(Math.max(0, t - e)), b = path(Math.min(1, t + e)); let T: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const L = Math.hypot(...T) || 1; T = [T[0] / L, T[1] / L, T[2] / L];
    let S: V = [T[1] * up0[2] - T[2] * up0[1], T[2] * up0[0] - T[0] * up0[2], T[0] * up0[1] - T[1] * up0[0]]; const l = Math.hypot(...S) || 1; S = [S[0] / l, S[1] / l, S[2] / l]; const N: V = [S[1] * T[2] - S[2] * T[1], S[2] * T[0] - S[0] * T[2], S[0] * T[1] - S[1] * T[0]];
    if (last) len += Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]); last = p; const [w, h] = rad(t);
    for (let j = 0; j <= m; j++) { const a0 = (j / m) * Math.PI * 2 + (o.square ? Math.PI / 4 : 0), an = a0 + (o.twist ?? 0) * t; let c = Math.cos(an), s = Math.sin(an); if (o.square) { const k = 1 / Math.max(Math.abs(c), Math.abs(s)); c *= k * 0.92; s *= k * 0.92; } const r = 1 + (o.rough ? (noise3(t * 6 + (o.seed ?? 0) * 3, Math.cos(a0) * 1.2 + 5, Math.sin(a0) * 1.2) - 0.5) * o.rough * 2 : 0); pos.push(p[0] + (S[0] * c * w + N[0] * s * h) * r, p[1] + (S[1] * c * w + N[1] * s * h) * r, p[2] + (S[2] * c * w + N[2] * s * h) * r); const q = o.mask ? o.mask(t, a0) : [1, 0, 0]; mk.push(q[0], q[1], q[2]); { const a = len * 1.3 + (o.seed ?? 0) * 0.37, b = (j / m) * (w + h) * 3; o.along ? uv.push(b, a) : uv.push(a, b); } }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  if (!o.closed) for (const [k, f] of [[0, 1], [n, 0]]) { const c = pos.length / 3, q = path(k / n), a0 = k * (m + 1); pos.push(...q); mk.push(1, 0, 1); uv.push(0, 0); for (let j = 0; j < m; j++) f ? idx.push(c, a0 + j, a0 + j + 1) : idx.push(c, a0 + j + 1, a0 + j); }
  return build(pos, uv, mk, idx);
}
export function build(pos: number[], uv: number[], mk: number[], idx: number[], face?: number[]) { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('mask', new BufferAttribute(new Float32Array(mk), 3)); if (face) g.setAttribute('face', new BufferAttribute(new Float32Array(face), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }

/** plain shapes (lathes, boxes) need this before they can wear a food material */
export function masked(g: BufferGeometry, m: P = [1, 0, 0]) { const n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(m, i * 3); g.setAttribute('mask', new BufferAttribute(a, 3)); return g; }
/** puts several shapes into one: used for a pinch of seeds, a few grains of rice */
export function join(parts: { g: BufferGeometry; at: V; rot?: V; s?: number | V }[]) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], mk: number[] = [], idx: number[] = [], fc: number[] = []; let base = 0;
  for (const { g, at, rot = [0, 0, 0], s = 1 } of parts) {
    const S = typeof s === 'number' ? [s, s, s] : s, [cx, sx, cy, sy, cz, sz] = [Math.cos(rot[0]), Math.sin(rot[0]), Math.cos(rot[1]), Math.sin(rot[1]), Math.cos(rot[2]), Math.sin(rot[2])], R = (x: number, y: number, z: number): V => { let a = y * cx - z * sx, b = y * sx + z * cx; y = a; z = b; a = x * cy + z * sy; b = -x * sy + z * cy; x = a; z = b; a = x * cz - y * sz; b = x * sz + y * cz; return [a, b, z]; };
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv'), m = g.getAttribute('mask'), fa = g.getAttribute('face'), ix = g.getIndex()!; const o = at[0] * 1.7 + at[2] * 2.3;
    for (let i = 0; i < p.count; i++) { const q = R(p.getX(i) * S[0], p.getY(i) * S[1], p.getZ(i) * S[2]), w = R(n.getX(i) / S[0], n.getY(i) / S[1], n.getZ(i) / S[2]), l = Math.hypot(...w) || 1; pos.push(q[0] + at[0], q[1] + at[1], q[2] + at[2]); nor.push(w[0] / l, w[1] / l, w[2] / l); uv.push(u.getX(i) + o, u.getY(i) + o * 0.6); mk.push(m.getX(i), m.getY(i), m.getZ(i)); if (fa) fc.push(fa.getX(i), fa.getY(i), fa.getZ(i)); }
    for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + base); base += p.count;
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('mask', new BufferAttribute(new Float32Array(mk), 3)); if (fc.length === pos.length) g.setAttribute('face', new BufferAttribute(new Float32Array(fc), 3)); g.setIndex(idx); return g;
}

/** a flat outline with thickness and softened edges: mushroom slices, cheese sheets, fried egg, wrappers. rim(a) = radius at angle a */
export function slab(rim: (a: number) => number, th: number, o: { seg?: number; rings?: number; top?: (x: number, z: number, k: number) => number; mask?: (x: number, z: number, k: number, up: boolean) => P; soft?: number; bottom?: boolean } = {}) {
  const { seg = 28, rings = 5, soft = 0.12 } = o, pos: number[] = [], uv: number[] = [], mk: number[] = [], idx: number[] = [], add = (x: number, y: number, z: number, m: P) => { pos.push(x, y, z); uv.push(x * 1.2 + y, z * 1.2 - y); mk.push(...m); };
  // with enough rings, the last four sit in the soft edge so thick slabs get a real upright wall
  const E = [0.5, 0.85, 0.97, 1], wall = rings >= 9, at = (k: number) => (!wall ? 1 - (1 - k / rings) ** 1.35 : k > rings - 4 ? 1 - soft + soft * E[k - rings + 3] : (1 - soft) * (1 - (1 - k / (rings - 4)) ** 1.15));
  const side = (up: boolean) => { const b = pos.length / 3; add(0, (up ? 0.5 : -0.5) * th + (up && o.top ? o.top(0, 0, 0) : 0), 0, o.mask ? o.mask(0, 0, 0, up) : [1, 0, 0]); for (let k = 1; k <= rings; k++) for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, f = at(k), r = rim(a) * f, x = Math.cos(a) * r, z = Math.sin(a) * r, e = Math.max(0, (f - (1 - soft)) / soft), y = th * 0.5 * Math.sqrt(Math.max(0, 1 - e * e)); add(x, (up ? y : -y) + (up && o.top ? o.top(x, z, f) * (1 - e) : 0), z, o.mask ? o.mask(x, z, f, up) : [1, 0, e]); } for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; up ? idx.push(b, b + 1 + j, b + 1 + i) : idx.push(b, b + 1 + i, b + 1 + j); for (let k = 0; k < rings - 1; k++) { const p = b + 1 + k * seg + i, q = b + 1 + k * seg + j, u = p + seg, v = q + seg; up ? idx.push(p, q, u, q, v, u) : idx.push(p, u, q, q, u, v); } } };
  side(true); if (o.bottom !== false) side(false); return build(pos, uv, mk, idx);
}

/** marks the cut faces of a shape and gives them picture coordinates: [u, v, how much it is a cut face] */
export function faced(g: BufferGeometry, at: (p: P, n: P) => [number, number, number]) { const p = g.getAttribute('position'), n = g.getAttribute('normal'), f = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = at([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)]); f[i * 3] = 0.5 + q[0] * 0.5; f[i * 3 + 1] = 0.5 + q[1] * 0.5; f[i * 3 + 2] = q[2]; } g.setAttribute('face', new BufferAttribute(f, 3)); return g; }
