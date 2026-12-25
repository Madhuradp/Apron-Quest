/**
 * The painter. It turns the 3D food into something that looks drawn by hand and coloured with gouache:
 * light falls in soft steps instead of a smooth fade, shadows are warm and lilac but never grey, shine is a few clean dabs of cream,
 * thin brown lines follow the edges, and a brush filter lays the colour down in strokes that follow the shape of the food.
 * Everything here is our own drawing style. The photographic look (three/lens.ts, FILM) stays one switch away.
 */
import * as T from 'three';
import { gl } from '../play/gl';

/** painted food is on unless the player asked for photographs. Set before the first renderer is made */
export const brush = { get on() { return gl.painted; }, set on(v: boolean) { gl.painted = v; } };

/** steps of light, dabs of shine and the leaves outside the window */
const LIGHT = /* glsl */ `
/*aqbrush*/
float aqStep( float x ) { return 0.60 * smoothstep( 0.015, 0.17, x ) + 0.40 * smoothstep( 0.40, 0.66, x ); }
vec3 aqDab( vec3 s, float metal ) { float l = max( s.r, max( s.g, s.b ) ); vec3 d = vec3( 1.0, 0.965, 0.87 ) * ( smoothstep( 0.55, 1.05, l ) * 1.9 + smoothstep( 0.2, 0.5, l ) * 0.05 ); return mix( d, s, metal ); }
vec3 aqSheen( vec3 s, float metal, float rough ) { float l = max( s.r, max( s.g, s.b ) ), k = smoothstep( 0.40, 0.16, rough ); return mix( s * mix( 0.30, 0.4, k ) + vec3( 1.0, 0.97, 0.89 ) * smoothstep( 0.30, 0.44, l ) * 1.35 * k, s, metal ); }
float aqLeaves( vec3 c, float t ) {
	vec2 p = c.xy * 9.0; float a = t * 0.35; p += 0.16 * vec2( sin( a + p.y * 0.7 ), sin( a * 0.83 + p.x * 0.6 + 1.7 ) );
	float n = sin( p.x * 1.9 + sin( p.y * 1.3 + 0.6 ) * 1.4 ) * sin( p.y * 2.1 + sin( p.x * 1.1 ) * 1.6 ) + 0.55 * sin( p.x * 4.3 - p.y * 1.7 + sin( p.y * 3.1 ) ) * sin( p.y * 4.7 + p.x * 1.2 );
	return smoothstep( - 0.62, 0.05, n );
}
`;
let done = false;
export function patch() {
  if (done || !brush.on) return; done = true; const C = T.ShaderChunk as any;
  C.lights_physical_pars_fragment = LIGHT + C.lights_physical_pars_fragment
    .replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance', 'float dotNL = aqStep( saturate( dot( geometryNormal, directLight.direction ) ) );\n\tvec3 irradiance')
    .replace('reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;', 'reflectedLight.directSpecular += aqDab( irradiance * specularBRDF * material.multiScatteringCompensation * 0.32, material.metalness );')
    .replace('clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );', 'clearcoatSpecularDirect += aqDab( ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material ) * 0.32, 0.0 );');
  C.lights_physical_pars_fragment = C.lights_physical_pars_fragment
    .replace('clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );', 'clearcoatSpecularIndirect += aqSheen( clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness ), 0.0, material.clearcoatRoughness );')
    .replace('reflectedLight.indirectSpecular += indirectSpecular;', 'reflectedLight.indirectSpecular += aqSheen( indirectSpecular, material.metalness, material.roughness );');
  // the sun: its shadows get a soft but definite edge, and the tree outside moves in them
  C.lights_fragment_begin = C.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \], directionalLightShadow\.shadowMapSize, directionalLightShadow\.shadowIntensity,([^;]*?)\) : 1\.0;/, `if ( directLight.visible && receiveShadow ) { float aqS = getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, 1.0,$1); aqS = smoothstep( 0.18, 0.78, aqS ); float aqL = aqLeaves( vDirectionalShadowCoord[ i ].xyz, directionalLightShadow.shadowIntensity - 1.0 ); directLight.color *= mix( vec3( 0.0 ), mix( vec3( 0.74, 0.76, 0.86 ), vec3( 1.0 ), aqL ), aqS ); }`);
}

/** colours like poster paint: clean, warm, no black. Light goes to cream, darkness to deep brown */
export const GOUACHE = /* glsl */ `
vec3 aqFilm( vec3 c ) {
	const vec3 W = vec3( 0.2126, 0.7152, 0.0722 ); c = max( c, vec3( 0.0 ) ) * 0.335;
	// how bright: partly by eye, mostly by the strongest colour, so a red sauce does not glow like a lamp
	float y = max( mix( dot( c, W ), max( c.r, max( c.g, c.b ) ), 0.65 ), 1e-5 ), t = pow( y, 0.80 ), q = t / pow( 1.0 + t * t * t * t * t, 0.2 ); vec3 k = c * ( q / y ); k = mix( vec3( dot( k, W ) ), k, 1.10 ); k = clamp( k / max( 1.0, max( k.r, max( k.g, k.b ) ) ), 0.0, 1.0 );
	// light leans to yellow and shade to red, the way painters mix it
	float L = dot( k, W ), r = max( k.r, 1e-3 ), rg = ( k.r - k.g ) / r, li = smoothstep( 0.06, 0.40, L ), wm = clamp( ( k.r - k.b ) / r, 0.0, 1.0 ) * smoothstep( 0.12, 0.42, rg ) * smoothstep( 0.92, 0.70, rg );
	k.g *= 1.0 + wm * ( 0.22 * li - 0.05 * smoothstep( 0.12, 0.02, L ) ); k.b *= 1.0 - wm * 0.10 * li;
	float mx = max( k.r, max( k.g, max( k.b, 1e-3 ) ) ), g = sqrt( mx ); g = mix( g, g * g * ( 3.0 - 2.0 * g ), 0.35 ); return mix( vec3( 0.022, 0.009, 0.010 ), vec3( 1.0, 0.985, 0.945 ), k * ( g * g / mx ) );
}`;

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const HEAD = /* glsl */ `precision highp float; varying vec2 vUv; uniform vec2 uPx;`;
/** which way each part of the picture runs: the strokes will follow it */
const FLOW = HEAD + /* glsl */ `
uniform sampler2D tC; vec3 g( float x, float y ) { return texture2D( tC, vUv + vec2( x, y ) * uPx ).rgb; }
void main() { vec3 u = ( - g( - 1.0, - 1.0 ) - 2.0 * g( - 1.0, 0.0 ) - g( - 1.0, 1.0 ) + g( 1.0, - 1.0 ) + 2.0 * g( 1.0, 0.0 ) + g( 1.0, 1.0 ) ) / 4.0, v = ( - g( - 1.0, - 1.0 ) - 2.0 * g( 0.0, - 1.0 ) - g( 1.0, - 1.0 ) + g( - 1.0, 1.0 ) + 2.0 * g( 0.0, 1.0 ) + g( 1.0, 1.0 ) ) / 4.0; gl_FragColor = vec4( dot( u, u ), dot( v, v ), dot( u, v ), 1.0 ); }`;
const EASE = HEAD + /* glsl */ `
uniform sampler2D tC; uniform vec2 uDir;
void main() { vec4 s = vec4( 0.0 ); float w = 0.0; for ( int i = - 4; i <= 4; i ++ ) { float k = exp( - float( i * i ) * 0.12 ); s += texture2D( tC, vUv + uDir * float( i ) * 1.4 ) * k; w += k; } gl_FragColor = s / w; }`;
/** colour in strokes, ink on the edges, paper underneath. Samples come in pairs, one on each side, which halves the sums. N = how many rings of samples */
const PAINT = HEAD + /* glsl */ `
uniform sampler2D tC, tF; uniform highp sampler2D tD; uniform vec4 uPr; uniform float uR, uInk;
float zOf( vec2 uv ) { return uPr.w / ( texture2D( tD, uv ).x * 2.0 - 1.0 + uPr.z ); }
float h21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h21( i ), h21( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h21( i + vec2( 0.0, 1.0 ) ), h21( i + vec2( 1.0 ) ), f.x ), f.y ); }
#define PUT( k, K, w ) { float a1 = w * g; m[ k ] += vec4( c1 * a1, a1 ); s2[ k ] += q1 * a1; m[ K ] += vec4( c2 * a1, a1 ); s2[ K ] += q2 * a1; }
void main() {
  vec3 T = texture2D( tF, vUv ).xyz, c = texture2D( tC, vUv ).rgb; float E = T.x, G = T.y, F = T.z;
  if ( E + G > 0.00004 ) {
    float D = sqrt( max( 0.0, ( E - G ) * ( E - G ) + 4.0 * F * F ) ), l1 = 0.5 * ( E + G + D ), l2 = 0.5 * ( E + G - D ); vec2 d = vec2( l1 - E, - F ); d = length( d ) > 1e-6 ? normalize( d ) : vec2( 0.0, 1.0 ); float A = l1 + l2 > 1e-6 ? ( l1 - l2 ) / ( l1 + l2 ) : 0.0;
    float a = uR * clamp( 1.0 + A * 0.9, 0.4, 1.9 ), b = uR * clamp( 1.0 / ( 1.0 + A * 0.9 ), 0.4, 1.0 ); mat2 S = mat2( d.x / a, - d.y / b, d.y / a, d.x / b );
    vec4 m[ 8 ]; vec3 s2[ 8 ]; for ( int k = 0; k < 8; k ++ ) { m[ k ] = vec4( c, 1.0 ) * 0.125; s2[ k ] = c * c * 0.125; } float q = uR * 1.55 / float( N );
    for ( int j = 0; j <= N; j ++ ) for ( int i = - N; i <= N; i ++ ) {
      if ( j == 0 && i <= 0 ) continue; vec2 o = vec2( float( i ), float( j ) ) * q, v = S * o; float r2 = dot( v, v ); if ( r2 > 1.0 ) continue;
      vec3 c1 = texture2D( tC, vUv + o * uPx ).rgb, c2 = texture2D( tC, vUv - o * uPx ).rgb, q1 = c1 * c1, q2 = c2 * c2; const float zt = 0.33, et = 0.84; vec2 p = v * 2.0; vec4 u, w;
      float xx = zt - et * p.x * p.x, yy = zt - et * p.y * p.y; u = max( vec4( p.y + xx, - p.x + yy, - p.y + xx, p.x + yy ), 0.0 ); u *= u; p = 0.70710678 * vec2( p.x - p.y, p.x + p.y ); xx = zt - et * p.x * p.x; yy = zt - et * p.y * p.y; w = max( vec4( p.y + xx, - p.x + yy, - p.y + xx, p.x + yy ), 0.0 ); w *= w;
      float g = exp( - 3.1 * r2 ) / max( dot( u, vec4( 1.0 ) ) + dot( w, vec4( 1.0 ) ), 1e-4 );
      PUT( 0, 4, u.x ) PUT( 1, 5, w.x ) PUT( 2, 6, u.y ) PUT( 3, 7, w.y ) PUT( 4, 0, u.z ) PUT( 5, 1, w.z ) PUT( 6, 2, u.w ) PUT( 7, 3, w.w )
    }
    vec4 o = vec4( 0.0 ); for ( int k = 0; k < 8; k ++ ) { float W = max( m[ k ].w, 1e-5 ); vec3 e = m[ k ].rgb / W, s = abs( s2[ k ] / W - e * e ); float w = 900.0 * ( s.r + s.g + s.b ); w *= w; w = 1.0 / ( 1.0 + w * w ); o += vec4( e * w, w ); } if ( o.w > 1e-6 ) c = o.rgb / o.w;
  }
  // ink, only on the far side of an edge, and less of it on tiny things
  float ink = 0.0; if ( uInk > 0.0 ) { float z0 = zOf( vUv ); vec2 e = uPx * uInk, D4[ 4 ]; D4[ 0 ] = vec2( e.x, 0.0 ); D4[ 1 ] = vec2( - e.x, 0.0 ); D4[ 2 ] = vec2( 0.0, e.y ); D4[ 3 ] = vec2( 0.0, - e.y );
    for ( int k = 0; k < 4; k ++ ) { float d = ( z0 - zOf( vUv + D4[ k ] ) ) / z0; if ( d > 0.0035 ) ink = max( ink, smoothstep( 0.0035, 0.012, d ) * mix( 0.30, 1.0, smoothstep( 0.002, 0.006, ( z0 - zOf( vUv + D4[ k ] * 5.0 ) ) / z0 ) ) ); } ink *= 0.60 + 0.40 * vn( vUv / uPx * 0.045 ); }
  float y = dot( c, vec3( 0.299, 0.587, 0.114 ) ); vec3 line = mix( vec3( 0.20, 0.075, 0.055 ), c * c * vec3( 0.62, 0.42, 0.40 ), 0.55 ); c = mix( c, line, ink * 0.62 );
  // paint is never perfectly even, and paper has a tooth
  float dab = vn( vUv / uPx * 0.035 + 3.0 ) - 0.5, tooth = vn( vUv / uPx * 0.55 ) - 0.5; c *= 1.0 + dab * 0.05 + tooth * 0.035 * ( 1.0 - y * 0.5 ); gl_FragColor = vec4( c, 1.0 );
}`;
export const passes = () => { const mk = (f: string, u: Record<string, T.IUniform>, defines = {}) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: { uPx: { value: new T.Vector2() }, tC: { value: null }, ...u }, defines, depthTest: false, depthWrite: false, toneMapped: false });
  return { flow: mk(FLOW, {}), ease: mk(EASE, { uDir: { value: new T.Vector2() } }), paint: mk(PAINT, { tF: { value: null }, tD: { value: null }, uPr: { value: new T.Vector4() }, uR: { value: 6 }, uInk: { value: 1.2 } }, { N: 4 }) }; };
