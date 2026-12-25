/** The 3D view you cook in. Same units and touch events as the flat Scene (1000 units across), so the game rules do not care which one is showing. */
import { useEffect, useRef, useState } from 'preact/hooks';
import * as T from 'three';
import type { Ctx } from '../art/paint';
import { Focus, Lens, focusOn } from '../three/lens';
import { scatter } from '../three/bake3';
import { Hand3, loadHand } from '../three/hand3';
import { bowlOf, shellOf } from '../three/vessel3';
import { aimRoom, frame, light, load, makeRenderer, phone, quality, setQuality } from '../three/stage';
import { Place, backdrop, build } from '../three/sets';
import { brush } from '../three/brush';
import { getSave } from '../core/store';
import type { Pt, View } from './Scene';
import { busy, can3D, dbg, fail, gl } from './gl';
export { can3D };

export interface Stage3 { scene: T.Scene; cam: T.PerspectiveCamera; root: T.Group; sun: T.DirectionalLight; /** screen position (in the overlay's units) of a point on the table, h units above it */ at(x: number, y: number, h?: number): [number, number]; /** changes what the camera frames */ look(box: [number, number, number], pitch: number, at?: [number, number, number], yaw?: number): void; plane: number; r: T.WebGLRenderer; /** a square photo of what is on screen */ shot(size?: number): string; /** for shapes a flat touch plane cannot follow */ pick?: (ray: T.Ray) => [number, number] | null }
export interface Props3 { place: Place; /** visible box: width, height, depth */ box?: [number, number, number]; pitch?: number; yaw?: number; centre?: [number, number, number]; /** height of the surface you touch */ plane?: number; /** look from the side instead: touches land on an upright sheet, with y = 0 at this height */ wall?: number; make: (S: Stage3) => (v: View) => void; over?: (c: Ctx, v: View, S: Stage3) => void; down?: (p: Pt) => void; move?: (p: Pt) => void; up?: (p: Pt) => void; hover?: (p: Pt) => void; label: string; cloth?: string; cursor?: string; shade?: number; lamp?: { sun?: number; env?: number; fill?: number; from?: [number, number, number] } }

let shared: { cv: HTMLCanvasElement; r: T.WebGLRenderer; lens: Lens | null } | null = null;
/** one canvas and one graphics context for every scene; browsers only allow a few */
function share() {
  if (shared) return shared; const cv = document.createElement('canvas'), r = makeRenderer(cv); let lens: Lens | null = null; try { lens = new Lens(r); if (!lens.ok) lens = null; } catch { lens = null; }
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail(); }); return (shared = { cv, r, lens });
}
/** what the camera does at each quality. The painter looks around less on phones, where every sample counts */
const how = (h: number) => ({ samples: quality > 1 ? 4 : 2, blur: quality > 1 ? h * 0.011 : 0, rings: quality > 1 ? (phone() ? 3 : 4) : 2 });
let px = 0, was = ''; const slow = { n: 0, sum: 0, crawl: 0, stuck: 0 };

/** specks of dust that drift through the sunlight, the way they do in a real kitchen in the afternoon */
function motes(c: CanvasRenderingContext2D, W: number, H: number, t: number) { const n = Math.round(Math.min(20, 7 + (W * H) / 60000)); for (let i = 0; i < n; i++) { const a = i * 12.9898, h = (k: number) => { const v = Math.sin(a + k * 78.233) * 43758.5453; return v - Math.floor(v); }, sp = 0.4 + h(3) * 0.9, x = ((h(1) + t * 0.006 * sp + 0.02 * Math.sin(t * 0.35 * sp + i)) % 1.1) * W, y = ((h(2) + 1 + 0.03 * Math.sin(t * 0.5 * sp + i * 2) - t * 0.004 * sp) % 1) * H * 0.86, glow = Math.max(0, Math.sin(t * 0.42 * sp + i * 1.7)) ** 1.5 * (1 - 0.55 * (x / W)) * 0.55, r = 0.9 + h(4) * 1.9; if (glow < 0.02) continue; const g = c.createRadialGradient(x, y, 0, x, y, r * 2.6); g.addColorStop(0, `rgba(255,246,218,${glow})`); g.addColorStop(0.35, `rgba(255,240,200,${glow * 0.55})`); g.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.6, 0, 7); c.fill(); } }
let first: T.Scene | null = null;
/** While the player fetches the ingredients, the graphics chip gets to know the kitchen: tables, stove, bowls, a hand and some food. The first step then opens at once. */
export async function prime() {
  if (first || !can3D()) return; first = new T.Scene(); const S = first, rest = () => new Promise((ok) => setTimeout(ok, 60));
  try { await Promise.all([load(), loadHand()]); await rest(); const { r, lens } = share(), cam = new T.PerspectiveCamera(28, 0.8); light(S, r, 7); backdrop(S, 54, 'wood'); frame(cam, 0.8, [10, 1.6, 8], 50, [0, 0.4, 0], 0); aimRoom(cam, 0.8); for (const f of [() => build('wood'), () => build('board'), () => build('stove'), () => shellOf('pan'), () => shellOf('pot'), () => bowlOf('bowl'), () => bowlOf('bowl', 'glass'), () => scatter('onion', 6, () => [0, 1, 0]), () => scatter('parsley', 6, () => [0, 1, 0]), () => new Hand3().g]) { S.add(f()); await rest(); } await (lens && gl.want !== 'light' ? lens.prepare(S, cam, 64, 64, how(64)) : r.compileAsync(S, cam)); } catch { /* the first step prepares itself */ }
}

export function Scene3(p: Props3) {
  const box = useRef<HTMLDivElement>(null), top = useRef<HTMLCanvasElement>(null), api = useRef(p), [ready, setReady] = useState(false); api.current = p;
  useEffect(() => {
    const el = box.current!, ov = top.current!; let raf = 0, alive = true, stop = () => {};
    Promise.all([load(), loadHand().catch(() => null)]).then(() => {
      if (!alive) return; const { cv, r, lens } = share(), S = new T.Scene(), cam = new T.PerspectiveCamera(28, 1), root = new T.Group(), a = api.current; el.insertBefore(cv, ov); cv.className = 'gl'; S.add(root); const sun = light(S, r, a.shade ?? 7, a.lamp); if (a.place !== 'oven') { backdrop(S, a.pitch, a.place); root.add(build(a.place, a.cloth)); } else S.background = new T.Color('#140c08');
      const calm = getSave().set.calm, max = Math.min(2, window.devicePixelRatio || 1); if (was !== gl.want) { was = gl.want; px = was === 'light' ? Math.min(1, max) : max; setQuality(dbg()?.q ?? (!lens || was === 'light' ? 0 : was === 'auto' && phone() && ((navigator as any).deviceMemory ?? 4) < 4 ? 1 : 2)); } let W = 0, H = 0, view = { box: a.box ?? [10.2, 0.6, 9.4], pitch: a.pitch ?? 54, at: a.centre ?? [0, 0.2, 0.1], yaw: a.yaw ?? 0 } as { box: [number, number, number]; pitch: number; at: [number, number, number]; yaw: number }, cur = { ...view }, move = 0;
      let sharp: Focus = { near: 0, far: 99, fall: 9 }; const draw = (t = 0) => { if (lens && quality > 0) lens.shoot(S, cam, cv.width, cv.height, sharp, t, how(cv.height)); else { r.setRenderTarget(null); r.render(S, cam); } }; const place = () => { frame(cam, W / H, cur.box, cur.pitch, cur.at, cur.yaw); aimRoom(cam, W / H); sharp = focusOn(cam, cur.box, cur.at); }, dpr = () => dbg()?.px ?? px;
      const size = () => { const b = el.getBoundingClientRect(); W = Math.max(60, b.width); H = Math.max(60, b.height); r.setPixelRatio(dpr()); r.setSize(W, H, false); const d = Math.min(2, window.devicePixelRatio || 1); ov.width = Math.round(W * d); ov.height = Math.round(H * d); place(); }; const ro = new ResizeObserver(size); ro.observe(el); size();
      const v3 = new T.Vector3(), stage: Stage3 = { scene: S, cam, root, sun, r, plane: a.plane ?? 0, shot: (n = 420) => { try { draw(); const q = document.createElement('canvas'), m = Math.min(cv.width, cv.height); q.width = q.height = n; q.getContext('2d')!.drawImage(cv, (cv.width - m) / 2, (cv.height - m) / 2, m, m, 0, 0, n, n); return q.toDataURL('image/jpeg', 0.8); } catch { return ''; } }, at: (x, y, h = 0) => { (a.wall != null ? v3.set(x / 100, a.wall - y / 100, h / 100) : v3.set(x / 100, stage.plane + h / 100, y / 100)).project(cam); const s = Math.min(W, H) / 1000; return [(v3.x * W) / 2 / s, (-v3.y * H) / 2 / s]; }, look: (bx, pitch, at, yaw) => { view = { box: bx, pitch, at: at ?? view.at, yaw: yaw ?? 0 }; move = 1; } };
      if (dbg()) (dbg() as any).stage = stage; const step = a.make(stage), air = ['wood', 'cloth', 'dark', 'marble', 'board'].includes(a.place); let t0 = performance.now(), last = t0, c2 = ov.getContext('2d')!, used = false, go = false;
      // the pieces go on the table, the graphics chip prepares them in the background, and only then the first picture appears
      { const s = Math.min(W, H) / 1000, still = () => step({ w: W, h: H, s, hw: W / 2 / s, hh: H / 2 / s, t: 0, dt: 0 }); still(); const begin = () => { if (!alive || go) return; go = true; t0 = last = performance.now(); setReady(true); const D = dbg() as any; if (D) { D.r = r; D.p0 = r.info.programs?.length; D.k0 = r.info.programs?.map((q: any) => q.cacheKey); } }; setTimeout(() => { if (!alive) return; try { still(); } catch { /* the first real frame reports it */ } (lens && quality > 0 ? lens.prepare(S, cam, cv.width, cv.height, how(cv.height)) : r.compileAsync(S, cam)).then(begin, begin); }, 0); setTimeout(begin, 12000); }
      const mix = (k: number) => { const l = (x: number, y: number) => x + (y - x) * k; cur = { box: cur.box.map((x, i) => l(x, view.box[i])) as any, at: cur.at.map((x, i) => l(x, view.at[i])) as any, pitch: l(cur.pitch, view.pitch), yaw: l(cur.yaw, view.yaw) }; };
      const loop = (now: number) => {
        if (!alive) return; raf = requestAnimationFrame(loop); if (!go) return; const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; if (document.hidden) return;
        if (move > 0) { mix(Math.min(1, dt * 6)); move = Math.max(0, move - dt * 0.8); place(); }
        const s = Math.min(W, H) / 1000, hw = W / 2 / s, hh = H / 2 / s, v: View = { w: W, h: H, s, hw, hh, t: (now - t0) / 1000, dt };
        try { step(v); if (brush.on && !calm) sun.shadow.intensity = 1 + v.t; if (!(dbg() as any)?.hold) { draw(v.t); if (dbg()) (dbg() as any).n = ((dbg() as any).n ?? 0) + 1; } const dusty = brush.on && !calm && quality > 0 && air; if (api.current.over || dusty) { const d = ov.width / W; c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, ov.width, ov.height); if (dusty) { c2.setTransform(d, 0, 0, d, 0, 0); motes(c2, W, H, v.t); } if (api.current.over) { c2.setTransform(d * s, 0, 0, d * s, ov.width / 2, ov.height / 2); api.current.over(c2, v, stage); } used = true; } else if (used) { c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, ov.width, ov.height); used = false; } } catch (e) { alive = false; throw e; }
        // keep it smooth: fewer pixels when the frames get slow
        if (raw >= 0.25 && raw < 4 && !dbg() && gl.want !== 'best') { if (++slow.crawl > 3) { slow.crawl = 0; if (quality > 0) setQuality(0); else if (px > 0.6) { px = Math.max(0.6, px * 0.7); size(); } else if (++slow.stuck > 1) fail(); } } else slow.crawl = Math.max(0, slow.crawl - 0.1);
        if (raw < 0.25 && !dbg() && gl.want !== 'best') { slow.n++; slow.sum += raw; if (slow.n > 45) { const m = slow.sum / slow.n; slow.n = slow.sum = 0; if (m > 0.031 && quality > 0 && (px <= 1.3 || m > 0.05)) setQuality(quality - 1); else if (m > 0.031 && px > 0.8) { px = Math.max(0.8, px * 0.82); size(); } } }
      }; raf = requestAnimationFrame(loop);
      const ray = new T.Raycaster(), n2 = new T.Vector2(), pl = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3(); let lx = 0, ly = 0, lt = 0, on = -1;
      const pt = (e: PointerEvent): Pt => { const b = el.getBoundingClientRect(); n2.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(n2, cam); if (a.wall != null) { pl.normal.set(0, 0, 1); pl.constant = 0; } else { pl.normal.set(0, 1, 0); pl.constant = -stage.plane; } const own = stage.pick?.(ray.ray), h = ray.ray.intersectPlane(pl, hit), x = own ? own[0] : h ? hit.x * 100 : 0, y = own ? own[1] : h ? (a.wall != null ? (a.wall - hit.y) * 100 : hit.z * 100) : 0, now = performance.now(), d = Math.max(1, now - lt), first = lt === 0, dx = first ? 0 : x - lx, dy = first ? 0 : y - ly; lx = x; ly = y; lt = now; return { x, y, dx, dy, sp: first ? 0 : Math.hypot(dx, dy) / d }; };
      const dn = (e: PointerEvent) => { if (on !== -1) return; on = e.pointerId; try { el.setPointerCapture(on); } catch { /* synthetic pointers */ } lt = 0; api.current.down?.(pt(e)); e.preventDefault(); }, mv = (e: PointerEvent) => { if (e.pointerId === on) api.current.move?.(pt(e)); else if (on === -1) api.current.hover?.(pt(e)); }, up = (e: PointerEvent) => { if (e.pointerId !== on) return; const q = pt(e); on = -1; lt = 0; api.current.up?.(q); };
      el.addEventListener('pointerdown', dn); el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      stop = () => { ro.disconnect(); el.removeEventListener('pointerdown', dn); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); if (cv.parentNode === el) el.removeChild(cv); sun.shadow.map?.dispose(); lens?.free(); S.traverse((o) => { const m = o as T.Mesh; if (m.isMesh) m.geometry.dispose(); if ((m as any).isInstancedMesh) (m as any).dispose(); }); };
    }).catch(fail);
    busy.n++; return () => { busy.n--; alive = false; cancelAnimationFrame(raf); stop(); };
  }, []);
  return <div ref={box} class={`scene scene3 ${ready ? 'on' : ''}`} role="img" aria-label={p.label} style={p.cursor ? { cursor: p.cursor } : undefined}><canvas ref={top} class="hud3" /></div>;
}
