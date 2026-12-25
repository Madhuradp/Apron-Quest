/**
 * The camera. It takes the raw light of a scene and turns it into a photograph: soft shade where things touch,
 * a lens that is only sharp on the food, and the same film as our kitchen pictures.
 * On weak phones it steps aside and the scene is drawn straight to the screen with the film curve only.
 */
import * as T from 'three';
import { GOUACHE, brush, passes } from './brush';
import { EXPOSURE, FILM } from './stage';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const COMMON = /* glsl */ `
precision highp float; varying vec2 vUv; uniform highp sampler2D tD; uniform vec4 uPr; uniform vec2 uPx;
float zOf( vec2 uv ) { return - uPr.w / ( texture2D( tD, uv ).x * 2.0 - 1.0 + uPr.z ); }
vec3 at( vec2 uv ) { float z = zOf( uv ); return vec3( ( uv * 2.0 - 1.0 ) * uPr.xy * - z, z ); }
float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }`;
/** how much each point is closed in by what is around it */
const SHADE = COMMON + /* glsl */ `
uniform float uR; uniform float uK;
void main() {
  if ( texture2D( tD, vUv ).x > 0.99995 ) { gl_FragColor = vec4( 1.0, 1.0, 0.0, 1.0 ); return; }
  vec3 p = at( vUv ), a = at( vUv + vec2( uPx.x, 0.0 ) ) - p, b = p - at( vUv - vec2( uPx.x, 0.0 ) ), c = at( vUv + vec2( 0.0, uPx.y ) ) - p, d = p - at( vUv - vec2( 0.0, uPx.y ) );
  vec3 n = normalize( cross( abs( a.z ) < abs( b.z ) ? a : b, abs( c.z ) < abs( d.z ) ? c : d ) ); float s = 0.0, r = uR * uK / - p.z, ph = ign( gl_FragCoord.xy ) * 6.2831853;
  for ( int i = 0; i < 11; i ++ ) { float t = ( float( i ) + 0.6 ) / 11.0, g = t * 6.2831853 * 4.0 + ph; vec2 o = vec2( cos( g ), sin( g ) * uPx.y / uPx.x ) * r * t * uPx.x; vec3 v = at( vUv + o ) - p; float vv = dot( v, v ), vn = dot( v, n ) - 0.012 * - p.z * 0.08, f = max( uR * uR - vv, 0.0 ) / ( uR * uR ); s += f * f * f * max( vn / ( vv * 0.55 + 0.02 ), 0.0 ); }
  gl_FragColor = vec4( clamp( 1.0 - s * uR * 5.2 / 11.0, 0.0, 1.0 ), 0.0, 0.0, 1.0 );
}`;
const SOFT = COMMON + /* glsl */ `
uniform sampler2D tA; uniform vec2 uDir;
void main() { float z = zOf( vUv ), s = 0.0, w = 0.0; for ( int i = - 3; i <= 3; i ++ ) { vec2 q = vUv + uDir * float( i ); float k = exp( - float( i * i ) * 0.14 ) * exp( - abs( zOf( q ) - z ) * 5.0 ); s += texture2D( tA, q ).r * k; w += k; } gl_FragColor = vec4( s / max( w, 1e-4 ), 0.0, 0.0, 1.0 ); }`;
const DEVELOP = () => COMMON + (brush.on ? GOUACHE : FILM) + /* glsl */ `
uniform sampler2D tC, tA; uniform vec3 uFocus; uniform float uBlur, uShade, uExp, uT; uniform vec2 uFull;
float coc( float z ) { return clamp( max( ( - z - uFocus.y ) / uFocus.z, ( uFocus.x + z ) / uFocus.z * 1.1 ), 0.0, 1.0 ); }
void main() {
  float z = zOf( vUv ), k = coc( z ); vec4 c0 = texture2D( tC, vUv ); vec3 c = c0.rgb; float A = texture2D( tA, vUv ).r;
  #ifdef BLUR
  if ( k > 0.03 ) { float R = k * uBlur, ph = ign( gl_FragCoord.xy ) * 6.2831853, w = 1.0; vec3 s = c; for ( int i = 0; i < 18; i ++ ) { float t = sqrt( ( float( i ) + 0.7 ) / 18.0 ), g = float( i ) * 2.3999632 + ph; vec2 q = vUv + vec2( cos( g ), sin( g ) ) * t * R / uFull; float kq = coc( zOf( q ) ); float e = smoothstep( t * R - 1.5, t * R + 0.5, kq * uBlur ); vec3 v = min( texture2D( tC, q ).rgb, vec3( 14.0 ) ); s += v * e; w += e; } c = s / w; }
  #endif
  float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ), a = mix( 1.0, A, uShade * ( 1.0 - 0.45 * smoothstep( 0.5, 2.2, l ) ) );
  vec3 al = clamp( c / max( max( c.r, max( c.g, c.b ) ), 0.35 ), 0.0, 1.0 ); vec3 mA = 2.0404 * al - 0.3324, mB = - 4.7951 * al + 0.6417, mC = 2.7552 * al + 0.6903; c *= max( vec3( a ), ( ( a * mA + mB ) * a + mC ) * a );
  c = aqFilm( c * uExp ); c = mix( c * 12.92, 1.055 * pow( max( c, vec3( 0.0 ) ), vec3( 0.41666 ) ) - 0.055, step( vec3( 0.0031308 ), c ) ); c += ( ign( gl_FragCoord.xy + uT * 61.0 ) - 0.5 ) * 0.014; gl_FragColor = vec4( c, 1.0 );
}`;

export interface Focus { /** sharp between these two distances */ near: number; far: number; /** how quickly it gets soft */ fall: number }
export class Lens {
  private c: T.WebGLRenderTarget | null = null; private a: T.WebGLRenderTarget | null = null; private b: T.WebGLRenderTarget | null = null; private q: T.Mesh; private s = new T.Scene(); private cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); private m: Record<'shade' | 'soft' | 'develop', T.ShaderMaterial>; ok: boolean;
  constructor(private r: T.WebGLRenderer) {
    const mk = (f: string, u: Record<string, T.IUniform>, defines = {}) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: { tD: { value: null }, uPr: { value: new T.Vector4() }, uPx: { value: new T.Vector2() }, ...u }, defines, depthTest: false, depthWrite: false, toneMapped: false });
    this.m = { shade: mk(SHADE, { uR: { value: 1 }, uK: { value: 1 } }), soft: mk(SOFT, { tA: { value: null }, uDir: { value: new T.Vector2() } }), develop: mk(DEVELOP(), { tC: { value: null }, tA: { value: null }, uFocus: { value: new T.Vector3(0, 99, 9) }, uBlur: { value: 8 }, uShade: { value: 0.9 }, uExp: { value: EXPOSURE }, uT: { value: 0 }, uFull: { value: new T.Vector2() } }, { BLUR: '' }) };
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2), this.m.develop); this.q.frustumCulled = false; this.s.add(this.q); const g = r.getContext() as WebGL2RenderingContext; this.ok = !!g.getExtension('EXT_color_buffer_float') || !!g.getExtension('EXT_color_buffer_half_float');
  }
  private fit(w: number, h: number, samples: number) {
    if (this.c && this.c.width === w && this.c.height === h && this.c.samples === samples) return; this.free();
    const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false } as const, d = new T.DepthTexture(w, h, T.UnsignedIntType); this.c = new T.WebGLRenderTarget(w, h, { ...o, type: T.HalfFloatType, samples, depthTexture: d, stencilBuffer: false }); const hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1); this.a = new T.WebGLRenderTarget(hw, hh, { ...o, format: T.RedFormat, depthBuffer: false }); this.b = new T.WebGLRenderTarget(hw, hh, { ...o, format: T.RedFormat, depthBuffer: false });
  }
  /** what the painter needs: the developed picture, and two small ones for the direction of the strokes */
  private p: ReturnType<typeof passes> | null = null; private d: T.WebGLRenderTarget | null = null; private e: T.WebGLRenderTarget | null = null; private f: T.WebGLRenderTarget | null = null;
  private easel(w: number, h: number) { this.p ??= passes(); if (this.d && this.d.width === w && this.d.height === h) return; this.d?.dispose(); this.e?.dispose(); this.f?.dispose(); const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false } as const, hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1); this.d = new T.WebGLRenderTarget(w, h, o); this.e = new T.WebGLRenderTarget(hw, hh, { ...o, type: T.HalfFloatType }); this.f = new T.WebGLRenderTarget(hw, hh, { ...o, type: T.HalfFloatType }); }
  private rings(n: number) { const m = this.p!.paint; if (m.defines.N !== n) { m.defines.N = n; m.needsUpdate = true; } }
  free() { this.c?.depthTexture?.dispose(); this.c?.dispose(); this.a?.dispose(); this.b?.dispose(); this.d?.dispose(); this.e?.dispose(); this.f?.dispose(); this.c = this.a = this.b = this.d = this.e = this.f = null; }
  private pass(m: T.ShaderMaterial, to: T.WebGLRenderTarget | null) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.cam); }
  private blurry(b: boolean) { const m = this.m.develop; if (('BLUR' in m.defines) !== b) { if (b) m.defines.BLUR = ''; else delete m.defines.BLUR; m.needsUpdate = true; } }
  /** lets the graphics chip get ready in the background, so the first picture of a scene does not freeze the page */
  prepare(scene: T.Scene, cam: T.PerspectiveCamera, w: number, h: number, o: { samples: number; blur: number; rings?: number }): Promise<unknown> { const { r, m } = this; this.fit(w, h, o.samples); this.blurry(o.blur > 0); r.setRenderTarget(this.c); const all: Promise<unknown>[] = [r.compileAsync(scene, cam)], todo: [T.Material, T.WebGLRenderTarget | null][] = [[m.shade, this.a], [m.soft, this.b]]; if (brush.on) { this.easel(w, h); this.rings(o.rings ?? 4); const p = this.p!; todo.push([m.develop, this.d], [p.flow, this.e], [p.ease, this.f], [p.paint, null]); } else todo.push([m.develop, null]); for (const [k, to] of todo) { this.q.material = k; r.setRenderTarget(to); all.push(r.compileAsync(this.s, this.cam)); } r.setRenderTarget(null); return Promise.all(all); }
  /** w and h in real pixels. blur = lens blur radius in pixels at its strongest */
  shoot(scene: T.Scene, cam: T.PerspectiveCamera, w: number, h: number, f: Focus, t: number, o: { blur?: number; shade?: number; samples?: number; reach?: number; stroke?: number; ink?: number; /** how finely the brush looks around itself, 2 to 4 */ rings?: number } = {}) {
    const { r, m } = this; this.fit(w, h, o.samples ?? 4); r.setRenderTarget(this.c); r.clear(); r.render(scene, cam); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const P = cam.projectionMatrix.elements, D = this.c!.depthTexture, hw = this.a!.width, hh = this.a!.height;
    for (const k of ['shade', 'soft', 'develop'] as const) { m[k].uniforms.tD.value = D; m[k].uniforms.uPr.value.set(1 / P[0], 1 / P[5], P[10], P[14]); m[k].uniforms.uPx.value.set(1 / hw, 1 / hh); }
    m.shade.uniforms.uR.value = o.reach ?? 1.15; m.shade.uniforms.uK.value = (hh * 0.5) / Math.tan((cam.fov * Math.PI) / 360); this.pass(m.shade, this.a); m.soft.uniforms.tA.value = this.a!.texture; m.soft.uniforms.uDir.value.set(1 / hw, 0); this.pass(m.soft, this.b); m.soft.uniforms.tA.value = this.b!.texture; m.soft.uniforms.uDir.value.set(0, 1 / hh); this.pass(m.soft, this.a);
    const u = m.develop.uniforms; u.tC.value = this.c!.texture; u.tA.value = this.a!.texture; u.uFull.value.set(w, h); u.uFocus.value.set(f.near, f.far, f.fall); this.blurry((o.blur ?? h * 0.012) > 0); u.uBlur.value = o.blur ?? h * 0.012; u.uShade.value = o.shade ?? 0.9; u.uExp.value = r.toneMappingExposure; u.uT.value = t % 7;
    if (!brush.on) this.pass(m.develop, null); else { this.easel(w, h); this.rings(o.rings ?? 4); const p = this.p!, ew = this.e!.width, eh = this.e!.height; this.pass(m.develop, this.d); p.flow.uniforms.tC.value = this.d!.texture; p.flow.uniforms.uPx.value.set(1 / ew, 1 / eh); this.pass(p.flow, this.e); p.ease.uniforms.tC.value = this.e!.texture; p.ease.uniforms.uDir.value.set(1 / ew, 0); this.pass(p.ease, this.f); p.ease.uniforms.tC.value = this.f!.texture; p.ease.uniforms.uDir.value.set(0, 1 / eh); this.pass(p.ease, this.e);
      const v = p.paint.uniforms; v.tC.value = this.d!.texture; v.tF.value = this.e!.texture; v.tD.value = D; v.uPr.value.set(1 / P[0], 1 / P[5], P[10], P[14]); v.uPx.value.set(1 / w, 1 / h); v.uR.value = o.stroke ?? Math.max(2.5, h * 0.0062); v.uInk.value = o.ink ?? Math.max(0.8, h * 0.00115); this.pass(p.paint, null); }
    r.shadowMap.autoUpdate = sh;
  }
}
const seen = new T.Vector3();
/** the range of distances between the nearest and farthest corner of what the camera frames */
export function focusOn(cam: T.PerspectiveCamera, box: [number, number, number], at: [number, number, number]): Focus { let near = 1e9, far = 0; for (let k = 0; k < 8; k++) { seen.set(at[0] + (k & 1 ? 1 : -1) * box[0] * 0.42, at[1] + (k & 2 ? 1 : -1) * box[1] * 0.5, at[2] + (k & 4 ? 1 : -1) * box[2] * 0.42).applyMatrix4(cam.matrixWorldInverse); near = Math.min(near, -seen.z); far = Math.max(far, -seen.z); } return { near: near + 0.2, far: far - 0.2, fall: Math.max(3.5, (far - near) * 0.9) }; }
