/** Kitchen sounds: short recordings (all CC0) with a few made-up ones as a stand-in until they have loaded.
    Which food makes which sound is decided in foodsound.ts. */
import map from '../assets/sound/map.json';
import { clamp } from './util';
const FILES = import.meta.glob('../assets/sound/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const file = (n: string) => FILES[`../assets/sound/${n}.mp3`], LOOPS = map.loops as unknown as Record<string, [number, number, number]>;
/** every single sound: which file it is in, where, how long, how loud. Sounds with a number at the end are takes of the same thing */
type Cut = [string, number, number, number]; const ONE: Record<string, Cut> = {}, TAKES: Record<string, string[]> = {};
for (const f of ['one', 'food'] as const) for (const [k, m] of Object.entries(map[f] as unknown as Record<string, [number, number, number]>)) { ONE[k] = [f, ...m]; (TAKES[k.replace(/\d+$/, '')] ??= []).push(k); }
let ac: AudioContext | null = null, master: GainNode, noise: AudioBuffer, vol = 0.7, room: ConvolverNode | null = null;
const bufs: Record<string, AudioBuffer> = {}, loops: Record<string, { g: GainNode; f: BiquadFilterNode; r: BiquadFilterNode; s: AudioBufferSourceNode; off?: ReturnType<typeof setTimeout> }> = {};
const todo = ['one', 'food', ...Object.keys(LOOPS)];
async function bytes(u: string): Promise<ArrayBuffer> { if (u.startsWith('data:')) { const b = atob(u.slice(u.indexOf(',') + 1)), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o.buffer; } const r = await fetch(u); if (!r.ok) throw new Error(u); return r.arrayBuffer(); }
function boot() {
  if (ac) return ac; const C = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext; if (!C) return null;
  try { ac = new C() as AudioContext; } catch { return null; }
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 6; lim.connect(ac.destination); master = ac.createGain(); master.gain.value = vol; master.connect(lim);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // the echo of a small tiled kitchen
  try { const n = Math.floor(ac.sampleRate * 0.42), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.075)); } room = ac.createConvolver(); room.buffer = ir; const w = ac.createGain(); w.gain.value = 0.11; room.connect(w).connect(master); } catch { room = null; }
  // the small ones first, so the first tap already sounds right. Then the rest, a few at a time
  const tried: Record<string, number> = {}, next = async (): Promise<void> => {
    for (let n = todo.shift(); n; n = todo.shift()) { const u = file(n); if (!u) continue; try { const b = await bytes(u); bufs[n] = await new Promise<AudioBuffer>((ok, no) => { const p = ac!.decodeAudioData(b, ok, no) as any; p?.catch?.(no); }); } catch { tried[n] = (tried[n] ?? 0) + 1; if (tried[n] < 4) { todo.push(n); await new Promise((r) => setTimeout(r, 700 * tried[n])); } /* a weak connection: try again a little later */ } }
  };
  void next(); void next(); void next(); return ac;
}
/** something is needed now: fetch it before the others */
const want = (n: string) => { const i = todo.indexOf(n); if (i > 0) { todo.splice(i, 1); todo.unshift(n); } };
/** Browsers only allow sound after a tap. */
export function wake() { const c = boot(); if (c && c.state === 'suspended') c.resume().catch(() => {}); }
export function setVolume(v: number) { vol = v; if (ac) master.gain.setTargetAtTime(v, ac.currentTime, 0.05); }
const env = (g: GainNode, t: number, a: number, peak: number, d: number) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function tone(f: number, d: number, o: { type?: OscillatorType; v?: number; to?: number; at?: number; a?: number } = {}) { if (!ac) return; const t = ac.currentTime + (o.at ?? 0), s = ac.createOscillator(), g = ac.createGain(); s.type = o.type ?? 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d); env(g, t, o.a ?? 0.005, o.v ?? 0.25, d); s.connect(g).connect(master); s.start(t); s.stop(t + d + 0.1); }
function hiss(f: number, q: number, d: number, v: number, at = 0, type: BiquadFilterType = 'bandpass') { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; env(g, t, 0.004, v, d); s.connect(b).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + d + 0.1); }
/** a soft wooden bar being struck, for the little musical signals */
const bar = (f: number, at = 0, v = 0.16) => { tone(f, 0.42, { v, at }); tone(f * 3.93, 0.09, { v: v * 0.3, at }); };
const lastTake: Record<string, string> = {}, lastAt: Record<string, number> = {};
/** plays one recording, never the same take twice in a row. wob changes pitch and speed a little, so no two chops are the same */
export function play(n: string, v = 1, wob = 0.05, at = 0): boolean {
  if (vol <= 0 || !boot() || ac!.state !== 'running') return false; const all = TAKES[n]; if (!all) return false; const t0 = ac!.currentTime; if (!at) { if (t0 - (lastAt[n] ?? -1) < 0.065) return true; lastAt[n] = t0; } let k = all[Math.floor(Math.random() * all.length)]; if (all.length > 1 && k === lastTake[n]) k = all[(all.indexOf(k) + 1) % all.length]; lastTake[n] = k;
  const m = ONE[k], b = bufs[m[0]]; if (!b) return false; const t = ac!.currentTime + at, s = ac!.createBufferSource(), g = ac!.createGain(); s.buffer = b; s.playbackRate.value = 1 + (Math.random() - 0.5) * 2 * wob; g.gain.value = v * m[3] * (0.88 + Math.random() * 0.24); s.connect(g).connect(master); if (room) g.connect(room); s.start(t, Math.max(0, m[1] - 0.004), m[2] + 0.03); if (import.meta.env.DEV) (window as any).__aqs?.(k, v); return true;
}
export type Sfx = 'tap' | 'pop' | 'ding' | 'chop' | 'crack' | 'good' | 'great' | 'bad' | 'honk' | 'click' | 'thud' | 'whistle' | 'burn' | 'page' | 'win' | 'plop' | 'flip' | 'sear' | 'ignite' | 'latch' | 'clink' | 'bell' | 'stitch' | 'pound' | 'mash' | 'knead' | 'door' | 'tray' | 'sip' | 'scoop' | 'shell' | 'eggdrop' | 'lid';
/** small taps you can feel, on phones that can */
const BUZZ: Partial<Record<Sfx, number | number[]>> = { chop: 9, crack: 13, thud: 14, knock: 0, honk: 22, burn: [30, 40, 60], ding: 26, flip: 12, bad: 18, great: [12, 40, 12], win: [14, 50, 14, 50, 26], ignite: 10, latch: 12, pound: 14, mash: 9, knead: 6, door: 12 } as any; let buzz = true; export const setBuzz = (on: boolean) => { buzz = on; };
let last = '', when = 0;
export function sfx(n: Sfx) {
  if (buzz && BUZZ[n]) { try { navigator.vibrate?.(BUZZ[n]!); } catch { /* not a phone */ } }
  if (vol <= 0 || !boot() || ac!.state !== 'running') return; const now = ac!.currentTime; if (last === n && now - when < 0.035) return; last = n; when = now;
  switch (n) {
    case 'good': bar(659); bar(880, 0.1); return; case 'great': [659, 880, 1109, 1319].forEach((f, i) => bar(f, i * 0.075)); return; case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => bar(f, i * 0.12, 0.17)); play('bell', 0.3, 0, 0.7); return; case 'bad': bar(294, 0, 0.18); bar(233, 0.16, 0.18); return;
  }
  /** which recording, how loud, how much it varies. The food recordings are already balanced against each other, so they play at 1 */
  const V: Partial<Record<Sfx, [string, number, number]>> = { tap: ['tap', 0.55, 0.04], pop: ['pop', 0.6, 0.08], ding: ['ding', 0.7, 0], honk: ['honk', 0.7, 0.07], click: ['click', 0.6, 0.04], page: ['page', 0.6, 0.06], bell: ['bell', 0.6, 0], clink: ['clink', 0.6, 0.08], latch: ['latch', 0.8, 0.03], stitch: ['stitch', 0.6, 0.12], chop: ['soft', 1, 0.07], crack: ['egg', 1, 0.07], plop: ['wet', 1, 0.1], thud: ['pat', 1, 0.08], pound: ['pestle', 1, 0.06], mash: ['blob', 1, 0.14], knead: ['thump', 1, 0.1], lid: ['jar', 0.8, 0.05] }, [name, v, w] = V[n] ?? [n, 1, 0.05];
  if (play(name, v, w)) return;
  switch (n) { // the recordings are still on their way
    case 'click': hiss(2600, 3, 0.03, 0.25); break; case 'pop': tone(300, 0.09, { to: 720, v: 0.2 }); break; case 'plop': tone(420, 0.12, { to: 140, v: 0.25 }); break; case 'ding': tone(1568, 0.9, { v: 0.2 }); break; case 'crack': hiss(3600, 1.2, 0.04, 0.5); break; case 'thud': case 'knead': case 'mash': tone(110, 0.14, { to: 55, v: 0.5 }); break; case 'honk': tone(330, 0.2, { v: 0.2, type: 'sawtooth', to: 290 }); break; case 'burn': case 'sear': hiss(3400, 0.5, 0.6, 0.2); break; default: tone(520, 0.05, { v: 0.09, type: 'triangle' });
  }
}
export type Loop = 'powder' | 'fine' | 'grain' | 'dry' | 'water' | 'thick' | 'leaf' | 'shred' | 'sizzle' | 'deepfry' | 'boil' | 'simmer' | 'bloop' | 'seeds' | 'gas' | 'torch' | 'fan' | 'whisk' | 'stir' | 'batter' | 'mush' | 'smear' | 'brush' | 'rub' | 'roll' | 'blender' | 'grate' | 'sieve' | 'rinse' | 'panscrape' | 'tick';
/** keeps a sound going at a level from 0 to 1. rate: speed and pitch. dull: cut off above this many hertz. ring: the note of the vessel, 0 for none */
export function loop(n: Loop, v: number, o: { rate?: number; dull?: number; ring?: number } = {}) {
  if (!ac || ac.state !== 'running') return; v = clamp(v); const b = bufs[n];
  if (!loops[n]) { if (v <= 0.001) return; if (!b) { want(n); return; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), r = ac.createBiquadFilter(), g = ac.createGain(), [a, z] = LOOPS[n]; s.buffer = b; s.loop = true; s.loopStart = a; s.loopEnd = z; f.type = 'lowpass'; f.frequency.value = o.dull ?? 13000; r.type = 'peaking'; r.Q.value = 3.2; r.gain.value = 0; r.frequency.value = o.ring || 800; g.gain.value = 0; s.playbackRate.value = o.rate ?? 1; s.connect(f).connect(r).connect(g).connect(master); if (room) g.connect(room); s.start(0, a + Math.random() * (z - a)); loops[n] = { s, f, r, g }; }
  const l = loops[n], t = ac.currentTime, quick = v > 0 && l.g.gain.value < 0.001; l.g.gain.setTargetAtTime(v ** 1.2 * LOOPS[n][2], t, quick ? 0.03 : 0.07); if (import.meta.env.DEV && v > 0) (window as any).__aqs?.('~' + n, v);
  if (o.rate) l.s.playbackRate.setTargetAtTime(o.rate, t, 0.12); if (o.dull) l.f.frequency.setTargetAtTime(o.dull, t, 0.15); if (o.ring != null) { l.r.gain.setTargetAtTime(o.ring ? 9 : 0, t, 0.1); if (o.ring) l.r.frequency.setTargetAtTime(o.ring, t, 0.12); }
}
/** a sound that lasts only as long as a hand keeps moving */
export function stroke(n: Loop, v: number, o: { rate?: number; dull?: number } = {}) { loop(n, v, o); const l = loops[n]; if (!l) return; clearTimeout(l.off); l.off = setTimeout(() => { if (loops[n] === l) loop(n, 0); }, 110); }
export function hush() { for (const k of Object.keys(loops)) { const l = loops[k]; clearTimeout(l.off); l.g.gain.setTargetAtTime(0, ac!.currentTime, 0.05); setTimeout(() => { try { l.s.stop(); } catch { /* already stopped */ } }, 400); delete loops[k]; } }

/** A sleepy little kitchen tune, off unless the player turns it on. */
let tune: ReturnType<typeof setInterval> | null = null;
export function music(on: boolean) {
  if (!on) { if (tune) clearInterval(tune); tune = null; return; } if (tune) return;
  const sc = [262, 294, 330, 392, 440, 523, 587, 659]; let i = 3, b = 0;
  tune = setInterval(() => { if (!ac || ac.state !== 'running' || document.hidden) return; b++; if (b % 8 === 1) tone([131, 98, 110, 147][Math.floor(b / 8) % 4], 1.8, { v: 0.06, a: 0.08 }); if (Math.random() < 0.62) { i = clamp(i + Math.floor(Math.random() * 5) - 2, 0, 7); tone(sc[i], 0.9, { v: 0.045, type: 'triangle', a: 0.01 }); } }, 340);
}
