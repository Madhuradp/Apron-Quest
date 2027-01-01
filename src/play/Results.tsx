/** The finished plate, the score, and an honest list of what happened to it. */
import { Mascot, Pet, Portrait } from '../art/Doll';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { DishPic } from '../art/DishPic';
import { teacher } from '../art/teachers';
import { keepSafe } from '../core/install';
import { ready } from '../core/real';
import { levelAt, spoons, verdict, xpFor } from '../core/score';
import { sfx } from '../core/sound';
import { attempts, getSave, update, useSave } from '../core/store';
import { WEEK } from '../core/week';
import { Attempt, CRIT, Crit, Look, Recipe, Version } from '../core/types';
import { cx as cls } from '../core/util';
import { says } from '../data/dialogue';
import { Item, collect } from '../data/rewards';
import { ItemPic, Spoons } from '../screens/bits';
import { ClothStory, Closer } from '../screens/Quests';
import { FRIEND, dishesWith, pet } from '../data/pets';
import { notesOf } from '../data/senses';
import { Score } from './Cook';
import { scarfOf } from './Pal';
import { Taste } from '../screens/Senses';
import { Dish3D } from './Dish3D';
import { can3D } from './Scene3';

export function Results({ a, r, v, look, snap, pal = '', week, leave, again }: { a: Attempt; r: Recipe; v: Version; look: Look; snap?: string; /** the pet that came along */ pal?: string; week?: boolean; leave: (to?: string) => void; again: () => void }) {
  const save = useSave(), steps = v.stages.length, before = useMemo(() => attempts(getSave(), r.id).filter((x) => x.id !== a.id && x.v === a.v && x.part === a.part), []), prev = before[before.length - 1], best = Math.max(0, ...before.map((x) => x.s)), up = prev ? a.s - prev.s : 0, n = spoons(a.s), xp = a.x ?? xpFor(a.s, r.level, r.stages.flatMap((s) => (v.stages.includes(s.id) ? s.steps : [])).length, a.m), [won, setWon] = useState<Item[]>([]), lvl = levelAt(save.xp), was = levelAt(save.xp - xp - (week ? WEEK.bonus : 0)), line = useMemo(() => says(save.teacher, before.length && a.s > best ? 'beat' : a.s >= 88 ? 'end5' : a.s >= 55 ? 'end3' : 'end1'), []); void steps;
  const P = pet(pal), friends = P ? dishesWith(save, P.id) : 0, taste = useMemo(() => { if (!P) return ''; const end = notesOf(r.id).end, n = end.find((x) => x.s === P.best) ?? end[Math.floor(Math.random() * end.length)], q = (l: string[]) => l[Math.floor(Math.random() * l.length)]; return a.s < 55 ? q(P.bad) : `${q(P.good)} ${n?.t ?? ''}`; }, []);
  useEffect(() => { keepSafe(); let w: Item[] = []; update((q) => { w = collect(q); }); if (w.length) { setWon(w); setTimeout(() => sfx('great'), 900); } }, []);
  return <div class="results"><div class="plateon">{can3D() ? <Dish3D id={r.id} look={look} name={r.name} /> : <DishPic id={r.id} look={look} class="hero" />}<Mascot outfit={save.outfit} mood={a.s >= 80 ? 'wow' : a.s >= 55 ? 'happy' : 'worried'} act={a.s >= 65 ? 'cheer' : 'idle'} class="chef" /></div>
    <div class="rbody"><div class="rhead"><Score n={a.s} big /><div><h1>{verdict(a.s)}</h1><p>{r.name}, {a.part ? `practising ${r.stages.find((s) => s.id === a.part)?.name.toLowerCase()}` : v.name.toLowerCase()}</p><Spoons n={n} /></div></div>
      <div class="said"><Portrait id={save.teacher} mood={a.s >= 80 ? 'wow' : a.s >= 55 ? 'happy' : 'worried'} /><p>{line}</p><span class="who">{teacher(save.teacher).name}</span></div>
      {P && <div class="said petsaid"><Pet id={P.id} mood={a.s >= 55 ? 'happy' : 'worried'} act={a.s >= 80 ? 'cheer' : 'sit'} scarf={scarfOf(P.id)} class="palpic" /><p>{taste}{friends === FRIEND && !a.part ? ` That was our third dish together! Look, a scarf, cut from your apron!` : ''}</p><span class="who">{P.name}</span></div>}
      <div class="crits">{(Object.keys(CRIT) as Crit[]).filter((k) => a.c[k] != null).map((k) => <div key={k} class="crit"><span>{CRIT[k]}</span><div class="bar"><i style={{ width: `${a.c[k]}%` }} class={a.c[k]! >= 85 ? 'hi' : a.c[k]! >= 60 ? 'mid' : 'lo'} /></div><b>{a.c[k]}</b></div>)}</div>
      {prev && <p class={cls('delta', up > 0 && 'up')}>{up > 0 ? `${up} points better than last time.` : up === 0 ? 'Exactly the same as last time.' : `${-up} points below last time.`} {a.s > best ? 'A new personal best.' : `Your best is ${best}.`}</p>}
      <h2>{a.fl.length ? 'What happened to this dish' : 'Nothing went wrong'}</h2>{!!a.h && <p>{teacher(save.teacher).name} did {a.h === 1 ? 'one step' : `${a.h} steps`} for you, and that keeps the score down. Try {a.h === 1 ? 'it' : 'them'} yourself next time.</p>}{a.fl.length ? <ul class="slips">{a.fl.map((f, i) => <li key={i} class={`slip s${f.sev}`}><b>{f.what}</b>{f.at && !f.what.toLowerCase().includes(f.at.toLowerCase()) && <span class="tiny"> in “{f.at}”</span>}<p>{f.so}</p><p class="fix">Next time: {f.fix}</p></li>)}</ul> : !a.h && <p>Every step landed. This is how it should taste, so remember it.</p>}
      {!a.part && <Taste r={r} story />}
      {snap && <figure class="photo"><img src={snap} alt={`Your ${r.name}, the way you plated it`} width="300" height="300" /><figcaption>Your plating, saved in your journal</figcaption></figure>}
      <div class="earned"><p><b>+{xp + (week ? WEEK.bonus : 0)} stitches.</b>{a.d ? ' Double, for the dish of the day.' : ''}{week ? ` ${WEEK.bonus} of them for your third day in the kitchen this week.` : ''} {lvl.level > was.level ? `You reached level ${lvl.level}!` : `${lvl.need - lvl.into} more to level ${lvl.level + 1}.`}</p><div class="seam wide"><i style={{ width: `${(lvl.into / lvl.need) * 100}%` }} /></div></div>
      {!a.part && <section class={cls('atstove pocket', !ready(save, r.id) && 'soon')}><h2>{ready(save, r.id) ? 'You are ready for the real thing' : 'Next stop: your own stove'}</h2><p>{ready(save, r.id) ? `You know this dish now. Cook ${r.name.toLowerCase().startsWith('the ') ? r.name : r.name} at home, with the shopping list, big steps and real timers on this screen.` : 'One more round here will help. You can also go ahead: the big steps, the timers and a reminder of today’s slips come with you.'}</p><button type="button" class="btn" onClick={() => leave('real')}>Cook it for real</button></section>}
      {won.length > 0 && <div class="won"><h2>New in your wardrobe</h2><div class="wonrow">{won.map((i) => <button type="button" key={i.slot + i.id} class="wonitem" onClick={() => { update((s) => { s.outfit = { ...s.outfit, [i.slot]: i.id }; s.fresh = s.fresh.filter((x) => x !== i.slot + ':' + i.id); }); sfx('pop'); }}><ItemPic i={i} /><b>{i.name}</b><span>{save.outfit[i.slot] === i.id ? 'Wearing it' : 'Tap to wear'}</span></button>)}</div>{won.filter((i) => i.cloth).slice(0, 2).map((i) => <ClothStory key={i.id} i={i} />)}</div>}
      {!a.part && <Closer id={r.id} />}
      <div class="row end"><button type="button" class="btn" onClick={again}>Cook it again</button><button type="button" class="btn go grow" data-first onClick={() => leave('home')}>Back to the kitchen</button></div></div></div>;
}
