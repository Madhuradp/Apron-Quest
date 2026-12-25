/**
 * The 3D engine room. One WebGL renderer for the cooking view, a second small one for pictures (icons, dishes, dolls).
 * Light comes from a real photographed room (Poly Haven "Brown Photostudio 02", CC0) plus one window light with soft shadows.
 */
import * as T from 'three';
import envUrl from '../assets/env-kitchen.webp';
import oakUrl from '../assets/oak.webp';
import oakDataUrl from '../assets/oak-data.webp';
import walnutUrl from '../assets/walnut.webp';
import marbleUrl from '../assets/marble.webp';
import linenUrl from '../assets/linen.webp';
import roomUrl from '../assets/kitchen-soft.webp';
import backUrl from '../assets/paint/kitchen-back.webp';
import { gl } from '../play/gl';
import { GOUACHE, brush, patch } from './brush';

const picture = (u: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture')); i.src = u; });
export const tex: Record<'oak' | 'oakData' | 'walnut' | 'marble' | 'linen' | 'room', T.Texture> = {} as any;
let env: T.DataTexture | null = null, loading: Promise<void> | null = null;

/** 0 light, 1 normal, 2 rich. Starts from what the device says and drops by itself when frames get slow. */
export let quality = 2;
export const setQuality = (q: number) => { quality = q; };
export const phone = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

export function load() {
  gl.started = true; return (loading ??= (async () => {
    const [e, ...rest] = await Promise.all([envUrl, oakUrl, oakDataUrl, walnutUrl, marbleUrl, linenUrl, brush.on ? backUrl : roomUrl].map(picture)), c = document.createElement('canvas'); c.width = e.width; c.height = e.height; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(e, 0, 0);
    // the light picture is stored on a logarithmic scale, so a 37 KB file still holds a bright window and dark corners
    const d = g.getImageData(0, 0, c.width, c.height).data, L = Math.log2(1 + 64 * 16), lut = Array.from({ length: 256 }, (_, i) => T.DataUtils.toHalfFloat((2 ** ((i / 255) * L) - 1) / 16)), o = new Uint16Array(d.length); for (let i = 0; i < d.length; i += 4) { o[i] = lut[d[i]]; o[i + 1] = lut[d[i + 1]]; o[i + 2] = lut[d[i + 2]]; o[i + 3] = 15360; }
    env = new T.DataTexture(o, c.width, c.height, T.RGBAFormat, T.HalfFloatType); env.mapping = T.EquirectangularReflectionMapping; env.flipY = true; env.magFilter = env.minFilter = T.LinearFilter; env.needsUpdate = true;
    if (!brush.on) { const t = (tex.room = new T.Texture(rest[5])); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; }
    else { // the painted kitchen is stored as light, not as colour, so that after our film it looks exactly as it was painted
      const im = rest[5]; c.width = im.width; c.height = im.height; g.drawImage(im, 0, 0); const p = g.getImageData(0, 0, im.width, im.height).data, lu = Array.from({ length: 256 }, (_, i) => T.DataUtils.toHalfFloat((i / 255) ** 2.4 * 5)), h = new Uint16Array(p.length); for (let i = 0; i < p.length; i += 4) { h[i] = lu[p[i]]; h[i + 1] = lu[p[i + 1]]; h[i + 2] = lu[p[i + 2]]; h[i + 3] = 15360; }
      const t = new T.DataTexture(h, im.width, im.height, T.RGBAFormat, T.HalfFloatType); t.flipY = true; t.magFilter = t.minFilter = T.LinearFilter; t.colorSpace = T.LinearSRGBColorSpace; t.needsUpdate = true; tex.room = t; }
    (['oak', 'oakData', 'walnut', 'marble', 'linen'] as const).forEach((k, i) => { const t = new T.Texture(rest[i]); t.colorSpace = k === 'oakData' ? T.NoColorSpace : T.SRGBColorSpace; t.wrapS = t.wrapT = k === 'linen' ? T.RepeatWrapping : T.MirroredRepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; tex[k] = t; });
  })());
}

const shadowTaps = () => { // more samples for softer, less grainy window shadows
  const k = 'shadowmap_pars_fragment', src = T.ShaderChunk[k], N = 9; if (src.includes('/*aq*/')) return; const a = src.indexOf('shadow = (', src.indexOf('Vogel disk + IGN')), b = src.indexOf(') * 0.2;', a); if (a < 0 || b < 0) return;
  (T.ShaderChunk as any)[k] = src.slice(0, a) + `/*aq*/ shadow = 0.0; for (int i = 0; i < ${N}; i++) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, ${N}, phi ) * radius, shadowCoord.z ) ); shadow *= ${(1 / N).toFixed(5)};` + src.slice(b + 8);
};
/** the film look: the same curve our kitchen photographs are developed with (AgX with its punchy look, slightly kinder to the shadows) */
export const FILM = /* glsl */ `
const float AQ_LOW = 0.16;
const mat3 AQ_IN = mat3( 0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859 );
const mat3 AQ_OUT = mat3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826, - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294, - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 );
const mat3 AQ_2020 = mat3( 0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956 );
const mat3 AQ_709 = mat3( 1.6605, - 0.1246, - 0.0182, - 0.5876, 1.1329, - 0.1006, - 0.0728, - 0.0083, 1.1187 );
vec3 aqFilm( vec3 c ) {
	float mx = max( c.r, max( c.g, c.b ) ), mn = min( c.r, min( c.g, c.b ) ), st = ( mx - mn ) / max( mx, 1e-4 ), wm = clamp( ( c.r - c.b ) / max( mx, 1e-4 ), 0.0, 1.0 ); c *= 1.0 + wm * st * vec3( 0.0, 0.085, - 0.34 );
	c = AQ_IN * ( AQ_2020 * c ); c = ( log2( max( c, 1e-8 ) ) + 12.47393 ) / 25.0; c = pow( max( c, vec3( 0.0 ) ), vec3( 1.0912 ) ) - AQ_LOW * pow( max( vec3( 0.0 ), 0.351 - c ), vec3( 0.8 ) ); c = clamp( c * 25.0 / 16.5, 0.0, 1.0 );
	vec3 x2 = c * c, x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
	c = AQ_OUT * c; c = pow( max( c, vec3( 0.0 ) ), vec3( 2.2 ) ); c = AQ_709 * c; float y = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); return clamp( mix( vec3( y ), c, 1.16 ), 0.0, 1.0 );
}`;
const film = () => { const k = 'tonemapping_pars_fragment', c = T.ShaderChunk[k]; if (c.includes('/*aq*/')) return; (T.ShaderChunk as any)[k] = c.replace(/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/, `/*aq*/ ${brush.on ? GOUACHE : FILM}\nvec3 CustomToneMapping( vec3 color ) { return aqFilm( color * toneMappingExposure ); }`);
  // the window in the room picture gives the gloss; most of its soft light comes from the sun lamp, which can cast shadows
  const e = 'envmap_physical_pars_fragment'; (T.ShaderChunk as any)[e] = T.ShaderChunk[e].replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * 0.12;'); };
export const EXPOSURE = 1.46;
export function makeRenderer(canvas: HTMLCanvasElement, o: { alpha?: boolean; keep?: boolean } = {}) {
  shadowTaps(); film(); patch(); const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: !!o.alpha, preserveDrawingBuffer: !!o.keep, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.CustomToneMapping; r.toneMappingExposure = EXPOSURE; return r;
}
const envs = new WeakMap<T.WebGLRenderer, T.Texture>();
export function envFor(r: T.WebGLRenderer) { let t = envs.get(r); if (!t) { const p = new T.PMREMGenerator(r); t = p.fromEquirectangular(env!).texture; envs.set(r, t); p.dispose(); } return t; }
/** slides the out-of-focus kitchen behind the table, so its worktop meets the far edge of ours */
export function aimRoom(cam: T.PerspectiveCamera, aspect: number) { const p = new T.Vector3(0, 0, -7.5).project(cam), e = Math.max(0, Math.min(1, (1 - p.y) / 2)), img = 1000 / 540, s = Math.min(0.72, (0.96 * img) / aspect), rx = (s * aspect) / img, top = Math.max(0, Math.min(1 - s, 0.79 - e * s)), t = tex.room; t.repeat.set(rx, s); t.offset.set(Math.max(0, Math.min(1 - rx, 0.53 - rx / 2)), 1 - top - s); t.updateMatrix(); }

/** room light + window light. size = how wide an area gets shadows */
export function light(scene: T.Scene, r: T.WebGLRenderer, size = 6.5, o: { sun?: number; env?: number; from?: [number, number, number]; map?: number; fill?: number } = {}) {
  scene.environment = envFor(r); scene.environmentIntensity = o.env ?? 1; const s = new T.DirectionalLight(brush.on ? '#fff6e6' : '#fff6e9', brush.on ? (o.sun ?? 12) * 0.8 : o.sun ?? 12), f = o.from ?? [-9, 10, -9]; s.position.set(...f); s.castShadow = true; const m = o.map ?? (quality > 1 ? 2048 : quality ? 1536 : 1024); s.shadow.mapSize.set(m, m); s.shadow.radius = m / 120; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.045;
  const c = s.shadow.camera; c.bottom = -size; c.top = size; c.left = -size * 1.5; c.right = size * 1.3; c.near = 1; c.far = 36; scene.add(s); scene.add(s.target);
  // light that has bounced off the wooden table and the walls
  scene.add(brush.on ? new T.HemisphereLight('#e9e3ff', '#f3c3a2', (o.fill ?? 1.5) * 2) : new T.HemisphereLight('#fff4e6', '#b0744a', o.fill ?? 1.5)); return s;
}

/** places a camera so that a box is just inside the view. pitch in degrees, 90 = straight down */
export function frame(cam: T.PerspectiveCamera, aspect: number, box: [number, number, number], pitch: number, at: [number, number, number] = [0, 0, 0], yaw = 0) {
  cam.aspect = aspect; cam.updateProjectionMatrix(); const p = (pitch * Math.PI) / 180, w = (yaw * Math.PI) / 180, d = new T.Vector3(Math.sin(w) * Math.cos(p), Math.sin(p), Math.cos(w) * Math.cos(p)), c = new T.Vector3(...at), v = new T.Vector3(); let lo = 1, hi = 120;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; cam.position.copy(c).addScaledVector(d, m); cam.lookAt(c); cam.updateMatrixWorld(); let ok = true; for (let k = 0; k < 8 && ok; k++) { v.set(c.x + (k & 1 ? 1 : -1) * box[0] / 2, c.y + (k & 2 ? 1 : -1) * box[1] / 2, c.z + (k & 4 ? 1 : -1) * box[2] / 2).project(cam); ok = Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z < 1; } if (ok) hi = m; else lo = m; }
  cam.position.copy(c).addScaledVector(d, hi); cam.lookAt(c); cam.near = Math.max(0.1, hi - 40); cam.far = hi + 90; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return hi;
}
