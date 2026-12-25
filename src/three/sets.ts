/** The places you cook at: hob, wooden worktop, marble, cloth, a dark table. Built once per scene. */
import * as T from 'three';
import { noiseTex } from './noise';
import { tex } from './stage';
import { brush } from './brush';
import { iron, linen, lived, marble, mesh, plain, steel, turned, wood } from './stuff';

export type Place = 'stove' | 'wood' | 'marble' | 'cloth' | 'oven' | 'dark' | 'board' | 'fridge';
/** the back edge stays where it is; the table runs on towards you, past the bottom of the picture */
const slabTop = (m: T.Material, w: number, d0: number, y: number, th = 1.2) => { const more = 9, d = d0 + more, g = new T.BoxGeometry(w, th, d).translate(0, 0, more / 2), uv = g.getAttribute('uv'), p = g.getAttribute('position'), n = g.getAttribute('normal'); for (let i = 0; i < p.count; i++) uv.setXY(i, Math.abs(n.getY(i)) > 0.5 ? p.getX(i) / 24 + 0.5 : p.getX(i) / 24 + 0.5, Math.abs(n.getY(i)) > 0.5 ? -p.getZ(i) / 16 + 0.5 : p.getY(i) / 16 + 0.02); return mesh(g, m, { at: [0, y - th / 2, 0], cast: false }); };

/** black gas hob with a cast-iron rest. The pan's outside base sits at y = -0.2 */
export function hob() {
  const g = new T.Group(), glass = lived(new T.MeshPhysicalMaterial(brush.on ? { color: '#15161d', roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5 } : { color: '#101114', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }), 0.05, 0.05, 0.3), sh = new T.Shape(), w = 8.2, h = 5.6, r = 0.5; sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h); sh.lineTo(-w + r, h); sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h);
  const top = mesh(new T.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 10 }), glass, { rot: [-Math.PI / 2, 0, 0], at: [0, -1.18, 0.3], cast: false }); g.add(top);
  g.add(mesh(turned([[0, -0.72], [1.35, -0.72], [1.5, -0.78], [1.5, -0.86], [1.72, -0.88], [1.86, -0.96], [1.95, -1.02]], 60), iron()), mesh(turned([[1.8, -0.9], [2.1, -0.88], [2.2, -0.96], [2.3, -1.02]], 60), steel()));
  const bar = (len: number, x: number, z: number, ry: number) => mesh(new T.BoxGeometry(len, 0.2, 0.24, 4, 1, 1), iron(), { at: [x, -0.32, z], rot: [0, ry, 0] });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; g.add(bar(3.1, Math.cos(a) * 2.75, Math.sin(a) * 2.75, -a)); g.add(mesh(new T.BoxGeometry(0.24, 0.86, 0.24), iron(), { at: [Math.cos(a) * 4.2, -0.6, Math.sin(a) * 4.2], rot: [0, -a, 0] })); }
  for (const [x, z, l, r0] of [[0, 4.25, 6.4, 0], [0, -4.25, 6.4, 0], [4.25, 0, 6.4, Math.PI / 2], [-4.25, 0, 6.4, Math.PI / 2]]) g.add(bar(l, x, z, r0)); return g;
}
/** a chopping board lying on the worktop, top at y = 0 */
export function board(w = 10.8, d = 8, kind: 'walnut' | 'oak' = 'walnut') { const sh = new T.Shape(), a = w / 2, b = d / 2, r = 0.6; sh.moveTo(-a + r, -b); sh.lineTo(a - r, -b); sh.quadraticCurveTo(a, -b, a, -b + r); sh.lineTo(a, b - r); sh.quadraticCurveTo(a, b, a - r, b); sh.lineTo(-a + r, b); sh.quadraticCurveTo(-a, b, -a, b - r); sh.lineTo(-a, -b + r); sh.quadraticCurveTo(-a, -b, -a + r, -b); const hole = new T.Path(); hole.absarc(a - 0.95, b - 0.95, 0.34, 0, Math.PI * 2, true); sh.holes.push(hole); const g = new T.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 3, curveSegments: 12 }), uv = g.getAttribute('uv'), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 11 + 0.5, p.getY(i) / 8.4 + 0.5 + p.getZ(i) * 0.03); return mesh(g, wood(kind, 1, 0.5), { rot: [-Math.PI / 2, 0, 0], at: [0, -0.67, 0] }); }
/** a knob that shows the heat. 0..10 */
export function knob() { const g = new T.Group(); g.add(mesh(turned([[0, 0.42], [0.42, 0.4], [0.5, 0.32], [0.52, 0.06], [0.6, 0], [0, 0]], 36), steel())); g.add(mesh(new T.BoxGeometry(0.08, 0.05, 0.4), plain('#e8452c', 0.4), { at: [0, 0.42, -0.22] })); return g; }

/** the inside of a fridge: ribbed white walls, a glass shelf with a trim, another shelf above */
export function fridge() { const g = new T.Group(), white = plain('#e9eef0', 0.42), trim = plain('#dfe5e8', 0.3), gl = new T.MeshPhysicalMaterial({ color: '#cfe0e2', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.42, envMapIntensity: 1.2 }); const back = new T.PlaneGeometry(15, 15, 120, 1), p = back.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.max(0, Math.sin(p.getX(i) * 4.2)) ** 0.4); back.computeVertexNormals(); g.add(mesh(back, white, { at: [0, 3.5, -4.1], cast: false })); for (const s of [-1, 1]) { g.add(mesh(new T.BoxGeometry(0.4, 15, 9), white, { at: [s * 6.9, 3.5, 0], cast: false })); for (const y of [-0.45, 6.1]) g.add(mesh(new T.BoxGeometry(0.3, 0.22, 8.4), trim, { at: [s * 6.6, y, 0] })); } for (const y of [-0.12, 6.4]) g.add(mesh(new T.BoxGeometry(13.2, 0.16, 8), gl, { at: [0, y, 0], cast: false }), mesh(new T.BoxGeometry(13.3, 0.34, 0.34), trim, { at: [0, y, 4.05] }), mesh(new T.BoxGeometry(13.3, 0.5, 0.2), trim, { at: [0, y + 0.1, -3.95] })); g.add(mesh(new T.BoxGeometry(13.6, 0.4, 9), white, { at: [0, -6.2, 0], cast: false })); return g; }

export function build(place: Place, cloth = '#2446a6') {
  const g = new T.Group();
  if (place === 'stove') { g.add(slabTop(wood('oak', 1), 34, 15, -1.18), hob()); const k = knob(); k.position.set(0, -1.02, 5.15); k.name = 'knob'; g.add(k); }
  else if (place === 'marble') g.add(slabTop(marble(1), 34, 15, 0));
  else if (place === 'dark') g.add(slabTop(wood('walnut', 1, 0.42), 34, 15, 0));
  else if (place === 'cloth') { g.add(slabTop(wood('oak', 1), 34, 15, -0.06)); const w = 13, d = 10.5, q = new T.PlaneGeometry(w, d, 40, 32), p = q.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.02 + 0.035 * Math.sin(x * 0.9 + Math.sin(y * 0.7) * 1.3) * Math.min(1, Math.hypot(x, y) / 5)); } q.computeVertexNormals(); const m = linen('#f3eee2', 5) as T.MeshPhysicalMaterial, k = m.clone(); k.onBeforeCompile = (s) => { s.uniforms.uStripe = { value: new T.Color(cloth) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCl = position.xy;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCl; uniform vec3 uStripe;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat e = max(abs(vCl.x) - 5.6, abs(vCl.y) - 4.35); float st = smoothstep(0.0, 0.03, e) * smoothstep(0.42, 0.39, e) + smoothstep(0.5, 0.53, e) * smoothstep(0.62, 0.59, e); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uStripe * 1.25, st * 0.92);'); }; g.add(mesh(q, k, { rot: [-Math.PI / 2, 0, 0], cast: false })); }
  else if (place === 'board') g.add(slabTop(wood('oak', 1), 34, 15, -0.7), board());
  else if (place === 'fridge') g.add(fridge());
  else if (place === 'wood') g.add(slabTop(wood('oak', 1), 34, 15, 0));
  return g;
}
/** our own kitchen, out of focus, behind the table */
export function backdrop(s: T.Scene, _pitch = 54, place?: Place) { s.background = place === 'fridge' ? new T.Color('#dfe6e9') : tex.room; s.backgroundIntensity = brush.on ? 1 : 1.35; }
void noiseTex;
