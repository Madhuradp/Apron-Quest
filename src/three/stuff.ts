/** Materials for everything that is not food: worktops, metals, glass, china, cloth. */
import * as T from 'three';
import { noiseTex } from './noise';
import { brush } from './brush';
import { tex } from './stage';

const memo = new Map<string, T.Material>();
const once = <M extends T.Material>(k: string, f: () => M) => { let m = memo.get(k) as M; if (!m) { m = f(); memo.set(k, m); } return m; };
/** adds world-space noise to roughness and colour, so big smooth things look used. amt: roughness, colour, bump; scale in 1/units */
export function lived<M extends T.MeshStandardMaterial>(m: M, rough = 0.12, tone = 0.05, scale = 0.35, bump = 0, spun = 0) {
  const prev = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { prev?.call(m, sh, r); sh.uniforms.uNoi = { value: noiseTex() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjP; uniform sampler2D uNoi;').replace('#include <color_fragment>', `#include <color_fragment>
vec2 lq = ${spun ? 'vec2(length(vObjP.xz) * ' + (scale * 9).toFixed(3) + ' + vObjP.y * ' + (scale * 9).toFixed(3) + ', atan(vObjP.z, vObjP.x) * 0.16)' : 'vec2(vObjP.x + vObjP.y * 0.37, vObjP.z + vObjP.y * 0.71) * ' + scale.toFixed(3)}; vec4 ln = texture2D(uNoi, lq), ln2 = texture2D(uNoi, lq * 3.7 + 0.2); diffuseColor.rgb *= 1.0 + ((ln.r - 0.5) + (ln2.b - 0.5) * 0.5) * ${(tone * 2).toFixed(3)};`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + ((ln.r - 0.5) + (ln2.g - 0.5) * 0.7) * ${(rough * 2).toFixed(3)}, 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', bump ? `#include <normal_fragment_maps>
{ vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition); vec2 q = lq * 2.3; float h0 = texture2D(uNoi, q).${spun ? 'a' : 'b'}, hx = texture2D(uNoi, q + dFdx(q)).${spun ? 'a' : 'b'} - h0, hy = texture2D(uNoi, q + dFdy(q)).${spun ? 'a' : 'b'} - h0; vec3 R1 = cross(sY, normal), R2 = cross(normal, sX); float det = dot(sX, R1); normal = normalize(abs(det) * normal - sign(det) * (hx * R1 + hy * R2) * ${bump.toFixed(4)}); }` : '#include <normal_fragment_maps>'); };
  m.customProgramCacheKey = () => `lived${rough}|${tone}|${scale}|${bump}|${spun}`; return m;
}
const P = (o: T.MeshPhysicalMaterialParameters) => new T.MeshPhysicalMaterial(o);
export const steel = () => once('steel', () => lived(P({ color: '#d4d6d8', metalness: 1, roughness: 0.24, side: T.DoubleSide }), 0.08, 0.03, 0.6, 0.004, 1));
export const brushed = () => once('brushed', () => lived(P({ color: '#c6c9cc', metalness: 1, roughness: 0.34, side: T.DoubleSide }), 0.12, 0.05, 0.5, 0.012));
export const nonstick = () => once('nonstick', () => lived(P({ color: '#1d1d20', metalness: 0, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.35, side: T.DoubleSide }), 0.12, 0.2, 0.5, 0.01, 1));
export const iron = () => once('iron', () => lived(P({ color: '#26262a', metalness: 0.35, roughness: 0.58, side: T.DoubleSide }), 0.14, 0.12, 1.6, 0.02));
export const woksteel = () => once('wok', () => lived(P({ color: '#4a4644', metalness: 0.85, roughness: 0.42, side: T.DoubleSide }), 0.2, 0.3, 0.45, 0.02));
export const enamel = (c = '#2a50b4') => once('en' + c, () => lived(P({ color: c, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, side: T.DoubleSide }), 0.05, 0.04, 0.3));
export const stone = () => once('stone', () => lived(P({ color: '#5d5b5a', roughness: 0.7, clearcoat: 0.1, side: T.DoubleSide }), 0.12, 0.5, 0.9, 0.03));
export const cream = () => enamel('#efe7d3');
export const china = (c = '#f6f3ec') => once('ch' + c, () => lived(P({ color: c, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.08, side: T.DoubleSide }), 0.06, 0.015, 0.25));
export const copper = () => once('copper', () => lived(P({ color: '#d98a5c', metalness: 1, roughness: 0.22, side: T.DoubleSide }), 0.12, 0.08, 0.5, 0.012, 1));
export const plastic = (c: string, r = 0.4) => once(`pl${c}${r}`, () => P({ color: c, roughness: r, clearcoat: 0.2 }));
export const rubber = (c: string) => once('ru' + c, () => P({ color: c, roughness: 0.55, sheen: 0.2 }));
/** glass drawn without a second render pass: clear in the middle, bright at the rim, full reflections */
export const glass = (tint = '#eef6f4', a = 0.1, /** how strongly it mirrors the window */ shine = 1) => once('gl' + tint + a + shine, () => { const m = P({ color: tint, roughness: 0.03, metalness: 0, transparent: true, opacity: 1, side: T.DoubleSide, depthWrite: true, envMapIntensity: 1.25 * shine, specularIntensity: 1 }); m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.6); vec3 spec = totalSpecular; float sl = max(spec.r, max(spec.g, spec.b)); diffuseColor.a = clamp(${a.toFixed(3)} + fr * 0.42 + sl * ${(0.85 * shine).toFixed(3)}, 0.0, 1.0); outgoingLight = totalDiffuse * 0.6 + totalSpecular * ${(1.1 * (0.4 + 0.6 * shine)).toFixed(3)};\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'glass' + a + '_' + shine; m.userData.glass = true; return m; });
export const wood = (k: 'oak' | 'walnut', rep = 1, rough = 0.5) => once(`wood${k}${rep}${rough}`, () => { const t = tex[k].clone(); t.repeat.set(rep, rep); t.needsUpdate = true; const m = P({ map: t, color: brush.on ? (k === 'oak' ? '#e6cfae' : '#f0c898') : '#ffffff', roughness: rough, clearcoat: 0.12, clearcoatRoughness: 0.45 }); if (k === 'oak') { const d = tex.oakData.clone(); d.repeat.set(rep, rep); d.needsUpdate = true; m.bumpMap = d; m.bumpScale = 1.6; m.roughnessMap = d; m.roughness = 1; } return lived(m, 0.06, 0.05, 0.2); });
export const marble = (rep = 1) => once('marble' + rep, () => { const t = tex.marble.clone(); t.repeat.set(rep, rep); t.needsUpdate = true; return lived(P({ map: t, color: '#cdc8c1', roughness: 0.24, clearcoat: 0.5, clearcoatRoughness: 0.12 }), 0.07, 0.01, 0.2); });
export const linen = (c = '#f0e9dc', rep = 3) => once('linen' + c + rep, () => { const t = tex.linen.clone(); t.repeat.set(rep, rep); t.needsUpdate = true; return P({ map: t, color: c, bumpMap: t, bumpScale: 1.4, roughness: 0.95, sheen: 0.4, sheenRoughness: 0.7, side: T.DoubleSide }); });
export const plain = (c: string, r = 0.7, metal = 0) => once(`p${c}${r}${metal}`, () => P({ color: c, roughness: r, metalness: metal }));
export const turned = (pts: [number, number][], seg = 72, n = 0) => { const v = pts.map(([x, y]) => new T.Vector2(x, y)); return new T.LatheGeometry(n ? new T.SplineCurve(v).getPoints(n) : v, seg); };
export const mesh = (g: T.BufferGeometry, m: T.Material, o: { at?: [number, number, number]; rot?: [number, number, number]; cast?: boolean; get?: boolean } = {}) => { const k = new T.Mesh(g, m); if (o.at) k.position.set(...o.at); if (o.rot) k.rotation.set(...o.rot); k.castShadow = o.cast ?? true; k.receiveShadow = o.get ?? true; if (m.userData.glass) k.renderOrder = 6; /* after the liquids, so they show through the wall of a bowl or a lid */ return k; };
