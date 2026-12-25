/** Turning what the player did into points, and mistakes into realistic consequences. */
import type { Role } from '../art/foods';
import { avg, clamp } from './util';
import type { Bad, Crit, Flaw, Ing, Mode, Res, Skill, Step } from './types';
import { Cap, ingName, qty } from './units';

/** 100 inside lo..hi, sliding to 0 over `soft` either side. */
export const band = (v: number, lo: number, hi: number, soft: number) => v < lo ? clamp(1 - (lo - v) / soft) * 100 : v > hi ? clamp(1 - (v - hi) / soft) * 100 : 100;
export const flaw = (what: string, so: string, fix: string, sev: 1 | 2 | 3 = 2, tag?: string): Flaw => ({ what, so, fix, sev, tag });
/** Use the recipe's own words for a mistake when it has them. */
export function badText(b: Bad | undefined, key: keyof Bad, so: string, fix: string): [string, string] {
  const x = b?.[key]; if (!x) return [so, fix]; return typeof x === 'string' ? [x, fix] : x;
}

const ROLE: Record<Role, { over: string; under: string; no: string }> = {
  flour: { over: 'The mixture turns stiff and dry, and it eats heavy and dense.', under: 'It stays loose and sticky, spreads out, and struggles to hold its shape.', no: 'There is nothing to give it structure, so it never comes together.' },
  salt: { over: 'It tastes harshly salty, and the other flavours hide behind the salt.', under: 'It tastes flat and a little dull, even though everything else is there.', no: 'Without salt the whole dish tastes flat, as if someone turned the volume down.' },
  sugar: { over: 'It is cloying, and it browns faster than it should.', under: 'It is less sweet and also drier, because sugar holds on to moisture.', no: 'With no sugar it is bland, pale and dry.' },
  leaven: { over: 'It rises fast, then collapses, and leaves a soapy or yeasty aftertaste.', under: 'It barely rises, so the crumb is tight and heavy.', no: 'With nothing to make bubbles it stays flat and dense.' },
  fat: { over: 'It turns greasy, and a little pool of fat collects on the plate.', under: 'It is dry, sticks to the pan and browns unevenly.', no: 'With no fat it sticks, scorches and tastes thin.' },
  liquid: { over: 'It is too wet, so it turns thin and soupy.', under: 'It is too dry, so it goes stiff and cooks unevenly.', no: 'With no liquid it cannot come together or cook through.' },
  egg: { over: 'It tastes eggy and sets firm and rubbery.', under: 'It is crumbly because there is less to bind it.', no: 'With no egg nothing binds it, so it falls apart.' },
  cheese: { over: 'The cheese clumps, turns oily and takes over the dish.', under: 'It is mild and thin where it should be rich and savoury.', no: 'The savoury, creamy part of the dish is simply missing.' },
  spice: { over: 'That spice shouts over everything and leaves a dusty, bitter edge.', under: 'The warmth and aroma it should bring hardly come through.', no: 'A whole layer of aroma is missing, so it tastes plain.' },
  herb: { over: 'It tastes grassy, and the herbs crowd out the rest.', under: 'It has less of the fresh lift it should have.', no: 'It misses its fresh, green finish and looks a bit brown.' },
  acid: { over: 'It is sharp enough to make you squint.', under: 'It tastes heavy, with nothing to cut through the richness.', no: 'With nothing sour to balance it, it tastes heavy and one-note.' },
  aroma: { over: 'It tastes raw and pungent, and it lingers.', under: 'The savoury base is thin.', no: 'The savoury base is gone, so the dish tastes hollow.' },
  starch: { over: 'There is too much of it for the sauce, so it eats dry.', under: 'There is not enough to carry the sauce, so it eats soupy.', no: 'The heart of the dish is missing.' },
  protein: { over: 'The pan crowds, so it steams instead of browning.', under: 'There are only a few lonely bites of it.', no: 'The main event never made it to the plate.' },
  veg: { over: 'The extra water thins everything out.', under: 'It is less fresh and less colourful than it should be.', no: 'It loses its colour, crunch and freshness.' },
  fruit: { over: 'The extra juice makes it soggy.', under: 'The fruit hardly shows up.', no: 'There is no fruit, so there is no brightness.' },
  dairy: { over: 'It is heavy, and the other flavours go quiet.', under: 'It is thinner and sharper than it should be.', no: 'It loses its creamy, rounded side.' },
  nut: { over: 'It eats more like a snack mix.', under: 'There is not much crunch.', no: 'The crunch is missing.' },
  choc: { over: 'It is intense and a bit dry.', under: 'It tastes faintly of chocolate at best.', no: 'It is a chocolate dish with no chocolate in it.' },
  sauce: { over: 'It drowns in sauce.', under: 'It is dry, with not enough sauce to go round.', no: 'There is no sauce to pull it together.' },
  base: { over: 'There is more base than filling in every bite.', under: 'It is too thin to hold everything up.', no: 'There is nothing to build it on.' },
};
import { food } from '../art/foods';
import { foodId } from './units';
const roleOf = (i: Ing): Role => i.role ?? food(foodId(i)).role;

export function missingFlaw(i: Ing): Flaw {
  const r = roleOf(i), big: Role[] = ['flour', 'starch', 'protein', 'egg', 'leaven', 'base', 'liquid'];
  return flaw(`No ${ingName(i)}`, i.no ?? ROLE[r].no, 'Read the ingredient list out loud while you set everything on the counter. Cooks call it mise en place.', big.includes(r) ? 3 : 2, 'missing:' + i.k);
}
/** Score one measured amount and explain it if it was off. */
export function amountRes(i: Ing, target: number, got: number): { s: number; fl?: Flaw } {
  const e = got / target - 1, r = roleOf(i), tight = r === 'leaven' || r === 'salt' ? 0.75 : r === 'flour' ? 0.9 : 1.15;
  const s = clamp(1 - Math.max(0, Math.abs(e) - 0.03) / (0.5 * tight)) * 100;
  if (Math.abs(e) < 0.12 * tight) return { s };
  const more = e > 0, sev = Math.abs(e) > 0.45 ? 3 : Math.abs(e) > 0.22 ? 2 : 1;
  return { s, fl: flaw(`${more ? 'Too much' : 'Not enough'} ${ingName(i)}`, (more ? i.over : i.under) ?? ROLE[r][more ? 'over' : 'under'], `You used ${qty(got, i.u)}. The recipe needs ${qty(target, i.u)}.`, sev as 1 | 2 | 3, (more ? 'over:' : 'under:') + i.k) };
}

export const STEP_SKILL: Record<Step['a'], Skill> = { gather: 'patience', measure: 'measuring', cut: 'knife', stove: 'heat', griddle: 'heat', oven: 'baking', mix: 'mixing', stream: 'mixing', roll: 'dough', spread: 'plating', place: 'plating', shape: 'shaping', trace: 'shaping', rest: 'patience', season: 'seasoning', eggs: 'shaping', layer: 'plating' };
export const skillOf = (s: Step): Skill => s.a === 'mix' && (s.how === 'knead' || s.how === 'rub' || s.how === 'bring') ? 'dough' : STEP_SKILL[s.a];

const W: Record<Crit, number> = { m: 1, t: 1.3, k: 1.2, f: 1, p: 0.6 };
export function total(res: Res[], follow: number): { score: number; crit: Partial<Record<Crit, number>>; flaws: Flaw[] } {
  const by: Record<Crit, number[]> = { m: [], t: [], k: [], f: [follow], p: [] };
  for (const r of res) for (const c of Object.keys(r.pts) as Crit[]) by[c].push(clamp(r.pts[c]!, 0, 100));
  const crit: Partial<Record<Crit, number>> = {}; let a = 0, w = 0;
  for (const c of Object.keys(by) as Crit[]) if (by[c].length) { const v = avg(by[c]); crit[c] = Math.round(v); a += v * W[c]; w += W[c]; }
  const flaws = res.flatMap((r) => r.flaws).sort((x, y) => y.sev - x.sev);
  // One badly wrong thing can spoil a dish that was otherwise fine, just like at home.
  const cost = flaws.reduce((s, f) => s + (f.sev === 3 ? 9 : f.sev === 2 ? 3 : 1), 0);
  return { score: Math.round(clamp(a / w - Math.min(45, cost), 3, 100)), crit, flaws };
}
export const spoons = (s: number) => (s >= 92 ? 5 : s >= 80 ? 4 : s >= 65 ? 3 : s >= 45 ? 2 : s >= 25 ? 1 : 0);
export const verdict = (s: number) => s >= 96 ? 'Flawless' : s >= 92 ? 'Restaurant worthy' : s >= 80 ? 'Proud to serve it' : s >= 65 ? 'A good home dinner' : s >= 45 ? 'Edible, with a story' : s >= 25 ? 'Best eaten in the dark' : 'One for the compost';
export const xpFor = (s: number, level: number, steps: number, m: Mode) => Math.round((20 + s * 0.9) * (0.7 + level * 0.25) * clamp(steps / 9, 0.35, 1.5) * (m === 'memory' ? 1.6 : m === 'practice' ? 1.25 : 1));
export const levelAt = (xp: number) => { let l = 1, need = 80, left = xp; while (left >= need) { left -= need; l++; need = Math.round(80 + l * 42); } return { level: l, into: left, need }; };
export { Cap };
