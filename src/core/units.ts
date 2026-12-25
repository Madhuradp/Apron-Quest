import { food } from '../art/foods';
import type { Amt, Ing, Recipe, Step, Version } from './types';

const FR: [number, string][] = [[0, ''], [0.125, '⅛'], [0.25, '¼'], [0.333, '⅓'], [0.5, '½'], [0.667, '⅔'], [0.75, '¾'], [1, '']];
export function frac(n: number): string {
  let w = Math.floor(n + 1e-6), f = n - w, best = FR[0]; for (const x of FR) if (Math.abs(x[0] - f) < Math.abs(best[0] - f)) best = x;
  if (best[0] === 1) { w++; return String(w); } if (!best[1]) return String(w || (n > 0 ? +n.toFixed(2) : 0)); return (w ? w : '') + best[1];
}
export const foodId = (i: Ing) => i.f ?? i.k;
export const ingName = (i: Ing) => i.name ?? food(foodId(i)).name;
const ONE: Record<string, string> = { eggs: 'egg', 'egg yolks': 'egg yolk', 'green chillies': 'green chilli', shallots: 'shallot', tomatoes: 'tomato', 'large onions': 'large onion', 'ripe mangoes': 'ripe mango', limes: 'lime', courgettes: 'courgette' }, MANY: Record<string, string> = Object.fromEntries(Object.entries(ONE).map(([a, b]) => [b, a]));
MANY.lemon = 'lemons'; MANY.onion = 'onions'; MANY.carrot = 'carrots'; MANY.cucumber = 'cucumbers'; MANY.aubergine = 'aubergines'; MANY['red pepper'] = 'red peppers'; MANY['red chilli'] = 'red chillies'; MANY['garlic clove'] = 'garlic cloves'; MANY['small onion'] = 'small onions'; ONE['garlic cloves'] = 'garlic clove'; ONE['red peppers'] = 'red pepper';
/** the name that goes with the number: 1 egg, 2 eggs */
export const nameFor = (i: Ing, n = i.n) => { const t = ingName(i); return i.u !== 'pc' ? t : n > 1.001 ? MANY[t] ?? t : ONE[t] ?? t; };
export const Cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function qty(n: number, u: Ing['u']): string {
  if (u === 'g') return n >= 1000 ? `${+(n / 1000).toFixed(2)} kg` : `${Math.round(n)} g`;
  if (u === 'ml') return n >= 1000 ? `${+(n / 1000).toFixed(2)} litres` : `${Math.round(n)} ml`;
  if (u === 'pc') return frac(n); if (u === 'pinch') return n === 1 ? 'a pinch' : `${frac(n)} pinches`; return `${frac(n)} ${u}`;
}
/** "200 g (7 oz)" or, for people who cook with cups, "7 oz (200 g)" */
export function amountText(i: Ing, units: 'metric' | 'us', n = i.n): string {
  if (i.u === 'pc' && n === 1 && /^(a|the) /.test(ingName(i))) return ''; const m = qty(n, i.u); if (!i.alt || Math.abs(n - i.n) > 1e-6) return m; return units === 'us' ? `${i.alt} (${m})` : `${m} (${i.alt})`;
}
/** Fahrenheit the way American recipes write it: 180 °C is 350 °F, not 356. */
const toF = (c: number) => { const f = (c * 9) / 5 + 32, q = Math.round(f / 25) * 25; return c >= 140 && Number.isInteger(c) && c % 5 === 0 && Math.abs(f - q) <= 8 ? q : Math.round(f / 5) * 5; };
export const degC = (c: number, units: 'metric' | 'us') => (units === 'us' ? `${toF(c)} °F` : `${Math.round(c)} °C`);
/** Recipe text is written in °C. Show °F to people who cook in cups. */
export const local = (t: string, units: 'metric' | 'us') => (units !== 'us' ? t : t.replace(/(\d+)( to (\d+))? °C( \(\d+ °F\))?/g, (_m, a, _b, b) => (b ? `${toF(+a)} to ${toF(+b)} °F` : `${toF(+a)} °F`)));

/** Every ingredient a step uses up. */
export function uses(s: Step): Amt[] {
  switch (s.a) {
    case 'measure': return [...s.items, ...(s.auto ?? [])];
    case 'cut': return [s.k, ...(s.also ?? [])];
    case 'stove': return [...(s.oil ? [s.oil] : []), ...(s.add ?? []), ...(s.ladle ? [s.ladle.k] : [])];
    case 'griddle': return [s.k, ...(s.fat ? [s.fat] : []), ...(s.add ?? [])];
    case 'mix': return s.add ?? [];
    case 'stream': return [s.k, ...(s.add ?? [])];
    case 'spread': return s.add ?? [];
    case 'place': return [...s.items.filter((i) => i.k && !i.k.startsWith('_')).map((i) => i.k), ...(s.with ?? [])];
    case 'season': return s.with;
    case 'eggs': return [s.k ?? 'egg'];
    case 'oven': return s.ings ?? [];
    case 'roll': case 'trace': return s.k ? [s.k] : [];
    case 'layer': return [...new Set(s.order.map((o) => s.opts[o]?.k).filter(Boolean) as string[])];
    default: return [];
  }
}
export const amtKey = (a: Amt) => (typeof a === 'string' ? a : a[0]);
export function stagesOf(r: Recipe, v: Version) { return v.stages.map((id) => r.stages.find((s) => s.id === id)!).filter(Boolean); }
/** The shopping list for one version of a recipe. */
export function ingsFor(r: Recipe, v: Version): Ing[] {
  const need = new Set<string>(v.buy ?? []); for (const st of stagesOf(r, v)) for (const s of st.steps) for (const a of uses(s)) need.add(amtKey(a));
  return r.ing.filter((i) => need.has(i.k) && (!i.made || (v.buy ?? []).includes(i.k)));
}
export const timeOf = (r: Recipe, v: Version) => stagesOf(r, v).reduce((s, x) => s + x.mins, 0);
