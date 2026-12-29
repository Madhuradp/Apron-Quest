/** Reads the pets' notes. They are written as plain text in one.ts to six.ts, and know.ts describes single ingredients. */
import type { Recipe, Step } from '../../core/types';
import { amtKey, foodId, uses } from '../../core/units';
import { food } from '../../art/foods';
import { PLAIN, Sense } from '../pets';
import { goodDish, goodFood } from '../health';
import know from './know';
export { GOOD_REFS, goodDish, goodIn } from '../health';
import five from './five';
import six from './six';
import four from './four';
import one from './one';
import three from './three';
import two from './two';

export interface Note { s: Sense; t: string }
export interface DishNotes { /** where the dish comes from */ story: string; /** the finished dish at its best */ end: Note[]; steps: Record<string, Note[]> }
const book: Record<string, DishNotes> = {};
let now: DishNotes, at: Note[];
for (const line of [one, two, three, four, five, six].join('\n').split('\n')) {
  const l = line.trim(); if (!l) continue; const rest = l.slice(2).trim();
  if (l[0] === '#') now = book[rest] ??= { story: '', end: [], steps: {} }; else if (l[0] === '~') now!.story = rest; else if (l[0] === '>') now!.end.push({ s: rest[0] as Sense, t: rest.slice(2) }); else if (l[0] === '-') at = now!.steps[rest] ??= []; else at!.push({ s: l[0] as Sense, t: rest });
}
/** raw, while cooking, to the touch */
const KNOW: Record<string, [string, string, string]> = Object.fromEntries(know.split('\n').filter((l) => l.includes('|')).map((l) => { const [k, a = '', b = '', c = ''] = l.split('|').map((x) => x.trim()); return [k, [a, b, c].map((x) => (x === '-' ? '' : x))] as any; }));
const none: DishNotes = { story: '', end: [], steps: {} };
export const notesOf = (id: string): DishNotes => book[id] ?? none;
export const allNotes = () => book;
export const known = () => KNOW;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** What there is to notice in this step: first what was written for it, then what its ingredients are like, then something about the kind of work. */
export function notesFor(r: Recipe, s: Step): Note[] {
  const own = notesOf(r.id).steps[s.t] ?? [], more: Note[] = [], hot = s.a === 'stove' || s.a === 'griddle' || s.a === 'oven', o = s as any;
  if (s.a === 'place' && o.final) more.push(...notesOf(r.id).end);
  const ids = [...new Set([...uses(s).map(amtKey), ...(s.a === 'cut' ? [o.k, ...(o.also ?? [])] : []), ...(typeof o.k === 'string' && s.a !== 'cut' ? [o.k] : [])])].map((k) => r.ing.find((i) => i.k === k)).filter((i) => i && !i.made).map((i) => foodId(i!)).filter((f, i, a) => a.indexOf(f) === i && KNOW[f]);
  for (const f of ids) { const [raw, cook, feel] = KNOW[f], n = cap(food(f).name); if (hot) { if (cook) more.push({ s: 's', t: `${n}. ${cook}` }); } else { if (raw) more.push({ s: 's', t: `${n}. ${raw}` }); if (feel) more.push({ s: 'f', t: `${n}. ${feel}` }); } }
  const kind = s.a === 'mix' ? o.how : s.a === 'rest' ? o.kind : s.a; for (const [q, t] of PLAIN[kind] ?? []) more.push({ s: q, t });
  if (s.a !== 'stove' && s.a !== 'griddle' && s.a !== 'oven' && s.a !== 'rest' && s.a !== 'mix') for (const [q, t] of PLAIN[s.a] ?? []) if (!more.some((m) => m.t === t)) more.push({ s: q, t });
  /* what it does for you: every pet knows it when asked, and Fig talks about little else */
  const mine = [...uses(s).map(amtKey), ...(s.a === 'cut' ? [o.k, ...(o.also ?? [])] : []), ...(s.a === 'griddle' || s.a === 'oven' ? [o.k, ...(o.ings ?? [])] : [])], had = new Set<string>();
  for (const k of mine) { const i = r.ing.find((x) => x.k === k), q = i && goodFood(i); if (q && !had.has(q.t)) { had.add(q.t); more.push({ s: 'g', t: q.t }); } }
  if (goodDish(r.id)) more.push({ s: 'g', t: goodDish(r.id) });
  return [...own, ...more.filter((m) => !own.some((x) => x.t === m.t))];
}
