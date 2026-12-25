/** Small helpers shared by everything in 3D: seeded random numbers, smooth noise, and one tiling noise picture for the shaders. */
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, RepeatWrapping, UnsignedByteType } from 'three';

export const rnd = (seed: number) => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const h3 = (x: number, y: number, z: number) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const sm = (t: number) => t * t * (3 - 2 * t);
/** smooth 3D noise, 0..1 */
export const noise3 = (x: number, y: number, z: number) => {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z), L = (a: number, b: number, t: number) => a + (b - a) * t;
  return L(L(L(h3(X, Y, Z), h3(X + 1, Y, Z), u), L(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v), L(L(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), L(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w);
};
export const fbm3 = (x: number, y: number, z: number, o = 3) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); n += a; a *= 0.5; x *= 2.03; y *= 2.03; z *= 2.03; } return s / n; };

let tex: DataTexture | null = null;
/** 256² tiling noise. R soft clouds, G cells (0 in the middle of a cell), B fine grain, A fibres running along v. */
export function noiseTex() {
  if (tex) return tex; const N = 256, d = new Uint8Array(N * N * 4), r = rnd(7);
  const grid = (f: number, fy = f) => { const g = new Float32Array(f * fy); for (let i = 0; i < g.length; i++) g[i] = r(); return (u: number, v: number) => { const x = u * f, y = v * fy, X = Math.floor(x), Y = Math.floor(y), a = sm(x - X), b = sm(y - Y), at = (i: number, j: number) => g[((j % fy) + fy) % fy * f + ((i % f) + f) % f]; return (at(X, Y) * (1 - a) + at(X + 1, Y) * a) * (1 - b) + (at(X, Y + 1) * (1 - a) + at(X + 1, Y + 1) * a) * b; }; };
  const o = [grid(5), grid(11), grid(23), grid(47)], fin = [grid(90), grid(128)], fib = [grid(64, 6), grid(128, 14), grid(30, 5)], C = 13, px: number[] = [], py: number[] = [];
  for (let i = 0; i < C * C; i++) { px.push((i % C + 0.12 + r() * 0.76) / C); py.push((Math.floor(i / C) + 0.12 + r() * 0.76) / C); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = (y * N + x) * 4, cx = Math.floor(u * C), cy = Math.floor(v * C); let m = 9;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const gx = cx + a, gy = cy + b, k = ((gy + C) % C) * C + (gx + C) % C, dx = px[k] + Math.floor(gx / C) - u, dy = py[k] + Math.floor(gy / C) - v; m = Math.min(m, dx * dx + dy * dy); }
    d[i] = 255 * (o[0](u, v) * 0.46 + o[1](u, v) * 0.28 + o[2](u, v) * 0.17 + o[3](u, v) * 0.09); d[i + 1] = 255 * Math.min(1, Math.sqrt(m) * C * 1.05); d[i + 2] = 255 * (fin[0](u, v) * 0.55 + fin[1](u, v) * 0.45); d[i + 3] = 255 * (fib[0](u, v) * 0.45 + fib[1](u, v) * 0.33 + fib[2](u, v) * 0.22);
  }
  tex = new DataTexture(d, N, N, RGBAFormat, UnsignedByteType); tex.wrapS = tex.wrapT = RepeatWrapping; tex.magFilter = LinearFilter; tex.minFilter = LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true; return tex;
}
