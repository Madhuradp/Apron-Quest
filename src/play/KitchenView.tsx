/** The little kitchen on every step card: your cook walks to the sink, the board, the stove or the oven, wherever the next step happens. */
import { useMemo, useRef } from 'preact/hooks';
import { boot, useDoll } from '../art/Doll';
import { MascotFlat } from '../art/mascot';
import type { Recipe, Step } from '../core/types';
import { getSave } from '../core/store';
import type { Fit } from '../three/doll3';
import { can3D } from './gl';
import { Gear, Spot, WHERE, gearOf, spotOf } from './kitchen';

type K3 = import('../three/kitchen3').Kitchen3; let room: { key: string; k: K3 } | null = null, mod: typeof import('../three/kitchen3') | null = null; const open = async () => { const d = await boot(); mod ??= await import('../three/kitchen3'); return d; };
export function Kitchen({ r, steps, pos, outfit }: { r: Recipe; steps: Step[]; pos: number; outfit: Fit }) {
  const gear = useMemo(() => gearOf(steps), [r.id]), to = spotOf(steps[pos]), from = pos > 0 ? spotOf(steps[pos - 1]) : null; return can3D() ? <Room {...{ gear, from, to, outfit }} k={r.id} n={pos} /> : <Flat {...{ gear, from, to, outfit }} />;
}
function Room({ gear, from, to, outfit, k, n }: { gear: Gear[]; from: Spot | null; to: Spot; outfit: Fit; k: string; n: number }) {
  const kit = useRef<K3 | null>(null), calm = getSave().set.calm, { cv, on } = useDoll(() => { const key = [k, gear.join(), outfit.mascot, outfit.apron, outfit.hat, outfit.extra].join('|'); if (room?.key !== key) room = { key, k: new mod!.Kitchen3(gear, outfit, from ?? to) }; const q = (kit.current = room.k); q.camX = null; q.was = 0; return { g: q.g, step: (t, dt) => q.step(t, dt), box: [10.4, 6.3, 1], at: [0, 2.95, 0] }; }, [k, n], [to], () => kit.current?.go(from, to, calm), 22, open);
  return <div class={`kitch ${on ? 'on' : ''}`}><canvas ref={cv} role="img" aria-label={`Your cook goes to work ${WHERE[to]}.`} /></div>;
}
const FX: Record<Spot, number> = { fridge: 7, sink: 23, board: 39, mix: 54, stove: 72, oven: 72, table: 91 };
/** for phones without 3D: the same row of furniture, drawn flat */
function Flat({ gear, to, outfit }: { gear: Gear[]; from: Spot | null; to: Spot; outfit: Fit }) {
  const on = (s: Spot) => (s === to ? 'k now' : 'k'), has = (g: Gear) => gear.includes(g);
  return <div class="kitch flat" role="img" aria-label={`Your cook goes to work ${WHERE[to]}.`}><svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMax slice"><rect width="400" height="150" fill="#f0d9a6" /><rect y="58" width="400" height="34" fill="#f7f1e2" /><rect y="132" width="400" height="18" fill="#c98f52" /><rect x="52" y="90" width="286" height="44" fill="#4a7dbf" /><rect x="50" y="86" width="290" height="7" rx="2" fill="#d9a767" />
    <g class={on('fridge')}><rect x="8" y="26" width="40" height="108" rx="6" fill="#eef2ea" stroke="#2b3a5a" stroke-width="2" /><path d="M8 66h40M41 40v16M41 76v24" stroke="#8fa39a" stroke-width="3" /></g><rect x="70" y="16" width="46" height="34" rx="3" fill="#a9dcf2" stroke="#fffaf0" stroke-width="5" />
    <g class={on('sink')}><rect x="70" y="88" width="46" height="14" rx="4" fill="#dfe5e8" stroke="#2b3a5a" stroke-width="2" /><path d="M93 88V72q0-8 8-8t8 8" fill="none" stroke="#8d99a3" stroke-width="5" stroke-linecap="round" />{to === 'sink' && <path d="M109 73v14" stroke="#7fc6e6" stroke-width="4" stroke-linecap="round" />}</g>
    <g class={on('board')}><rect x="134" y="82" width="42" height="6" rx="2" fill="#8a5a34" stroke="#2b3a5a" stroke-width="1.6" />{has('pin') && <rect x="138" y="75" width="34" height="7" rx="3.5" fill="#e2b77e" stroke="#2b3a5a" stroke-width="1.4" />}{has('board') && <path d="M146 80l22-5-3 6z" fill="#cfd6da" stroke="#2b3a5a" stroke-width="1.2" />}</g>
    <g class={on('mix')}>{has('blender') && <><path d="M197 62h18l-3 20h-12z" fill="#e6f3f3" stroke="#2b3a5a" stroke-width="1.8" /><rect x="198" y="80" width="16" height="8" rx="2" fill="#e8452c" stroke="#2b3a5a" stroke-width="1.6" /></>}<path d="M220 72h32q-2 15-16 15t-16-15z" fill="#fffaf0" stroke="#2446a6" stroke-width="2.4" />{has('whisk') && <path d="M240 74l12-20" stroke="#9aa5ad" stroke-width="4" stroke-linecap="round" />}</g>
    <g class={on('stove')}><rect x="264" y="82" width="54" height="6" rx="2" fill="#1d1e24" /><path d="M272 66h26v14h-26z" fill="#2f57bd" stroke="#1d2450" stroke-width="2" /><path d="M298 71h14" stroke="#1d2450" stroke-width="4" stroke-linecap="round" /></g><g class={on('oven')}><rect x="266" y="96" width="50" height="34" rx="4" fill="#eef0ea" stroke="#2b3a5a" stroke-width="2" /><rect x="273" y="104" width="36" height="18" rx="2" fill={has('oven') ? '#f09a3c' : '#3a2c22'} /></g>
    <g class={on('table')}><rect x="344" y="92" width="52" height="6" rx="2" fill="#7a4a2a" /><path d="M349 98v36M391 98v36" stroke="#7a4a2a" stroke-width="5" /><ellipse cx="366" cy="90" rx="13" ry="3.4" fill="#fffaf0" stroke="#2b3a5a" stroke-width="1.6" /></g></svg><div class="walker" style={{ left: `${Math.max(9, FX[to] - 9)}%` }}><MascotFlat outfit={outfit} mood="happy" act={to === 'stove' || to === 'mix' ? 'stir' : 'idle'} size={86} /></div></div>;
}
