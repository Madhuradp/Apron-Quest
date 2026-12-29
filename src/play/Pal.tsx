/** The pet that keeps you company. It sits at the edge of the counter, notices things and answers questions. It never gives instructions and never changes your score. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Pet } from '../art/Doll';
import { SenseIcon } from '../art/SenseIcon';
import { sfx } from '../core/sound';
import { getSave, update, useSave } from '../core/store';
import type { Recipe, Res, Step } from '../core/types';
import { degC } from '../core/units';
import { avg, cx as cls, mins, range } from '../core/util';
import { ANY, FRIEND, Happening, PETS, PetInfo, SENSE, SIGNS, Sense, dishesWith, pet, petOpen } from '../data/pets';
import { goodDish, goodIn } from '../data/health';
import { Note, notesFor, notesOf } from '../data/senses';
import type { PetAct } from '../three/pet3';
import type { Cx, Mood } from './kit';

const pick = <X,>(l: X[]) => l[Math.floor(Math.random() * l.length)], reading = (t: string) => Math.min(8.5, 2.4 + t.split(' ').length * 0.34);
/** the apron its scarf is cut from, once you have cooked a few dishes together */
export const scarfOf = (id: string) => { const s = getSave(); return dishesWith(s, id) >= FRIEND ? s.outfit.apron : ''; };

/** Asked before every dish: who comes along today? */
export function ChoosePal({ r, done }: { r: Recipe; done: (id: string) => void }) {
  const s = useSave(), open = PETS.filter((p) => petOpen(s, p)), last = open.find((p) => p.id === s.pal) ?? open[0], [on, setOn] = useState(last.id), [hop, setHop] = useState(''), P = pet(on)!, hello = useMemo(() => pick(P.hello), [on]);
  /** which pet has the most to say about this dish */
  const best = useMemo(() => { const n: Record<string, number> = {}; for (const l of [...Object.values(notesOf(r.id).steps), notesOf(r.id).end]) for (const x of l) n[x.s] = (n[x.s] ?? 0) + 1; if (r.cats.includes('healthy')) return 'hedgehog'; const w: Record<string, number> = { s: 1, l: 0.95, f: 1.25, h: 1.7, t: 2.1, g: 0 }; return [...open].filter((p) => p.id !== 'owl').sort((a, b) => (n[b.best] ?? 0) * w[b.best] - (n[a.best] ?? 0) * w[a.best])[0]?.id; }, []);
  const take = (p: PetInfo) => { sfx('pop'); setOn(p.id); setHop(p.id); setTimeout(() => setHop((h) => (h === p.id ? '' : h)), 1300); };
  return <div class="pals"><h2>Who keeps you company?</h2><p>Pets do not teach. They tell you what they smell, see, feel and hear while you cook, and why the food is good for you. Each one has a small talent.</p>
    <div class="palgrid">{PETS.map((p) => { const ok = petOpen(s, p), n = dishesWith(s, p.id); return <button key={p.id} type="button" class={cls('palcard', on === p.id && 'on', !ok && 'shut')} aria-pressed={on === p.id} aria-disabled={!ok} onClick={() => (ok ? take(p) : sfx('bad'))}>{ok && best === p.id && <i class="fits">Good for this dish</i>}<Pet id={p.id} mood={on === p.id ? 'happy' : 'calm'} act={hop === p.id ? 'cheer' : 'sit'} still={on !== p.id} scarf={scarfOf(p.id)} class="palpic" /><b>{p.name}</b><span>{ok ? p.notices : p.how}</span>{ok && n > 0 && <em>{n} {n === 1 ? 'dish' : 'dishes'} together</em>}</button>; })}</div>
    <div class="palfoot"><p class="palsaid" aria-live="polite"><b>{P.name}:</b> {hello} <span>{P.can}.</span></p><div class="row"><button type="button" class="btn" onClick={() => { sfx('tap'); done(''); }}>Just me today</button><button type="button" class="btn go grow" data-first onClick={() => { sfx('good'); done(on); }}>Cook with {P.name}</button></div></div></div>;
}

/** what a pet remembers during one cooking session */
export interface Memory { said: Set<string>; nap: boolean; used: number; owl: boolean }
export const freshMemory = (): Memory => ({ said: new Set(), nap: false, used: 0, owl: false });
interface Bubble { t: string; s?: Sense; n: number; card?: [string, string, string, string] }

export function Pal({ id, r, step, phase, cx, mem, res, left = 0 }: { id: string; r: Recipe; step: Step | null; phase: string; cx: Cx; mem: Memory; res?: Res | null; /** steps still to go */ left?: number }) {
  const P = pet(id)!, notes = useMemo(() => (step ? notesFor(r, step) : []), [step]), [say, setSay] = useState<Bubble | null>(null), [menu, setMenu] = useState(false), [nap, setNap] = useState(mem.nap), [act, setAct] = useState<PetAct>('sit'), [mood, setMood] = useState<Mood>('calm'), [talk, setTalk] = useState(false), box = useRef<HTMLDivElement>(null);
  const b = useRef({ t: 0, next: 0, until: 0, own: 0, n: 0, hit: {} as Record<string, boolean>, acts: 0 }).current, cooking = phase === 'play' && !!step && (step.a === 'stove' || step.a === 'griddle' || step.a === 'oven'), scene = phase === 'play' || phase === 'gather';
  const timers = useRef<number[]>([]), after = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); };
  const speak = (t: string, s?: Sense, o: { act?: PetAct; mood?: Mood; card?: Bubble['card']; secs?: number } = {}) => { const n = ++b.n, secs = o.secs ?? reading(t); b.until = b.t + secs; b.next = b.t + secs + 4 + Math.random() * 4; mem.said.add(t); setSay({ t, s, n, card: o.card }); setTalk(true); setAct(o.act ?? (s === 's' ? 'sniff' : 'sit')); setMood(o.mood ?? (s ? 'happy' : 'calm')); after(() => { if (b.n === n) setTalk(false); }, Math.min(2600, secs * 520)); after(() => { if (b.n === n) { setSay(null); setAct('sit'); setMood('calm'); } }, secs * 1000); };
  /** a note in this pet's own voice */
  const tell = (n: Note) => speak(n.s === P.best && Math.random() < 0.45 ? `${pick(P.open)} ${n.t}` : n.t, n.s);
  const next = () => { const own = notes.filter((n) => !mem.said.has(n.t)); return own.find((n) => n.s === P.best && (P.best === 'g' || notes.indexOf(n) < 4)) ?? own[0]; };
  const react = (h: Happening) => { const L = cx.live, g = L.goal, mine = P.say[h]; if ((h === 'near' || h === 'ready') && g) { const all = SIGNS[g][h], best = all.filter((x) => x[0] === P.best); if (!mine || Math.random() < 0.7) { const [s, t] = pick(best.length ? best : all); return speak(t, s, { mood: h === 'ready' ? 'wow' : 'happy', act: h === 'ready' ? 'cheer' : undefined }); } } speak(pick(mine ?? ANY[h]), undefined, { act: h === 'burn' ? 'hide' : h === 'ready' ? 'cheer' : 'sit', mood: h === 'burn' ? 'shock' : h === 'over' || h === 'catch' || h === 'foam' || h === 'smoke' ? 'worried' : h === 'ready' ? 'wow' : 'happy', secs: h === 'burn' ? 5 : undefined }); };
  /** once for each step: what just happened in the pan */
  const watch = () => { const L = cx.live, H = b.hit, once = (k: string, c: unknown) => { if (c && !H[k]) { H[k] = true; return true; } return false; }, d = L.d ?? 0, lo = L.lo ?? 1, hi = L.hi ?? 1;
    if (once('burn', (L.burn ?? 0) > 0.16)) return 'burn'; if (once('foam', (L.foam ?? 0) > 0.5)) return 'foam'; if (!L.go) { if (once('smoke', L.dry && !L.fierce && (L.T ?? 0) > 226)) return 'smoke'; if (once('boil', (L.boil ?? 0) > 0.55)) return 'boil'; return null; }
    if (once('over', d > hi * 1.12)) return 'over'; if (once('ready', d >= lo * 0.95 && d <= hi * 1.08)) return 'ready'; if (once('near', d >= lo * 0.72 && d < lo * 0.95)) return 'near'; if (once('catch', (L.stick ?? 0) > 0.42)) return 'catch'; if (once('land', d > 0.02 && d < 0.3 && L.dry)) return L.cold ? 'cold' : 'land'; return null; };
  useEffect(() => { b.t = 0; b.own = 0; b.hit = {}; b.until = 0; b.next = phase === 'gather' ? 5 : phase === 'play' ? (cooking ? 6 : 3) : 0.5; setMenu(false); setSay(null);
    if (phase === 'brief' && step && !nap) { const n = next(); after(() => { if (mem.said.size === 0) speak(pick(P.hello), undefined, { mood: 'happy' }); else if (n) tell(n); }, 420); }
    if (phase === 'after' && res && !nap) { const p = Object.values(res.pts) as number[], q = p.length ? avg(p) : 100, bad = res.flaws.some((f) => f.sev > 1) || q < 55; after(() => speak(left === 0 ? pick(P.bye) : pick(bad ? P.bad : P.good), undefined, { act: bad ? 'sit' : 'cheer', mood: bad ? 'worried' : 'wow' }), 420); }
    return () => { timers.current.forEach(clearTimeout); timers.current = []; }; }, [phase, step]);
  useEffect(() => { if (!scene || nap) return; const i = setInterval(() => { b.t += 0.25; if (document.hidden) return; if (cooking && cx.live.go && !b.hit.go) { b.hit.go = true; b.next = Math.max(b.next, b.t + 4); } const h = cooking ? watch() : null; if (h && (b.t >= b.until - 1.2 || h === 'burn' || h === 'foam' || h === 'ready')) return react(h); if (b.t < b.until || b.t < b.next || menu || b.own >= (phase === 'gather' ? 2 : 4)) return; /* nothing smells of anything before it is in the pan */ if (cooking && !cx.live.go) return; const n = phase === 'gather' ? null : next(); b.own++; if (n) tell(n); else speak(pick(phase === 'gather' && b.own === 1 ? P.hello : P.idle)); }, 250); return () => clearInterval(i); }, [phase, step, nap, menu]);
  /* it stands on the edge of the picture, wherever that is on this screen */
  useEffect(() => { if (!scene) return; const el = box.current!, host = el.parentElement!; let ro: ResizeObserver | null = null; const put = () => { const q = host.querySelector('.scene, .shelf'); if (!q) return false; const h = host.getBoundingClientRect(), a = q.getBoundingClientRect(); el.style.left = `${Math.round(a.left - h.left)}px`; el.style.bottom = `${Math.round(h.bottom - a.bottom)}px`; if (!ro) { ro = new ResizeObserver(() => put()); ro.observe(q); ro.observe(host); } return true; }; put(); const i = setInterval(() => { if (put()) clearInterval(i); }, 120); return () => { clearInterval(i); ro?.disconnect(); }; }, [phase, step]);
  const ask = (s: Sense) => { sfx('tap'); setMenu(false); const all = notes.filter((n) => n.s === s), n = all.find((x) => !mem.said.has(x.t)) ?? all[Math.floor(Math.random() * all.length)]; if (n) return tell(n); const o = step as any, min = o?.mins; if (s === 't' && min) return speak(`At home this takes ${Array.isArray(min) ? range(min[0], min[1]) : mins(min)}.`, 't'); speak(s === 'g' ? goodDish(r.id) : s === 't' ? 'This one takes as long as your hands need.' : s === 'h' ? 'Quiet. Just the kitchen being a kitchen.' : s === 's' ? 'Nothing much to smell yet. It will come.' : s === 'l' ? 'It looks the way it should look right now.' : 'It feels just as it should.', s); };
  /** the talent of each pet, or null when there is nothing it could do right now */
  const L = cx.live, talent: (() => void) | null = id === 'pup' ? (phase === 'gather' && cx.fetch && mem.used < 1 ? () => { const n = cx.fetch!(); if (n) { mem.used++; speak(`I got it! ${n[0].toUpperCase()}${n.slice(1)}! It was on the shelf!`, undefined, { act: 'cheer', mood: 'wow' }); } else speak('Nothing left to fetch. You were quicker.'); } : null)
    : id === 'hedgehog' ? () => { const all = [goodDish(r.id), ...goodIn(r, undefined, 9).map((g) => g.t)].filter(Boolean); speak(all.find((t) => !mem.said.has(t)) ?? pick(all), 'g', { secs: 8 }); }
    : id === 'parrot' ? (cooking ? () => { const c = cx.live.card; if (c && cx.live.go) speak('This is now, and that is the one to look for.', 'l', { card: c, secs: 8 }); else speak('Nothing has changed colour yet.', 'l'); } : null)
      : id === 'hamster' ? (cooking ? () => { const d = cx.live.d ?? 0, lo = cx.live.lo ?? 1, hi = cx.live.hi ?? 1; speak(!cx.live.go ? 'There is nothing to nibble yet.' : d < lo * 0.5 ? 'Nibble. Still raw inside.' : d < lo * 0.94 ? 'Nibble. Nearly. The middle still fights back a bit.' : d <= hi * 1.08 ? 'Nibble. Oh, that is right. Right in the middle.' : 'Nibble. It has gone a bit too far inside.', 'f'); } : null)
        : id === 'tortoise' ? (cooking || (phase === 'play' && step?.a === 'rest') ? () => { const a = step as any; if (a.a === 'rest') return speak(`${mins(a.mins)} at home. In here I make it go faster.`, 't'); const d = cx.live.d ?? 0, m = (cx.live.mins ?? 0) * (((cx.live.lo ?? 1) + (cx.live.hi ?? 1)) / 2 - d); speak(!cx.live.go ? 'The clock has not started yet.' : m > 0.2 ? `About ${m < 1 ? 'half a minute' : mins(Math.round(m))} left on the kitchen clock.` : m > -0.2 ? 'None. It is now.' : `It was ready ${m > -1.5 ? 'a moment' : mins(Math.round(-m))} ago.`, 't'); } : null)
          : id === 'gecko' ? (cooking ? () => speak(`My toes say ${degC(cx.live.T ?? 20, cx.set.units)}.`, 'h') : null) : () => { const t = notesOf(r.id).story; speak(t && !mem.owl ? t : pick(P.idle)); mem.owl = true; };
  void L; const wake = () => { sfx('pop'); if (nap) { mem.nap = false; setNap(false); speak('I was only resting my eyes.'); return; } setMenu(!menu); };
  const size = 'palpet';
  return <div ref={box} class={cls('pal', scene ? 'inscene' : 'oncard', nap && 'napping', menu && 'asking')}>
    <button type="button" class="palbtn" aria-label={nap ? `${P.name} is asleep. Wake ${P.name}` : `Ask ${P.name}`} aria-expanded={menu} onClick={wake}><Pet id={id} mood={mood} act={nap ? 'nap' : act} talk={talk} scarf={scarfOf(id)} class={size} /></button>
    {say && !nap && !menu && <div class="palsay" key={say.n} role="status" aria-live="polite">{say.s && <SenseIcon s={say.s} />}<p>{say.t}</p>{say.card && <div class="shades" aria-hidden="true">{(['raw', 'now', 'right', 'too far'] as const).map((n, i) => <span key={n} class={n === 'now' ? 'cur' : ''}><i style={{ background: say.card![i] }} />{n}</span>)}</div>}</div>}
    {menu && <div class="palmenu" role="group" aria-label={`Ask ${P.name}`}>{(Object.keys(SENSE) as Sense[]).map((s) => <button key={s} type="button" onClick={() => ask(s)}><SenseIcon s={s} />{SENSE[s]}</button>)}{talent && <button type="button" class="tal" onClick={() => { sfx('pop'); setMenu(false); talent(); }}>{P.talent}</button>}<button type="button" class="quiet" onClick={() => { sfx('tap'); mem.nap = true; setMenu(false); setSay(null); setNap(true); }}>Take a nap</button></div>}</div>;
}
/** you cooked a whole dish together */
export const befriend = (id: string) => { if (id) update((s) => { s.pals = { ...s.pals, [id]: (s.pals[id] ?? 0) + 1 }; }); };
