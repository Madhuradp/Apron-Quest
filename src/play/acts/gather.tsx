/** Mise en place: find everything on the shelves before the heat goes on. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Ing } from '../../core/types';
import { FOODS, food } from '../../art/foods';
import { foodId, ingName } from '../../core/units';
import { hash, rng, shuffle } from '../../core/util';
import { FoodPic } from '../FoodPic';
import { Cx, cls, useAuto } from '../kit';
import { grab } from '../../core/foodsound';
import { sfx } from '../../core/sound';
import { prime } from '../Scene3';

const TWIN: Record<string, string> = { flour: 'cornflour', cornflour: 'icingsugar', bakingpowder: 'bakingsoda', bakingsoda: 'bakingpowder', sugar: 'salt', salt: 'sugar', coriander: 'parsley', parsley: 'coriander', lemon: 'lime', lime: 'lemon', cream: 'buttermilk', milk: 'coconutmilk', cumin: 'ajwain', basil: 'mint', mint: 'thaibasil', butter: 'creamcheese', parmesan: 'gruyere', pecorino: 'cheddar', cinnamon: 'cocoa', cocoa: 'coffee', chillipowder: 'paprika', soysauce: 'worcester', fishsauce: 'soysauce', ricevinegar: 'mirin', basmati: 'arborio', arborio: 'basmati', sushirice: 'basmati', courgette: 'cucumber', yeast: 'bakingpowder', oliveoil: 'sesameoil', oil: 'oliveoil', mascarpone: 'ricotta', ricotta: 'mascarpone', thaibasil: 'basil', garammasala: 'turmeric', turmeric: 'corianderpowder', breadflour: 'flour', pastaflour: 'semolina', eggyolk: 'eggwhite', icingsugar: 'milkpowder' };
export function Gather({ need, cx, done }: { need: Ing[]; cx: Cx; done: (have: string[], follow: number) => void }) {
  useEffect(() => { const t = setTimeout(() => void prime(), 250); return () => clearTimeout(t); }, []);
  const now = useRef(new Set<string>()), [got, setGot0] = useState<Set<string>>(now.current), setGot = (g: Set<string>) => { now.current = g; setGot0(g); }, [warn, setWarn] = useState<string[] | null>(null), [oops, setOops] = useState(0), [flash, setFlash] = useState('');
  const shelf = useMemo(() => {
    const mine = new Set(need.map(foodId)), r = rng(hash(cx.r.id + need.length)), extra: string[] = []; for (const i of need) { const t = TWIN[foodId(i)]; if (t && !mine.has(t) && !extra.includes(t) && extra.length < 5) extra.push(t); }
    const pool = shuffle(Object.keys(FOODS).filter((k) => !mine.has(k) && !extra.includes(k) && !['mash', 'curd', 'gyoza', 'freshpasta', 'onionslices', 'eggyolk', 'eggwhite', 'cookedrice'].includes(k)), r), n = Math.max(4, Math.min(9, Math.round(need.length * 0.55))); while (extra.length < n) extra.push(pool.pop()!);
    return shuffle([...need.map((i) => ({ key: i.k, f: foodId(i), name: ingName(i), ok: true })), ...extra.map((f) => ({ key: '~' + f, f, name: food(f).name, ok: false }))], r);
  }, []);
  const left = need.filter((i) => !got.has(i.k)); const finish = (g = got) => done([...g], Math.max(0, 100 - oops * 6));
  const tap = (it: (typeof shelf)[0]) => {
    if (!it.ok) { sfx('bad'); setOops(oops + 1); setFlash(it.key); setTimeout(() => setFlash(''), 700); cx.mood('think', `We do not need ${it.name} today.`); return; }
    if (now.current.has(it.key)) sfx('tap'); else grab(it.f); const g = new Set(now.current); g.has(it.key) ? g.delete(it.key) : g.add(it.key); setGot(g); setWarn(null); if (need.every((i) => g.has(i.k))) cx.mood('happy', 'That is everything. The counter looks ready.');
  };
  /** a puppy can carry one thing over */
  cx.fetch = () => { const i = need.find((x) => !now.current.has(x.k)); if (!i) return null; const g = new Set(now.current); g.add(i.k); grab(foodId(i)); setGot(g); setWarn(null); return ingName(i); };
  useAuto(cx, (q) => { const g = new Set(need.map((i) => i.k)); if (q < 0.5) g.delete(need[Math.floor(need.length / 2)].k); finish(g); });
  return <div class="gather">
    <div class="shelf" role="group" aria-label="Pantry shelves">{shelf.map((it) => <button key={it.key} type="button" class={cls('jar', got.has(it.key) && 'on', flash === it.key && 'no')} aria-pressed={got.has(it.key)} onClick={() => tap(it)}><FoodPic id={it.f} size={66} /><span>{it.name}</span></button>)}</div>
    <div class="gfoot">
      {cx.learn && <ul class="glist" aria-label="What this recipe needs">{need.map((i) => <li key={i.k} class={got.has(i.k) ? 'on' : ''}>{ingName(i)}</li>)}</ul>}
      {warn ? <div class="warn"><p>{cx.learn ? `Still on the shelf: ${warn.join(', ')}. The dish will change without ${warn.length > 1 ? 'them' : 'it'}.` : `Something is missing. You have ${got.size} of ${need.length}.`}</p><div class="row"><button type="button" class="btn" onClick={() => setWarn(null)}>Keep looking</button><button type="button" class="btn ghost" onClick={() => finish()}>Cook without {warn.length > 1 ? 'them' : 'it'}</button></div></div>
        : <button type="button" class={cls('btn', left.length === 0 && 'go')} onClick={() => left.length ? (sfx('bad'), setWarn(left.map(ingName))) : (sfx('good'), finish())}>{left.length ? `${got.size} of ${need.length} on the counter` : 'Start cooking'}</button>}
    </div></div>;
}
