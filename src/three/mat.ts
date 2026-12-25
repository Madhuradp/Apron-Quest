/** Materials. Food gets its own shader: it knows raw, cooked, browned and burnt colours, lets light through, and glistens when wet. */
import * as T from 'three';
import { brush } from './brush';
import { faceTex } from './faces';
import { noiseTex } from './noise';

export type Surf = {
  /** colours from raw to burnt, five or more */ c: string[];
  /** skin colours (for the part of the shape marked as skin) */ skin?: string[];
  rough?: number; wet?: number; bump?: number; /** size of the noise */ ns?: number;
  /** how patchy the browning is */ patch?: number; /** how much sooner the edges brown */ edge?: number;
  /** light passing through, 0..1 */ sss?: number; tint?: string; /** fine colour speckle */ speck?: number;
  sheen?: number; vary?: number; coat?: number; /** 0 clouds 1 cells 2 grain 3 fibres */ kind?: number;
  /** painted cut face, for shapes with a `face` attribute */ face?: string;
  /** separate doneness for top, underside and rim (userData.u.uSides) */ sides?: boolean;
};
const col = (h: string) => new T.Color(h);
const U = { uNoise: { value: null as T.Texture | null } };

/** pads a colour list to six so the shader can index it */
const six = (c: string[]) => { const o = c.map(col); while (o.length < 6) o.push(o[o.length - 1].clone().multiplyScalar(o.length > 4 ? 0.5 : 1)); return o.slice(0, 6); };

export function foodMat(s: Surf, inst = true, double = false) {
  U.uNoise.value ??= noiseTex();
  const m = new T.MeshPhysicalMaterial({ color: '#fff', roughness: s.rough ?? 0.55, metalness: 0, side: double ? T.DoubleSide : T.FrontSide, clearcoat: s.coat ?? 0.0001, clearcoatRoughness: 0.18, vertexColors: false });
  if (s.sheen) { m.sheen = s.sheen; m.sheenRoughness = 0.6; m.sheenColor = col(s.c[0]).lerp(col('#fff'), 0.4); }
  const u = { uNoise: U.uNoise, uFace: { value: s.face ? faceTex(s.face) : null }, uC: { value: six(s.c) }, uS: { value: six(s.skin ?? s.c) }, uP: { value: new T.Vector4(s.patch ?? 0.5, s.edge ?? 0.5, s.bump ?? 0.5, s.ns ?? 1) }, uQ: { value: new T.Vector4(s.sss ?? 0.35, s.wet ?? 0.3, s.speck ?? 0.12, s.vary ?? 0.1) }, uTint: { value: col(s.tint ?? s.c[1] ?? s.c[0]) }, uK: { value: [0, 1, 2, 3].map((i) => (i === (s.kind ?? 0) ? 1 : 0)) }, uFx: { value: new T.Vector4(0, 0.5, 1, 0) }, uSauce: { value: new T.Color('#c84a28') }, uSides: { value: new T.Vector4(0, 0, 0, 0) } };
  m.userData.u = u; m.defines = { ...(m.defines ?? {}), ...(inst ? { FOOD_INST: '' } : {}), ...(s.face ? { FOOD_FACE: '' } : {}), ...(s.sides ? { FOOD_SIDES: '' } : {}) };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 mask; varying vec3 vMask;
#ifdef FOOD_SIDES
varying vec3 vOn;
#endif
#ifdef FOOD_FACE
attribute vec3 face; varying vec3 vFace;
#endif
 varying vec2 vFu; varying vec4 vFx; varying vec3 vObj;
#ifdef FOOD_INST
attribute vec4 fx;
#else
uniform vec4 uFx;
#endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
vMask = mask; vFu = uv; vObj = position;
#ifdef FOOD_SIDES
vOn = normal;
#endif
#ifdef FOOD_FACE
vFace = face;
#endif
#ifdef FOOD_INST
vFx = fx;
#else
vFx = uFx;
#endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uNoise; uniform vec3 uC[6]; uniform vec3 uS[6]; uniform vec4 uP; uniform vec4 uQ; uniform vec3 uTint; uniform float uK[4]; uniform vec3 uSauce;
#ifdef FOOD_SIDES
uniform vec4 uSides; varying vec3 vOn;
#endif

#ifdef FOOD_FACE
uniform sampler2D uFace; varying vec3 vFace;
#endif

varying vec3 vMask; varying vec2 vFu; varying vec4 vFx; varying vec3 vObj;
vec3 rampC(float t){ t = clamp(t, 0.0, 4.999); if (t < 1.0) return mix(uC[0], uC[1], t); if (t < 2.0) return mix(uC[1], uC[2], t - 1.0); if (t < 3.0) return mix(uC[2], uC[3], t - 2.0); if (t < 4.0) return mix(uC[3], uC[4], t - 3.0); return mix(uC[4], uC[5], t - 4.0); }
vec3 rampS(float t){ t = clamp(t, 0.0, 4.999); if (t < 1.0) return mix(uS[0], uS[1], t); if (t < 2.0) return mix(uS[1], uS[2], t - 1.0); if (t < 3.0) return mix(uS[2], uS[3], t - 2.0); if (t < 4.0) return mix(uS[3], uS[4], t - 3.0); return mix(uS[4], uS[5], t - 4.0); }
float fH(vec2 p){ vec4 a = texture2D(uNoise, p), b = texture2D(uNoise, p * 2.7 + 0.31); return dot(a, vec4(uK[0], uK[1], uK[2], uK[3])) * 0.7 + dot(b, vec4(uK[0] , uK[1], uK[2], uK[3])) * 0.3; }`)
      .replace('#include <color_fragment>', `
#ifdef FOOD_DISC
if (dot(vObj.xz, vObj.xz) > 1.0) discard;
#endif
vec2 fp = vFu * uP.w * 0.35 + vec2(vFx.y * 7.13, vFx.y * 3.71); vec4 fn1 = texture2D(uNoise, fp), fn2 = texture2D(uNoise, fp * 3.1 + 0.5);
float fT = vFx.x;
#ifdef FOOD_SIDES
{ float ny = normalize(vOn).y; fT = mix(uSides.y, uSides.x, smoothstep(-0.25, 0.25, ny)); fT = mix(fT, uSides.z, smoothstep(0.75, 0.25, abs(ny))); }
#endif
float fAdd = ((fn1.r - 0.5) * 1.6 + (fn2.r - 0.5) * 0.7) * uP.x * smoothstep(0.15, 1.4, fT) + vMask.z * uP.y * 0.7 * smoothstep(0.4, 1.8, fT); float fBrown = fT + (fAdd > 0.0 ? 0.85 * (1.0 - exp(-fAdd * 1.3)) : fAdd);
vec3 fCol = mix(rampC(fBrown), rampS(fBrown), vMask.y);

#ifdef FOOD_FACE
{ float fa = smoothstep(0.35, 0.65, vFace.z); vec3 ff = texture2D(uFace, vFace.xy).rgb; vec3 rat = clamp(rampC(fBrown) / max(rampC(0.0), vec3(0.002)), 0.0, 1.6); fCol = mix(fCol, mix(ff * rat, rampC(fBrown), smoothstep(1.2, 3.0, fBrown) * 0.6), fa); }
#endif

#ifdef FOOD_SIDES
float pit = uSides.w * smoothstep(0.1, 0.6, normalize(vOn).y) * smoothstep(0.30, 0.12, texture2D(uNoise, vFu * 0.62 + 0.21).g + (1.0 - uSides.w) * 0.1); fCol *= 1.0 - pit * 0.42;
#endif
fCol *= 1.0 + (fn2.b - 0.5) * uQ.z * 2.0 + (fract(vFx.y * 13.7) - 0.5) * uQ.w * 2.0; fCol *= vMask.x; float fCoat = floor(vFx.w + 0.001) / 9.0, fW = fract(vFx.w);
if (fCoat > 0.01) fCol = mix(fCol, uSauce * (0.82 + fn2.b * 0.3), clamp(fCoat * (0.8 + (fn1.r - 0.38) * 1.2), 0.0, 0.95));
${brush.on ? 'fCol = max(fCol, vec3(0.0));' : 'fCol = pow(max(fCol, vec3(0.0)), vec3(1.2)); fCol = max(vec3(0.0), mix(vec3(dot(fCol, vec3(0.2126, 0.7152, 0.0722))), fCol, 1.12));'} diffuseColor.rgb = fCol; float fWet = clamp(uQ.y * (0.35 + fW) + fCoat * 0.5, 0.0, 1.0);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(mix(roughness + (fn2.g - 0.5) * 0.16 + smoothstep(2.6, 4.0, fBrown) * 0.2, 0.16 + (1.0 - fn1.r) * 0.2, fWet), 0.08, 1.0);`)
      .replace('#include <normal_fragment_maps>', `
{ vec2 e = vec2(0.0045, 0.0); vec2 q = fp * 1.7; float h0 = fH(q); vec2 dSTx = dFdx(q), dSTy = dFdy(q); float hx = fH(q + dSTx) - h0, hy = fH(q + dSTy) - h0;
  vec3 sx = normalize(dFdx(-vViewPosition)), sy = normalize(dFdy(-vViewPosition)); vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition); vec3 R1 = cross(sY, normal), R2 = cross(normal, sX); float det = dot(sX, R1) * faceDirection;
  float k = uP.z * 0.085 * (1.0 + smoothstep(1.5, 3.5, fBrown) * 0.8); vec3 g = sign(det) * (hx * R1 + hy * R2) * k; normal = normalize(abs(det) * normal - g); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); float upN = dot(normal, upV) * 0.5 + 0.5; float occ = mix(0.42, 1.0, smoothstep(0.0, 0.85, upN)) * vFx.z;
  vec3 mA = 2.0404 * diffuseColor.rgb - 0.3324, mB = -4.7951 * diffuseColor.rgb + 0.6417, mC = 2.7552 * diffuseColor.rgb + 0.6903; vec3 oc3 = max(vec3(occ), ((occ * mA + mB) * occ + mC) * occ); reflectedLight.indirectDiffuse *= oc3 * mix(vec3(1.05, 1.0, 0.94), clamp(diffuseColor.rgb * 1.9, 0.0, 1.35), 0.42); reflectedLight.indirectSpecular *= mix(0.25, 1.0, occ);
  #if NUM_DIR_LIGHTS > 0
  vec3 fL = directionalLights[0].direction; float nl = dot(normal, fL), w = 0.55 * uQ.x + 0.05; float wrap = max(0.0, (nl + w) / (1.0 + w)) - max(0.0, nl);
  float back = pow(max(0.0, dot(geometryViewDir, -normalize(fL + normal * 0.45))), 2.5); vec3 thru = mix(diffuseColor.rgb, uTint, 0.5 * (1.0 - 0.9 * vMask.y)) * uQ.x;
  reflectedLight.directDiffuse += directionalLights[0].color * RECIPROCAL_PI * vFx.z * (wrap * mix(diffuseColor.rgb, thru, 0.6) + back * thru * 1.5) * (1.0 - smoothstep(2.4, 3.6, fBrown) * 0.8);
  #endif
}`);
  };
  m.customProgramCacheKey = () => `food${inst ? 1 : 0}${s.face ? 'f' : ''}${s.sides ? 's' : ''}${m.defines && 'FOOD_DISC' in m.defines ? 'd' : ''}`; return m;
}
