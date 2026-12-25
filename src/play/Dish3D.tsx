/** A finished dish on the table. Drag to turn the plate and look at it from every side. */
import { useRef } from 'preact/hooks';
import * as T from 'three';
import { freshLook, Look } from '../core/types';
import { getSave } from '../core/store';
import { fabric } from '../art/fabrics';
import { COLD, dish3, dishPlace } from '../three/dish3b';
import { Puffs } from '../three/liquid';
import { play } from '../core/sound';
import { clamp } from '../core/util';
import { Scene3, Stage3 } from './Scene3';
import type { View } from './Scene';
/** these are served cold. Everything else steams */
export function Dish3D({ id, look, name, onShot, near = 1 }: { id: string; look?: Look; name: string; onShot?: (url: string) => void; /** below 1 the camera moves closer */ near?: number }) {
  const st = useRef({ turn: 0, v: 0, held: false, idle: 0, hop: 0, at: 0, moved: 0 }).current, still = getSave().set.calm;
  const make = (S: Stage3) => { const d = dish3(id, look ?? freshLook()), p = new T.Group(), fog = COLD.test(id) ? null : new Puffs(12); p.add(d.g); S.root.add(p); S.look([d.box[0] * 1.02 * near, d.box[1] * near, d.box[2] * near], d.pitch, d.at, d.yaw); if (fog) { fog.mesh.position.y = 0; S.root.add(fog.mesh); } let n = 0; return (v: View) => { st.idle += v.dt; if (!st.held) { st.turn += st.v * v.dt; st.v *= Math.exp(-v.dt * 2.2); } p.rotation.y = st.turn + (still || st.idle < 1.2 ? 0 : Math.sin((st.idle - 1.2) * 0.32) * 0.16); /* a tap makes it wobble and breathe out a puff of steam */ if (st.hop > 0.002) { st.at += v.dt; st.hop *= Math.exp(-v.dt * 3.4); const q = Math.sin(st.at * 19) * st.hop * 0.055; p.scale.set(1 - q * 0.55, 1 + q, 1 - q * 0.55); } else p.scale.setScalar(1); fog?.step(v.t, v.dt, clamp((look && look.burn > 0.5 ? 0.62 : 0.4) + st.hop * 0.6), Math.min(1.7, d.box[0] * 0.2), d.plane + 0.2); if (onShot && ++n === 40) onShot(S.shot(420)); }; };
  return <Scene3 place={dishPlace(id)} cloth={fabric(getSave().outfit.apron).main} make={make} label={`${name}, ready to eat. Drag to turn the plate.`} cursor="grab" down={() => { st.held = true; st.v = 0; st.moved = 0; }} move={(p) => { if (st.held) { st.moved += Math.abs(p.dx) + Math.abs(p.dy); const k = p.dx / 330; st.turn += k; st.v = st.v * 0.6 + k * 60 * 0.4; st.idle = 0; } }} up={() => { st.held = false; if (st.moved < 14 && !still) { st.hop = 1; st.at = 0; play('set', 0.55, 0.12); } }} />;
}
