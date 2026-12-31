/** Liquids, bubbles, steam, smoke and flames. */
import * as T from 'three';
import { brush } from './brush';
import { noiseTex, rnd } from './noise';

/** how see-through some liquids are, by their starting colour. Anything not listed is opaque. */
export const CLEAR: Record<string, number> = { '#cfe4e8': 0.93, '#dfe6da': 0.88, '#ecd08a': 0.62, '#c98a3c': 0.55, '#f7f0d2': 0.82, '#c9a868': 0.68, '#f0dfa0': 0.7, '#f8d968': 0.6, '#f8dc74': 0.55, '#e8bc4c': 0.8, '#bfe3ee': 0.95 };

export class Liquid {
  mesh: T.Mesh; u = { uNoi: { value: noiseTex() }, uCol: { value: new T.Color() }, uDeep: { value: new T.Color() }, uT: { value: 0 }, uP: { value: new T.Vector4(0, 0, 0, 0) } /* clear, thick, boil, fat */, uQ: { value: new T.Vector4(1, 0, 0, 0) } /* depth, foam at the edge, shimmer, lumps */, uB: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, 1, 0)) }, uR: { value: 1 }, /** how far the surface has turned after a stir */ uA: { value: 0 } };
  constructor(seg = 56, rings = 18) {
    const pos: number[] = [0, 0, 0], idx: number[] = []; for (let k = 1; k <= rings; k++) for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, r = (k / rings) ** 0.85; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; idx.push(0, 1 + j, 1 + i); for (let k = 0; k < rings - 1; k++) { const p = 1 + k * seg + i, q = 1 + k * seg + j; idx.push(p, q, p + seg, q, q + seg, p + seg); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(pos.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3)); g.setIndex(idx);
    const m = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.12, metalness: 0, transparent: true, clearcoat: 0.6, clearcoatRoughness: 0.04 });
    m.userData.liquid = this.u; m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL; uniform vec4 uB[8]; uniform float uR;').replace('#include <begin_vertex>', `vec3 transformed = position; vL = position.xz * uR; for (int i = 0; i < 8; i++) { vec2 d = vL - uB[i].xy; transformed.y += uB[i].w * exp(-dot(d, d) / (uB[i].z * uB[i].z)); } float rimv = length(position.xz); transformed.y += 0.05 * smoothstep(0.93, 1.0, rimv);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vL; uniform sampler2D uNoi; uniform vec3 uCol; uniform vec3 uDeep; uniform float uT; uniform vec4 uP; uniform vec4 uQ; uniform vec4 uB[8]; uniform float uR; uniform float uA;
vec2 lT(vec2 p){ float c = cos(uA), s = sin(uA); return vec2(c * p.x + s * p.y, c * p.y - s * p.x); }
float lH(vec2 p0){ vec2 p = lT(p0); float r1 = texture2D(uNoi, p * 0.11 + vec2(uT * 0.013, uT * 0.009)).r, r2 = texture2D(uNoi, p * 0.27 - vec2(uT * 0.021, -uT * 0.016)).r, r3 = texture2D(uNoi, p * 0.62 + vec2(-uT * 0.05, uT * 0.043)).r; float calm = 0.05 + uP.z * 0.2 + uQ.z * 0.07; float h = (r1 * 0.6 + r2 * 0.35 + r3 * 0.12 * (0.3 + uP.z)) * calm * (1.0 - uP.y * 0.7); vec4 s = texture2D(uNoi, p * 0.13 + 0.4), s2 = texture2D(uNoi, p * 0.3 + 0.1); h += uQ.w * (s.r * 0.3 + s2.r * 0.13 + (1.0 - s2.g) * 0.035); for (int i = 0; i < 8; i++) { vec2 d = p0 - uB[i].xy; h += uB[i].w * exp(-dot(d, d) / (uB[i].z * uB[i].z)); } return h; }`)
        .replace('#include <color_fragment>', `
float rr = length(vL) / uR; vec2 vT = lT(vL); vec4 lo = texture2D(uNoi, vT * 0.16 + uT * 0.004), hi = texture2D(uNoi, vT * 0.52 - uT * 0.006); vec3 base = mix(uCol, uDeep, clamp(0.25 + (lo.r - 0.5) * 1.5 + rr * rr * 0.25, 0.0, 1.0)); base *= 1.0 + (hi.b - 0.5) * 0.16 * uP.y;
float fatM = smoothstep(0.34, 0.24, texture2D(uNoi, vT * 0.42 + vec2(uT * 0.006, -uT * 0.004)).g + (1.0 - uP.w) * 0.32) * step(0.01, uP.w); base = mix(base, uDeep * vec3(1.25, 0.85, 0.5) + vec3(0.10, 0.035, 0.0), fatM * 0.55);
float foamN = texture2D(uNoi, vT * 0.9 + vec2(uT * 0.02, 0.0)).g; float foamA = smoothstep(1.0 - uQ.y * 0.3, 1.02, rr + (hi.r - 0.5) * 0.3) * uQ.y; foamA *= smoothstep(0.8, 0.25, foamN); base = mix(base, mix(uCol, vec3(1.0, 0.985, 0.94), 0.72), foamA);
base = pow(max(base, vec3(0.0)), vec3(1.22)); base = max(vec3(0.0), mix(vec3(dot(base, vec3(0.2126, 0.7152, 0.0722))), base, 1.15)); diffuseColor.rgb = base; float dep = uQ.x * (1.0 - smoothstep(0.9, 1.0, rr) * 0.5); float op = 1.0 - exp(-dep * 9.0 * pow(1.0 - uP.x, 1.6)); diffuseColor.a = clamp(max(op, foamA * 0.95), 0.03, 1.0);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(0.05 + uP.y * 0.32 + uQ.w * 0.1 + foamA * 0.4 - fatM * 0.2, 0.03, 0.8);')
        .replace('#include <normal_fragment_maps>', `{ float e = 0.035; float h0 = lH(vL), hx = lH(vL + vec2(e, 0.0)) - h0, hz = lH(vL + vec2(0.0, e)) - h0; vec3 nw = normalize(vec3(-hx / e, 1.0, -hz / e)); normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz); }`)
        .replace('#include <opaque_fragment>', 'float fre = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0); float gl = max(totalSpecular.r, max(totalSpecular.g, totalSpecular.b)); diffuseColor.a = clamp(diffuseColor.a + fre * 0.35 + gl * 0.7, 0.0, 1.0);\n#include <opaque_fragment>');
    };
    this.mesh = new T.Mesh(g, m); this.mesh.receiveShadow = true; this.mesh.renderOrder = 2;
  }
  /** c colour now, lvl height above the floor, R radius at that height */
  set(o: { c: string; y: number; R: number; depth: number; clear: number; thick: number; boil: number; fat?: number; foam?: number; hot?: number; turn?: number; /** the tool in the liquid: where, how fast it moves, 0..1 */ stir?: { x: number; z: number; dx: number; dz: number; k: number } | null; t: number; dt: number }) {
    const u = this.u; u.uCol.value.set(o.c); { const c = u.uCol.value, h = { h: 0, s: 0, l: 0 }; c.getHSL(h); c.multiplyScalar(1 - 0.42 * Math.min(1, h.s * 1.15) * (1 - o.clear * 0.6)); } (this.mesh.material as T.MeshPhysicalMaterial).clearcoat = o.thick > 0.3 ? 0.22 : 0.6; u.uDeep.value.copy(u.uCol.value).multiplyScalar(0.72).offsetHSL(-0.012, 0.05, 0); u.uT.value = o.t; u.uP.value.set(o.clear, o.thick, o.boil, o.fat ?? 0); u.uQ.value.set(o.depth, o.foam ?? 0, o.hot ?? 0, o.thick > 0.3 ? (o.thick - 0.3) * 0.9 : 0); u.uR.value = o.R; u.uA.value = -(o.turn ?? 0); this.mesh.position.y = o.y; this.mesh.scale.set(o.R, 1, o.R);
    // slow heaving mounds: big and quick in a rolling boil, slow plops in a thick sauce
    u.uB.value.forEach((b, i) => { const sp = o.thick > 0.35 ? 0.9 : 1.9, ph = (o.t * sp * (0.7 + ((i * 0.37) % 1) * 0.6) + i * 0.61) % 1, n = Math.floor(o.t * sp * (0.7 + ((i * 0.37) % 1) * 0.6) + i * 0.61), a = n * 2.399 + i * 1.7, d = Math.sqrt((n * 0.618 + i * 0.29) % 1) * o.R * 0.8; b.set(Math.cos(a) * d, Math.sin(a) * d, o.thick > 0.35 ? 0.3 : 0.55, Math.sin(ph * Math.PI) ** 2 * o.boil * (o.thick > 0.35 ? 0.2 : 0.17)); });
    // a wave in front of the spoon, a trough behind it
    if (o.stir && o.stir.k > 0.02) { const s = o.stir, l = Math.hypot(s.dx, s.dz) || 1, a = 0.42, b = u.uB.value; b[6].set(s.x + (s.dx / l) * a, s.z + (s.dz / l) * a, 0.5, 0.15 * s.k); b[7].set(s.x - (s.dx / l) * a * 0.9, s.z - (s.dz / l) * a * 0.9, 0.52, -0.2 * s.k); }
  }
}

/** round bubbles sitting on a surface. Clear ones are nearly invisible except for their bright edge. */
export class Bubbles {
  mesh: T.InstancedMesh; life: Float32Array; o = new T.Object3D(); r = rnd(77); col = { value: new T.Color('#fff') }; op = { value: 0.1 }; n: number; flat = 0.8;
  constructor(n: number, lo = false) {
    this.n = n; this.life = new Float32Array(n * 6); for (let i = 0; i < n; i++) this.life[i * 6] = 9;
    const g = new T.SphereGeometry(1, lo ? 7 : 12, lo ? 4 : 7, 0, Math.PI * 2, 0, Math.PI * 0.56), m = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.04, transparent: true, depthWrite: false });
    m.onBeforeCompile = (sh) => { sh.uniforms.uBc = this.col; sh.uniforms.uBo = this.op; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uBc; uniform float uBo;').replace('#include <color_fragment>', 'diffuseColor.rgb = uBc;').replace('#include <opaque_fragment>', 'float fr = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.2); float gl = max(totalSpecular.r, max(totalSpecular.g, totalSpecular.b)); diffuseColor.a = clamp(uBo + fr * 0.5 + gl * 0.9, 0.0, 1.0);\n#include <opaque_fragment>'); };
    this.mesh = new T.InstancedMesh(g, m, n); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); this.mesh.count = 0;
  }
  /** rate 0..1 how many are alive; spot gives where the next one appears: x, z, size, seconds */
  step(dt: number, rate: number, y: number, spot: (r: () => number) => [number, number, number, number] | null, rise = 0) {
    const L = this.life, live = Math.round(this.n * Math.min(1, rate)); let c = 0; for (let i = 0; i < this.n; i++) { const k = i * 6; if (L[k] >= L[k + 1]) { if (i >= live) continue; const s = spot(this.r); if (!s) continue; L[k] = -this.r() * 0.15; L[k + 1] = s[3]; L[k + 2] = s[0]; L[k + 3] = s[1]; L[k + 4] = s[2]; L[k + 5] = this.r(); } L[k] += dt; const p = L[k] / L[k + 1]; if (p < 0) continue; const q = L[k + 4] * Math.min(1, p * 2.6) ** 0.6 * (p > 0.92 ? 1.12 : 1); this.o.position.set(L[k + 2], y + rise * p, L[k + 3]); this.o.scale.set(q, q * this.flat, q); this.o.updateMatrix(); this.mesh.setMatrixAt(c++, this.o.matrix); } this.mesh.count = c; this.mesh.visible = c > 0; this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** rings that run outwards where something falls in */
export class Rings {
  mesh: T.InstancedMesh; d = new Float32Array(12 * 5).fill(9); a: T.InstancedBufferAttribute; o = new T.Object3D(); i = 0;
  constructor() { const g = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.a = new T.InstancedBufferAttribute(new Float32Array(12), 1); g.setAttribute('al', this.a); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute float al; varying float vA; varying vec2 vU; void main(){ vA = al; vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vA; varying vec2 vU; void main(){ float d = length(vU), w = 0.07 + 0.05 * vA; float r = smoothstep(w, 0.0, abs(d - 0.9)) + 0.6 * smoothstep(w, 0.0, abs(d - 0.58)); gl_FragColor = vec4(vec3(1.5), r * vA * 0.62); }' }); this.mesh = new T.InstancedMesh(g, m, 12); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.count = 0; }
  add(x: number, z: number, size = 0.8) { this.d.set([0, x, z, size, 0.75 + size * 0.25], (this.i++ % 12) * 5); }
  step(dt: number, y: number) { let c = 0; for (let i = 0; i < 12; i++) { const k = i * 5, D = this.d; if (D[k] >= D[k + 4]) continue; D[k] += dt; const p = Math.min(1, D[k] / D[k + 4]), s = D[k + 3] * (0.25 + 1.2 * p ** 0.6); this.o.position.set(D[k + 1], y + 0.025, D[k + 2]); this.o.scale.set(s, 1, s); this.o.updateMatrix(); this.mesh.setMatrixAt(c, this.o.matrix); this.a.setX(c++, (1 - p) ** 1.3); } this.mesh.count = c; this.mesh.visible = c > 0; this.mesh.instanceMatrix.needsUpdate = this.a.needsUpdate = true; }
}

/** steam as a painter draws it: a ribbon that curls, widens and comes apart on its way up */
const WISP = /* glsl */ `uniform sampler2D uNoi; uniform vec3 uCol; uniform float uT; varying vec2 vU; varying vec2 vA;
void main(){ float s = vA.y * 40.0, y = vU.y; float c = (sin(y * 5.0 - uT * 1.25 + s) * 0.22 + sin(y * 9.4 - uT * 1.9 + s * 1.7) * 0.07) * smoothstep(0.0, 0.7, y), n = texture2D(uNoi, vec2(y * 0.10 - uT * 0.016 + vA.y, vA.y * 3.1), 1.0).r;
float w = mix(0.03, 0.15, y) * (0.45 + 1.1 * n), x = vU.x - 0.5 - c, d = abs(x) / w, gap = smoothstep(0.28, 0.50, texture2D(uNoi, vec2(x * 0.30 + vA.y * 2.0, y * 0.19 - uT * 0.035 + vA.y), 1.0).g);
float a = (smoothstep(1.0, 0.7, d) * 0.72 + smoothstep(2.6, 0.5, d) * 0.28) * mix(0.4, 1.0, gap) * smoothstep(0.0, 0.2, y) * smoothstep(1.0, 0.42, y); gl_FragColor = vec4(uCol * 2.1, a * min(1.0, vA.x * 2.6)); }`;
/** soft rising puffs: steam (white) or smoke (grey) */
export class Puffs {
  mesh: T.InstancedMesh; d: Float32Array; a: T.InstancedBufferAttribute; r = rnd(19); n: number; o = new T.Object3D(); u = { uNoi: { value: noiseTex() }, uCol: { value: new T.Color('#ffffff') }, uT: { value: 0 } }; drawn = brush.on;
  constructor(n = 16, color = '#ffffff') {
    this.n = n; this.d = new Float32Array(n * 7); for (let i = 0; i < n; i++) this.d[i * 7] = 9; const g = new T.PlaneGeometry(1, 1); this.a = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('al', this.a); this.u.uCol.value.set(color); if (this.drawn && color === '#ffffff') g.translate(0, 0.5, 0); else this.drawn = false;
    const m = new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `attribute vec2 al; varying vec2 vU; varying vec2 vA; void main(){ vU = uv; vA = al; vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0); vec2 s = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); c.xy += (uv - vec2(0.5, ${this.drawn ? '0.0' : '0.5'})) * s; gl_Position = projectionMatrix * c; }`, fragmentShader: this.drawn ? WISP : `uniform sampler2D uNoi; uniform vec3 uCol; uniform float uT; varying vec2 vU; varying vec2 vA; void main(){ vec2 p = vU - 0.5; float d = length(p * vec2(1.0, 0.86)); float n = texture2D(uNoi, vU * 0.13 + vec2(vA.y, vA.y * 0.7 - uT * 0.02), 2.0).r, n2 = texture2D(uNoi, vU * 0.27 + vec2(-vA.y, vA.y - uT * 0.035), 1.5).r; float a = smoothstep(0.5, 0.0, d + (n - 0.5) * 0.4) * smoothstep(0.25, 0.8, n * 0.6 + n2 * 0.5); gl_FragColor = vec4(uCol, a * vA.x); }` });
    this.mesh = new T.InstancedMesh(g, m, n); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.mesh.count = 0;
  }
  step(t: number, dt: number, amount: number, R: number, y: number, o: { up?: number; size?: number; at?: [number, number]; life?: number } = {}) {
    const D = this.d, W = this.drawn, up = (o.up ?? 1.5) * (W ? 0.28 : 1), sz = o.size ?? 2.2, live = Math.ceil(this.n * Math.min(1, amount * (W ? 1.1 : 1.6))); this.u.uT.value = t; let c = 0;
    for (let i = 0; i < this.n; i++) { const k = i * 7; if (D[k] >= D[k + 1]) { if (i >= live || amount < 0.02) continue; const a = this.r() * 6.28, q = Math.sqrt(this.r()) * R; D[k] = 0; D[k + 1] = (o.life ?? 2.6) * (0.7 + this.r() * 0.6) * (W ? 1.7 : 1); D[k + 2] = (o.at?.[0] ?? 0) + Math.cos(a) * q; D[k + 3] = (o.at?.[1] ?? 0) + Math.sin(a) * q; D[k + 4] = this.r(); D[k + 5] = 0.7 + this.r() * 0.6; D[k + 6] = amount; } D[k] += dt; const p = D[k] / D[k + 1], e = Math.sin(Math.min(1, p) * Math.PI) ** 1.2, s = sz * D[k + 5] * (W ? 0.8 + p * 0.35 : 0.55 + p * 0.95); if (W) { this.o.position.set(D[k + 2], y + p * D[k + 1] * up, D[k + 3]); this.o.scale.set(s, s * 1.75, 1); } else { this.o.position.set(D[k + 2] + Math.sin(t * 0.7 + i) * 0.25 * p + 0.35 * p, y + p * D[k + 1] * up, D[k + 3] - 0.2 * p); this.o.scale.set(s, s * 1.25, 1); } this.o.updateMatrix(); this.mesh.setMatrixAt(c, this.o.matrix); this.a.setXY(c, e * Math.min(0.5, D[k + 6] * 0.55), D[k + 4]); c++; }
    this.mesh.count = c; this.mesh.visible = c > 0; this.mesh.instanceMatrix.needsUpdate = true; this.a.needsUpdate = true;
  }
  /** lets it rise for a while before the first picture is taken */
  settle(seconds: number, amount: number, R: number, y: number, o?: Parameters<Puffs['step']>[5]) { for (let t = 0; t < seconds; t += 0.1) this.step(t, 0.1, amount, R, y, o); return seconds; }
}

/** a ring of gas flames. level 0..10 */
export class Flames {
  g = new T.Group(); u = { uT: { value: 0 }, uL: { value: 0 }, uNoi: { value: noiseTex() } }; glow: T.Mesh;
  constructor(R = 2.05) {
    const N = 30, m = new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: `uniform float uT; uniform float uL; attribute float id; varying vec2 vU; varying float vI; void main(){ vU = uv; vI = id; float f = 0.86 + 0.14 * sin(uT * 17.0 + id * 2.1) * sin(uT * 11.0 + id * 1.3); vec3 p = position; float h = uL * f; vec3 dir = normalize(vec3(p.x, 0.0, p.z)); p.y = uv.y * (0.34 + 0.5 * h); p += dir * (pow(uv.y, 1.5) * (0.5 + 2.5 * h) + uv.y * 0.1); p.y -= uv.y * uv.y * 0.32 * h; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`, fragmentShader: `uniform float uL; varying vec2 vU; varying float vI; void main(){ float x = abs(vU.x - 0.5) * 2.0, y = vU.y; float w = sqrt(max(0.0, 1.0 - y)) * (0.55 + 0.45 * smoothstep(0.0, 0.18, y)); float a = smoothstep(w, w * 0.25, x); vec3 c = mix(vec3(0.05, 0.16, 1.0), vec3(0.16, 0.5, 1.0), y); c = mix(c, vec3(0.55, 0.85, 1.0), smoothstep(0.45, 0.0, x + y * 0.6) * 0.8); c = mix(c, vec3(1.0, 0.5, 0.16), smoothstep(0.62, 1.0, y) * uL * 0.55); gl_FragColor = vec4(c * 1.25, a * (1.0 - y * 0.55) * smoothstep(0.0, 0.03, uL)); }` });
    const pos: number[] = [], uv: number[] = [], id: number[] = [], ix: number[] = []; for (let i = 0; i < N; i++) for (const rot of [0, 1]) { const a = (i / N) * Math.PI * 2, tx = -Math.sin(a), tz = Math.cos(a), w = 0.13, b = pos.length / 3; for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const ax = rot ? Math.cos(a) * 0.09 * s : tx * w * s, az = rot ? Math.sin(a) * 0.09 * s : tz * w * s; pos.push(Math.cos(a) * R + ax, 0, Math.sin(a) * R + az); uv.push(s * 0.5 + 0.5, k / 4); id.push(i); } for (let k = 0; k < 4; k++) ix.push(b + k * 2, b + k * 2 + 1, b + k * 2 + 2, b + k * 2 + 1, b + k * 2 + 3, b + k * 2 + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('id', new T.BufferAttribute(new Float32Array(id), 1)); g.setIndex(ix); const f = new T.Mesh(g, m); f.frustumCulled = false; f.renderOrder = 4; this.g.add(f);
    this.glow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uL; varying vec2 vU; void main(){ float d = length(vU) * 2.0; gl_FragColor = vec4(0.10, 0.24, 0.9, 1.0) * (smoothstep(1.0, 0.25, d) * 0.5 * uL); }' })); this.glow.rotation.x = -Math.PI / 2; this.glow.scale.setScalar(12); this.glow.position.y = -0.3; this.glow.renderOrder = 1; this.g.add(this.glow);
  }
  step(t: number, lv: number, dt: number) { this.u.uT.value = t; this.u.uL.value += (lv / 10 - this.u.uL.value) * Math.min(1, dt * 7); this.g.visible = this.u.uL.value > 0.01; }
}
