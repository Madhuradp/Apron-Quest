/** Takes card pictures of finished dishes with the game's own 3D engine. Used by photo.ts. ?paint=0 in the address gives the realistic look */
import * as T from 'three';
import { brush } from '../src/three/brush';
import { aimRoom, frame, light, load, makeRenderer } from '../src/three/stage';
import { Lens, focusOn } from '../src/three/lens';
import { backdrop, build } from '../src/three/sets';
import { COLD, dish3 } from '../src/three/dish3b';
import { Puffs } from '../src/three/liquid';
import { freshLook } from '../src/core/types';
const q = new URLSearchParams(location.search), N = +(q.get('n') ?? 640), W = window as any;
brush.on = q.get('paint') !== '0'; const ready = load(), cv = document.createElement('canvas'); let R: T.WebGLRenderer, lens: Lens;
W.shoot = async (id: string, steam = COLD.test(id) ? 0 : 0.42) => { await ready; if (!R) { R = makeRenderer(cv, { keep: true }); R.setPixelRatio(1); R.setSize(N * 2, N * 2); lens = new Lens(R); document.body.append(cv); cv.style.width = '320px'; } const S = new T.Scene(); light(S, R, 7, { map: 2048 } as any); backdrop(S); const d = dish3(id, freshLook()); S.add(build(d.place, '#2446a6'), d.g); if (steam > 0) { const f = new Puffs(12); f.settle(6 + (id.length % 7) * 1.3, steam, 1.6, d.plane + 0.2); S.add(f.mesh); } const cam = new T.PerspectiveCamera(24, 1), tall = d.box[1] > 3, k = tall ? 1 : 0.84; frame(cam, 1, [d.box[0] * k, d.box[1], d.box[2] * k], Math.min(d.pitch, tall ? 24 : 34), [d.at[0], d.at[1] + (tall ? 0.15 : 0.05), d.at[2]], d.yaw); aimRoom(cam, 1); const F = focusOn(cam, [d.box[0] * k, d.box[1], d.box[2] * k], d.at), o = { rings: 4 }; for (let i = 0; i < 2; i++) lens.shoot(S, cam, cv.width, cv.height, F, 0, o); const out = cv.toDataURL('image/png'); S.traverse((m) => { const k2 = m as T.Mesh; if (k2.isMesh) k2.geometry?.dispose(); }); return out; };
ready.then(() => { W.done = 1; });
