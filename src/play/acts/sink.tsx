/** At the sink. Rinse: open the tap, swirl, tip the cloudy water out, and again until it stays clear. Drain: tip a hot pot into the colander. */
import { useMemo, useRef } from 'preact/hooks';
import { food, pieceSprite } from '../../art/foods';
import { Ctx, bowl, ell, fade, gloss, mix, paint, rr, shadow, stamp } from '../../art/paint';
import { mixing } from '../../core/foodsound';
import { badText, flaw } from '../../core/score';
import { hush, loop, sfx } from '../../core/sound';
import type { MixStep, Res } from '../../core/types';
import { amtKey, foodId } from '../../core/units';
import { TAU, clamp, rng } from '../../core/util';
import { loadHand } from '../../three/hand3';
import { Drain3, Wash3, holds } from '../../three/sink3';
import { Pt, Scene, View } from '../Scene';
import { Scene3, Stage3, can3D } from '../Scene3';
import { Flow } from '../flow';
import { Act, Batch, Gauge, Hold, Note, Vessel, cls, useAuto, useOnce, useTick } from '../kit';
import { drawVessel, newVessel } from '../vessel';

/** how often the water is changed */
const ROUNDS: Record<string, number> = { sushirice: 4, basmati: 3, toordal: 3, moongdal: 3, stickyrice: 3, poha: 2, quinoa: 2, lettuce: 2, paneer: 2, peas: 2 };
export function Rinse({ s, cx, done }: Act<MixStep>) {
  const fin = useOnce(done), id = s.bits?.[0] ?? (s.add?.[0] ? foodId(cx.ing(amtKey(s.add[0]))) : 'basmati'), N = s.rounds ?? ROUNDS[id] ?? 3, names = s.looks, learn = cx.learn; useTick(90);
  const st = useRef({ round: 0, phase: 'fill' as 'fill' | 'swirl' | 'pour' | 'back' | 'done', level: 0, cloud: 0, tap: 0, open: false, tilt: 0, want: 0, hold: false, sw: 0, p: 0, x: 0, y: 60, x0: 0, on: false, /** the finger came down to pour, not to swirl */ grab: false, idle: 9, spd: 0 }).current, flow = useMemo(() => new Flow(), []);
  const lastName = names[names.length - 1], clean = clamp(st.p + (st.phase === 'swirl' || st.phase === 'pour' ? Math.min(1, st.sw) / N : 0));
  const finish = () => {
    hush(); const p = st.p, fl: Res['flaws'] = [], look: any = {}, u = badText(s.bad, 'under', 'The extra starch turns the rice gluey.', `Keep changing the water until it is ${lastName.toLowerCase()}.`); if (p < 0.76) { fl.push(flaw(`Not mixed enough: ${s.t.toLowerCase()}`.replace('Not mixed enough', 'Not rinsed enough'), u[0], u[1], p < 0.44 ? 3 : 2)); look.lumpy = 0.6; }
    const k = p < 0.88 ? clamp(1 - (0.88 - p) * 1.35) * 100 : 100; fin({ pts: { k }, flaws: fl, look, good: !fl.length && k > 92 ? `${lastName}, just as it should be` : undefined });
  };
  useAuto(cx, (q) => { st.p = q > 0.5 ? 1 : 0.4; finish(); });
  const openTap = () => { if (st.phase === 'fill' && !st.open) { st.open = true; sfx('click'); } };
  const tick = (dt: number) => {
    st.idle += dt; st.spd *= 1 - Math.min(1, dt * 5); const round = st.round, dirt = 1 - (round / Math.max(1, N - 1)) * 0.93; // every change of water leaves less behind
    st.tap += ((st.open ? 1 : 0) - st.tap) * Math.min(1, dt * 8); loop('water', st.tap > 0.05 ? st.tap * 0.8 : 0, { ring: 420 * 3.2 ** st.level });
    if (st.open) { st.level = Math.min(1, st.level + dt / 1.7); if (st.level >= 1) { st.open = false; sfx('click'); st.phase = 'swirl'; st.sw = 0; } }
    if (st.phase === 'swirl') { st.cloud += (clamp(st.sw * 1.05) * dirt - st.cloud) * Math.min(1, dt * 2.4); if (st.sw >= 1) { st.phase = 'pour'; st.grab = false; } }
    if (st.phase === 'pour') { st.cloud += (dirt - st.cloud) * Math.min(1, dt * 2.4); if (st.hold) st.want = Math.min(1, st.want + dt * 0.9); else if (!st.on || !st.grab) st.want = Math.max(0, st.want - dt * 2); } if (st.phase === 'back') { st.want = 0; if (st.tilt < 0.06) { st.level = 0; st.cloud = 0; st.phase = st.round >= N ? 'done' : 'fill'; if (st.phase === 'done') sfx('good'); } }
    st.tilt += (st.want - st.tilt) * Math.min(1, dt * 7); const can = holds(st.tilt), out = st.phase === 'pour' && st.level > can + 0.004; if (out) st.level = Math.max(can, st.level - dt * 0.95); loop('thick', 0); loop('rinse', out ? 0.9 : 0);
    if (st.phase === 'pour' && st.level < 0.05) { st.p = clamp(st.p + Math.min(1, st.sw) / N); st.round++; st.phase = 'back'; }
    flow.step(dt, [], { x: st.x, y: st.y, on: st.on && st.phase === 'swirl' }, { R: 330, wet: st.level });
  };
  const make = (S: Stage3) => { let w: Wash3 | null = null; loadHand().then(() => { w = new Wash3(id); w.lever = S.root.getObjectByName('lever') ?? null; S.root.add(w.g); }); S.plane = 1; return (v: View) => { if (cx.auto == null) tick(v.dt); w?.step(v.t, v.dt, { level: st.level, cloud: st.cloud, tap: st.tap, tilt: st.tilt, x: st.x, y: st.y, dx: flow.vx, dy: flow.vy, on: st.on && st.phase === 'swirl', seen: st.idle < 0.7 && st.phase === 'swirl', turn: flow.turn, w: flow.w }); }; };
  /** the same sink, painted flat, for phones that cannot show 3D */
  const draw = (c: Ctx, v: View) => {
    if (cx.auto == null) tick(v.dt); const R = Math.min(330, v.hw - 60, v.hh - 60), rq = rng(6); paint(c, () => rr(c, -R * 1.42, -R * 1.25, R * 2.84, R * 2.6, 60), '#b9c2c8', { box: [-R * 1.42, -R * 1.25, R * 2.84, R * 2.6], line: 6, dir: 0 }); c.fillStyle = 'rgba(40,50,60,.18)'; rr(c, -R * 1.32, -R * 1.15, R * 2.64, R * 2.4, 50); c.fill();
    if (st.tilt > 0.1 && st.level > 0.03) { c.fillStyle = fade(mix('#e2f1f3', '#efe9d8', st.cloud), 0.85); ell(c, -R * 1.02, R * 0.3, R * 0.26, R * 0.5); c.fill(); } c.save(); c.translate(-st.tilt * 40, 0); c.rotate(-st.tilt * 0.16); c.scale(1 - st.tilt * 0.12, 1); bowl(c, R, '#cfe2ea', '#eef6f8'); c.save(); ell(c, 0, 0, R * 0.9); c.clip(); c.rotate(flow.turn); for (let i = 0; i < 190; i++) { const a = rq() * TAU, d = Math.sqrt(rq()) * R * 0.72; stamp(c, pieceSprite(id, 0, i % 4), Math.cos(a) * d, Math.sin(a) * d, Math.max(30, food(id).s * 0.9), rq() * 6); } c.rotate(-flow.turn);
    if (st.level > 0.02) { c.fillStyle = fade(mix('#cfe9f2', '#f3efe0', st.cloud), 0.25 + st.cloud * 0.6); ell(c, 0, 0, R * (0.55 + 0.35 * st.level)); c.fill(); gloss(c, -R * 0.3, -R * 0.4, R * 0.3, R * 0.1, -0.5, 0.7); } c.restore(); c.restore();
    if (st.tap > 0.05) { c.fillStyle = 'rgba(214,240,250,.9)'; rr(c, -13, -R * 1.1, 26, R * 0.75, 12); c.fill(); for (let i = 0; i < 3; i++) { ell(c, 0, -R * 0.34, 24 + ((v.t * 90 + i * 30) % 90), 12 + ((v.t * 45 + i * 15) % 45)); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 5; c.stroke(); } } shadow(c, 0, -R * 1.16, 60, 30, 0.3); paint(c, () => rr(c, -34, -R * 1.5, 68, R * 0.42, 26), '#aeb7be', { box: [-34, -R * 1.5, 68, R * 0.42], line: 5 });
    if (st.on && st.phase === 'swirl') { c.save(); c.translate(st.x, st.y); for (let i = 0; i < 4; i++) paint(c, () => rr(c, -62 + i * 32, -84 - (i === 1 || i === 2 ? 16 : 0), 28, 96, 14), '#e8b48c', { box: [-62 + i * 32, -100, 28, 110], line: 4, strokes: 2 }); c.restore(); }
  };
  const leafy = food(id).p === 'leaf', w = N - st.round, state = names[Math.min(names.length - 1, Math.floor(clean * 0.999 * names.length))];
  const hint = st.phase === 'fill' ? (st.open ? 'The bowl is filling up.' : st.round === 0 ? 'Turn on the tap to fill the bowl.' : `Fresh water, please. ${w === 1 ? 'One more time.' : `${w} more times.`}`) : st.phase === 'swirl' ? (st.sw < 0.05 ? (leafy ? 'Swirl the leaves about with your hand.' : 'Swirl the grains with your hand.') : st.cloud > 0.5 ? 'See how cloudy it gets. Keep swirling.' : 'Keep swirling.') : st.phase === 'pour' ? (st.tilt > 0.25 && st.level > 0.05 ? 'Out it goes. Hold everything else back with your hand.' : `${st.cloud > 0.45 ? 'That water is cloudy.' : 'Nearly clear.'} Pour it away: drag the bowl to the left.`) : st.phase === 'back' ? 'Good. The water is gone.' : `${lastName}. Back to the counter.`;
  const touch = { label: `${s.t}. ${hint}`, down: (p: Pt) => { st.on = st.grab = true; st.x = p.x; st.y = p.y; st.x0 = p.x; st.idle = 0; if (st.phase === 'fill') openTap(); }, up: () => { st.on = false; }, move: (p: Pt) => { st.x = clamp(p.x, -300, 300); st.y = clamp(p.y, -260, 260); st.idle = 0; if (st.phase === 'pour') { if (st.grab) st.want = Math.max(st.want, clamp((st.x0 - p.x) / 300)); if (p.x > st.x0) st.x0 = p.x; return; } if (st.phase !== 'swirl') { st.x0 = p.x; return; } st.x0 = p.x; const L = Math.min(200, Math.hypot(p.dx, p.dy)); st.spd = st.spd * 0.86 + p.sp * 1000 * 0.14; st.sw += L / 3400; mixing('rinse', 'water', 'bowl', clean, st.spd / 1650, id); } };
  return <div class="act">{can3D() ? <Scene3 place="sink" make={make} box={[11.6, 4.6, 9.4]} pitch={51} centre={[0, 1.7, -0.5]} {...touch} /> : <Scene bg="wood" draw={draw} {...touch} />}
    <div class="ctl"><Note tone={st.phase === 'done' ? 'good' : ''}>{st.p > 0.05 && st.phase !== 'done' && learn ? <><b>{state}.</b> {hint}</> : hint}</Note>
      {learn && <Gauge v={clean / 1.12} zone={[0.88 / 1.12, 1]} label="Rinsing" />}
      <div class="row">{st.phase === 'fill' ? <button type="button" class="btn grow go tapbtn" disabled={st.open} onClick={openTap}>{st.open ? 'Filling' : 'Turn on the tap'}</button> : st.phase === 'pour' || st.phase === 'back' ? <Hold on={(d) => { st.hold = d; }} class="grow pourbtn">Hold to pour it away</Hold> : null}{(st.phase === 'done' || (st.round > 0 && st.phase === 'fill' && !st.open)) && <button type="button" class={cls('btn grow', st.phase === 'done' && 'go')} onClick={finish}>{st.phase === 'done' ? 'Back to the counter' : 'That is clean enough'}</button>}</div></div></div>;
}

/** the last thing that happens to a pot of pasta, rice or greens: over to the sink with it */
export function Drain({ kind, batches, c, done }: { kind: Vessel['kind']; batches: Batch[]; c: string; done: () => void }) {
  const st = useRef({ tilt: 0, want: 0, left: 1, hold: false, on: false, x0: 0, end: 0, ok: false }).current, V = useMemo(() => { const v = newVessel(kind); v.batches = batches; return v; }, []); useTick(120);
  const tick = (dt: number) => { if (st.hold) st.want = Math.min(1, st.want + dt * 0.85); else if (!st.on) st.want = Math.max(0, st.want - dt * 1.6); if (st.left <= 0.01) st.want = Math.max(0, Math.min(st.want, 1 - st.end * 1.6)); st.tilt += (st.want - st.tilt) * Math.min(1, dt * 6); const run = st.tilt > 0.42 && st.left > 0; if (run) st.left = Math.max(0, st.left - dt * 0.62 * (0.5 + st.tilt)); loop('water', run ? 0.95 : 0, { ring: 500 }); if (st.left <= 0.01) { st.end += dt; if (st.end > 1.7 && !st.ok) { st.ok = true; loop('water', 0); done(); } } };
  const make = (S: Stage3) => { let d: Drain3 | null = null; loadHand().then(() => { d = new Drain3(kind, batches, c); S.root.add(d.g); }); S.plane = 2; return (v: View) => { tick(v.dt); d?.step(v.t, v.dt, st.tilt, st.left); }; };
  const draw = (q: Ctx, v: View) => { tick(v.dt); const R = Math.min(300, v.hw - 40, v.hh - 60); paint(q, () => rr(q, -R * 1.5, -R * 1.2, R * 3, R * 2.4, 60), '#b9c2c8', { box: [-R * 1.5, -R * 1.2, R * 3, R * 2.4], line: 6, dir: 0 }); q.save(); q.scale(0.62, 0.62); if (st.left < 0.7) { drawVessel(q, V, v.t, {}); } else bowl(q, 330, '#c9d0d6', '#e4e8ea'); q.restore(); if (st.tilt > 0.42 && st.left > 0) { q.fillStyle = fade(c, 0.7); rr(q, 20, -R * 1.2, 70, R * 1.2, 30); q.fill(); } };
  const touch = { label: 'Tip the pot into the colander', down: (p: Pt) => { st.on = true; st.x0 = p.x; }, move: (p: Pt) => { st.want = Math.max(st.want, clamp((st.x0 - p.x) / 320)); }, up: () => { st.on = false; } };
  return <div class="act">{can3D() ? <Scene3 place="sink" make={make} box={[13, 6, 9.4]} pitch={44} centre={[0.6, 2.4, -0.4]} {...touch} /> : <Scene bg="wood" draw={draw} {...touch} />}
    <div class="ctl"><Note tone={st.left <= 0.01 ? 'good' : ''}>{st.left <= 0.01 ? 'All drained. Back to the stove.' : st.tilt > 0.4 ? 'Mind the steam.' : 'Take the pot to the sink and tip it into the colander. Drag it to the left.'}</Note>{st.left > 0.01 && <Hold on={(d) => { st.hold = d; }} class="drainbtn go">Hold to tip it out</Hold>}</div></div>;
}
