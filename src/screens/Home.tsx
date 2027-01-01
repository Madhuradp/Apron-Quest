import { NextAprons } from './Quests';
import { Mascot, Pet, Portrait } from '../art/Doll';
import { FRIEND, dishesWith, pet, petOpen } from '../data/pets';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { DishPic } from '../art/DishPic';
import { hourOf } from '../art/kitchen';
import { kitchenUrl } from '../art/pics';
import { teacher } from '../art/teachers';
import { ready } from '../core/real';
import { levelAt } from '../core/score';
import { sfx } from '../core/sound';
import { update, useSave } from '../core/store';
import { stagesOf, timeOf } from '../core/units';
import { cx as cls, mins } from '../core/util';
import { LONG, NAMES, WEEK, dailyLeft, daysDone, dishOfDay, thisWeek } from '../core/week';
import { says } from '../data/dialogue';
import { CATS, RECIPES, inCat, recipe } from '../data';
import type { Go } from '../app';
import { Keep } from './Keep';

const KW = 2000, KH = 1080;
export function Home({ go }: { go: Go }) {
  const s = useSave(), room = useRef<HTMLDivElement>(null), [spot, setSpot] = useState({ x: 0, y: 0, z: 1 }), [cheer, setCheer] = useState(false), [pat, setPat] = useState(false), friend = pet(s.pal) && petOpen(s, pet(s.pal)!) && Object.keys(s.pals).length ? pet(s.pal)! : null, hello = useMemo(() => says(s.teacher, 'hi'), [s.teacher]), lvl = levelAt(s.xp), hour = hourOf();
  /** where the little cook stands on the photographed table */
  useEffect(() => { const el = room.current!; const place = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; const k = Math.max(w / KW, h / KH), H = KH * k; setSpot({ x: w / 2 + (w > 900 ? -0.06 * KW * k : 0), y: h - H + H * 0.862, z: H }); }; const ro = new ResizeObserver(place); ro.observe(el); place(); return () => ro.disconnect(); }, []);
  const res = s.resume.map((x) => ({ x, r: recipe(x.r) })).filter(({ x, r }) => r?.versions.some((q) => q.id === x.v)), quick = (max: number, min = 0) => () => go('recipes', { time: [min, max] }), tall = spot.z * 0.4, live = s.stove ? recipe(s.stove.r) : null, lv = live?.versions.find((x) => x.id === s.stove!.v), dish = dishOfDay(s), days = thisWeek(s), done = daysDone(s), know = RECIPES.filter((r) => ready(s, r.id) && !s.real.some((x) => x.r === r.id) && s.stove?.r !== r.id).slice(-3);
  return <div class="home"><div class={`room ${hour}`} ref={room}><img class="photo-room" src={kitchenUrl(hour === 'night')} alt={`A sunny kitchen, ${hour === 'night' ? 'at night' : hour === 'day' ? 'in daylight' : 'at ' + hour}`} />
      <button type="button" class="cookspot" aria-label="Say hello to your cook" style={{ left: spot.x - tall * 0.33, top: spot.y - tall * 0.955, width: tall * 0.66, height: tall }} onClick={() => { sfx('pop'); setCheer(true); setTimeout(() => setCheer(false), 1600); }}><Mascot outfit={s.outfit} mood={cheer ? 'wow' : 'happy'} act={cheer ? 'cheer' : 'stir'} size={tall} /></button>
      {friend && <button type="button" class="homepet" aria-label={`Say hello to ${friend.name}`} style={{ left: spot.x + tall * 0.24, top: spot.y - tall * 0.5, width: tall * 0.52, height: tall * 0.52 }} onClick={() => { sfx('pop'); setPat(true); setTimeout(() => setPat(false), 1500); }}><Pet id={friend.id} mood={pat ? 'wow' : 'calm'} act={pat ? 'cheer' : 'sit'} scarf={dishesWith(s, friend.id) >= FRIEND ? s.outfit.apron : ''} class="fill" /></button>}
      <button type="button" class="lvl" onClick={() => go('journal')} aria-label={`Level ${lvl.level}, ${lvl.need - lvl.into} stitches to the next`}><b>Level {lvl.level}</b><span class="seam"><i style={{ width: `${(lvl.into / lvl.need) * 100}%` }} /></span></button></div>
    <section class="ask pocket"><button type="button" class="teach" onClick={() => go('wardrobe', { tab: 'teacher' })} aria-label={`Your instructor is ${teacher(s.teacher).name}. Change instructor`}><Portrait id={s.teacher} mood="happy" talk /></button><div><h1>What shall we make today?</h1><p class="line">{hello}</p></div>
      <div class="times"><button type="button" class="btn" onClick={quick(30)}>I have 30 minutes</button><button type="button" class="btn" onClick={quick(90, 25)}>About an hour</button><button type="button" class="btn" onClick={quick(99999, 90)}>A slow afternoon</button><button type="button" class="btn go" onClick={() => { const r = RECIPES[Math.floor(Math.random() * RECIPES.length)]; go('recipe-' + r.id); }}>Surprise me</button></div></section>
    {live && lv && <section class="resume"><h2>On your real stove</h2><div class="rrow"><div class="rcard"><DishPic id={live.id} size={220} /><div><b>{live.name}</b><p>{s.stove!.step < 0 ? 'The shopping list is open' : `Next: ${stagesOf(live, lv).flatMap((q) => q.steps)[s.stove!.step]?.t.toLowerCase() ?? 'the table'}`}</p><div class="row"><button type="button" class="btn go small" onClick={() => go('real', { r: live, v: lv })}>{s.stove!.step < 0 ? 'Open the list' : 'Back to the stove'}</button><button type="button" class="btn ghost small" onClick={() => update((q) => { q.stove = null; })}>Clear it</button></div></div></div></div></section>}
    {res.length > 0 && <section class="resume"><h2>Still on the counter</h2><div class="rrow">{res.map(({ x, r }) => { const v = r!.versions.find((q) => q.id === x.v)!, st = x.part ? r!.stages.find((q) => q.id === x.part)! : stagesOf(r!, v)[x.stage]; return <div class="rcard" key={x.r + x.v + (x.part ?? '')}><DishPic id={r!.id} size={220} /><div><b>{r!.name}</b><p>Next: {st?.steps[x.step]?.t.toLowerCase()}</p><div class="row"><button type="button" class="btn go small" onClick={() => go('cook', { r, v, m: x.m, part: x.part, resume: true })}>Carry on</button><button type="button" class="btn ghost small" onClick={() => update((q) => { q.resume = q.resume.filter((y) => y !== x); })}>Clear it</button></div></div></div>; })}</div></section>}
    <Keep />
    <section class="todaybox"><button type="button" class="todaydish" onClick={() => go('recipe-' + dish.id)}><DishPic id={dish.id} /><span class="tag"><b>Dish of the day</b><span class="tname">{dish.name}</span><em>{dailyLeft(s, dish.id) ? 'Double stitches if you cook it today' : 'Cooked. A new one comes tomorrow'}</em></span></button>
      <div class="week"><h2>Your week</h2><ol class="days">{days.map((d, i) => <li key={i} class={cls(d.today && 'today', d.game && 'game', d.real && 'real')} aria-label={`${LONG[i]}: ${d.real ? 'cooked at home' : d.game ? 'cooked in the game' : d.ahead ? 'still to come' : 'no cooking'}`}><i aria-hidden="true" /><span aria-hidden="true">{NAMES[i]}</span></li>)}</ol><p>{done >= WEEK.days ? `${done === 7 ? 'Every day' : `${done} days`} in the kitchen this week. That is ${WEEK.bonus} extra stitches.` : done ? `${done} of ${WEEK.days} days. ${WEEK.days - done === 1 ? 'One more' : `${WEEK.days - done} more`} this week earns ${WEEK.bonus} extra stitches.` : `Cook on any ${WEEK.days} days this week, here or at home, and earn ${WEEK.bonus} extra stitches.`}</p></div></section>
    <NextAprons go={go} />
    {know.length > 0 && <section class="resume"><h2>Ready for your own stove</h2><div class="rrow">{know.map((r) => <div class="rcard" key={r.id}><DishPic id={r.id} size={220} /><div><b>{r.name}</b><p>You know this one now. {mins(Math.min(...r.versions.map((v) => timeOf(r, v))))} in a real kitchen.</p><div class="row"><button type="button" class="btn small" onClick={() => go('real', { r, v: r.versions[0] })}>See the shopping list</button></div></div></div>)}</div></section>}
    <section class="shelfcats"><h2>Pick a shelf</h2><div class="catgrid">{CATS.map((c) => { const n = inCat(c.id).length; return n ? <button key={c.id} type="button" class="cat" onClick={() => go('recipes', { cat: c.id })}><DishPic id={c.dish} size={300} /><b>{c.name}</b><span>{n} {n === 1 ? 'recipe' : 'recipes'}</span></button> : null; })}</div></section></div>;
}
export const total = (r: any) => mins(Math.min(...r.versions.map((v: any) => timeOf(r, v))));
