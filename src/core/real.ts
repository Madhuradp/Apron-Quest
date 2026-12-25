/** From the game to the stove: what to buy, what to get out, which timers to set, and what practice taught you. */
import { food } from '../art/foods';
import type { Ing, Recipe, Step, Version } from './types';
import type { RealCook, Save } from './store';
import { amtKey, amountText, foodId, frac, ingsFor, qty, stagesOf, uses } from './units';

/* ---------- amounts for half or double batches ---------- */
const VF: Record<string, number> = { '⅛': 0.125, '¼': 0.25, '⅓': 0.333, '½': 0.5, '⅔': 0.667, '¾': 0.75 };
/** "1¼ cups, grated" for a double batch is "2½ cups, grated". Empty when it cannot be worked out. */
export function scaleAlt(alt: string, k: number): string {
  const m = alt.match(/^(\d+)?([⅛¼⅓½⅔¾])? ?(packed cups?|cups?|tbsp|tsp|oz|lb|tins?|jars?|cans?|sheets|balls?|thick slices|medium|small)(, .*)?$/); if (!m || (!m[1] && !m[2])) return '';
  let n = (+(m[1] ?? 0) + (m[2] ? VF[m[2]] : 0)) * k, u = m[3]; if (u === 'lb' && n < 1) { n *= 16; u = 'oz'; } if (u === 'tbsp' && n < 1) { n *= 3; u = 'tsp'; } if (u === 'oz') n = n >= 10 ? Math.round(n) : Math.round(n * 2) / 2; if (/^(packed cup|cup|tin|jar|can|ball)s?$/.test(u)) u = u.replace(/s$/, '') + (n > 1.01 ? 's' : ''); const q = frac(n); return +q === 0 ? '' : `${q} ${u}${m[4] ?? ''}`;
}
export function amountFor(i: Ing, units: 'metric' | 'us', k = 1, n = i.n): string {
  if (k === 1 && Math.abs(n - i.n) < 1e-6) return amountText(i, units); const m = qty(n * k, i.u), alt = i.alt && Math.abs(n - i.n) < 1e-6 ? scaleAlt(i.alt, k) : ''; return !alt ? m : units === 'us' ? `${alt} (${m})` : `${m} (${alt})`;
}
/** What one step needs. The amount is only given when the step uses all of it, or says how much. */
export function stepAmounts(r: Recipe, v: Version, s: Step, units: 'metric' | 'us', k = 1): { i: Ing; text: string }[] {
  const count: Record<string, number> = {}; for (const st of stagesOf(r, v)) for (const x of st.steps) for (const a of uses(x)) count[amtKey(a)] = (count[amtKey(a)] ?? 0) + 1;
  const seen = new Set<string>(), out: { i: Ing; text: string }[] = []; for (const a of uses(s)) { const key = amtKey(a), i = r.ing.find((x) => x.k === key); if (!i || seen.has(key)) continue; seen.add(key); out.push({ i, text: typeof a !== 'string' ? amountFor(i, units, k, a[1]) : count[key] === 1 || s.a === 'measure' ? amountFor(i, units, k) : '' }); } return out;
}

/* ---------- the shopping list, in the order you walk through a shop ---------- */
const AISLES = ['Fruit and vegetables', 'Meat, fish and tofu', 'Eggs and dairy', 'Dry goods and baking', 'Sauces, oils and tins', 'Spices and salt'] as const;
export function aisle(i: Ing): (typeof AISLES)[number] {
  const f = food(foodId(i)), n = (i.name ?? f.name).toLowerCase(); if (/^potatoes|^lemon$|^lime$|lemons|limes/.test(n)) return AISLES[0]; if (/paneer|butter$|ghee|whole milk/.test(n)) return AISLES[2]; if (/anchovy|sauce|pickled|mirin|vanilla|rose water|curry paste/.test(n)) return AISLES[4]; if (/dried|kasuri|bay leaf|amchur/.test(n) && f.role !== 'starch') return AISLES[5];
  switch (f.role) { case 'veg': case 'fruit': case 'aroma': case 'herb': return AISLES[0]; case 'protein': return AISLES[1]; case 'egg': case 'dairy': case 'cheese': return AISLES[2]; case 'spice': case 'salt': return AISLES[5]; case 'sauce': case 'fat': case 'liquid': case 'acid': return AISLES[4]; default: return AISLES[3]; }
}
const TAP = /^(ice-cold )?water$/;
export function shopping(r: Recipe, v: Version) { const by = new Map<string, Ing[]>(); for (const i of ingsFor(r, v)) { if (TAP.test(i.name ?? food(foodId(i)).name)) continue; const a = aisle(i); by.set(a, [...(by.get(a) ?? []), i]); } const order = AISLES as readonly string[]; return [...by.entries()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])); }

/* ---------- pots, pans and tools ---------- */
const POT: Record<string, string> = { pan: 'A wide frying pan', pot: 'A big pot with a lid', saucepan: 'A saucepan', wok: 'A wok or a wide pan', cooker: 'A pressure cooker' }, TIN: Record<string, string> = { cake: 'A round cake tin', cookies: 'A baking tray and baking paper', pizza: 'A baking stone, or a tray turned upside down', dish: 'An ovenproof dish', loaf: 'A loaf tin', rolls: 'A round or square tin', pie: 'A pie dish', tray: 'A baking tray and baking paper', ramekins: 'Ramekins or small ovenproof cups', cupcakes: 'A muffin tin and paper cases', brownies: 'A square tin, lined with paper', buns: 'A baking tray and baking paper', focaccia: 'A deep baking tray', cheesecake: 'A springform tin', pretzels: 'A baking tray and baking paper', boat: 'A baking tray and baking paper', pasties: 'A baking tray and baking paper', men: 'A baking tray and baking paper', baklava: 'A square metal tin, about 23 cm', gratin: 'Ovenproof soup bowls' };
const MIX: Record<string, string> = { whisk: 'A whisk', whip: 'A hand mixer, or a whisk and patience', cream: 'A hand mixer or a wooden spoon', beat: 'A whisk or a hand mixer', mash: 'A potato masher', blend: 'A blender', pound: 'A pestle and mortar', fold: 'A rubber spatula', rinse: 'A fine sieve', stir: 'A wooden spoon', shake: 'A big jar with a tight lid, or a cocktail shaker' };
export function equipment(r: Recipe, v: Version): string[] {
  const o = new Set<string>(); for (const st of stagesOf(r, v)) for (const s of st.steps) switch (s.a) {
    case 'measure': o.add('Kitchen scales, a jug and measuring spoons'); break; case 'cut': o.add(s.style === 'layers' ? 'A long serrated knife' : 'A sharp knife and a board'); break;
    case 'stove': o.add(POT[s.kind ?? 'pan'] ?? POT.pan); if (s.temp || s.deep) o.add('A kitchen thermometer'); if (s.ladle) o.add('A ladle'); if (s.drain) o.add('A colander'); break;
    case 'griddle': o.add(s.on === 'tawa' ? 'A tawa or a heavy flat pan' : 'A heavy frying pan'); o.add('A thin spatula'); if (s.safe) o.add('A kitchen thermometer'); break; case 'oven': o.add(TIN[s.item]); if (s.test === 'skewer') o.add('A skewer or a toothpick'); if (s.safe || s.test === 'thermo') o.add('A kitchen thermometer'); break;
    case 'mix': if (MIX[s.how]) o.add(MIX[s.how]); if (!s.vessel || s.vessel === 'bowl') o.add('A big mixing bowl'); break; case 'roll': if (s.tool !== 'hands') o.add(s.tool === 'press' ? 'A tortilla press or a rolling pin' : 'A rolling pin'); break;
    case 'spread': if (s.tool === 'brush') o.add('A pastry brush'); if (s.tool === 'torch') o.add('A kitchen blowtorch, or a very hot grill'); if (s.tool === 'spatula') o.add('A palette knife'); if (s.tool === 'sieve') o.add('A fine sieve'); break;
    case 'place': for (const i of s.items) { if (i.kind === 'rosette' || i.kind === 'swirl') o.add('A piping bag, or a freezer bag with a corner cut off'); if (i.kind === 'grate') o.add('A fine grater'); if (i.kind === 'dust') o.add('A fine sieve'); } break; case 'trace': if (s.what === 'spiral' || s.what === 'lines' || s.what === 'icing') o.add(s.what === 'lines' ? 'A piping bag with a star nozzle' : 'A piping bag, a squeezy bottle, or a freezer bag with a corner cut off'); break; case 'shape': if (s.what === 'maki') o.add('A bamboo rolling mat, or a clean towel in cling film'); break; }
  if (o.has(MIX.beat) && (o.has(MIX.whip) || o.has(MIX.whisk))) o.delete(MIX.beat); return [...o];
}

/* ---------- timers ---------- */
export interface Ring { name: string; from: number; to: number }
export function ringsFor(s: Step): Ring[] {
  switch (s.a) { case 'stove': return s.whistles || s.mins[1] < 0.4 ? [] : [{ name: s.t, from: s.mins[0], to: s.mins[1] }]; case 'oven': return [{ name: s.t, from: s.mins[0], to: s.mins[1] }];
    case 'griddle': return s.single ? [{ name: s.t, from: s.sides[0], to: s.sides[0] }] : [{ name: 'First side', from: s.sides[0], to: s.sides[0] }, { name: 'Second side', from: s.sides[1], to: s.sides[1] }]; case 'rest': return s.mins > 60 * 14 ? [] : [{ name: s.t, from: s.mins, to: s.mins }]; default: return []; }
}

/* ---------- what practice taught you ---------- */
export interface Slip { at: string; what: string; so: string; fix: string; sev: number; /** how often */ n: number; /** it did not happen the last time */ solved: boolean }
/** Mistakes from the last few rounds of this dish, newest and worst first. */
export function slips(s: Save, r: string): Slip[] {
  const a = s.log.filter((x) => x.r === r).slice(-6), m = new Map<string, Slip>(); a.forEach((x, i) => { for (const f of x.fl) { if (!f.at || f.what === 'Forgotten') continue; const k = f.at + '|' + f.what, h = m.get(k); m.set(k, { at: f.at, what: f.what, so: f.so, fix: f.fix, sev: Math.max(f.sev, h?.sev ?? 0), n: (h?.n ?? 0) + 1, solved: i < a.length - 1 }); } }); return [...m.values()].sort((x, y) => Number(x.solved) - Number(y.solved) || y.sev - x.sev || y.n - x.n);
}
/** Good enough in the game to do it at home. */
export const ready = (s: Save, r: string) => s.log.some((a) => a.r === r && !a.part && (a.m === 'learn' ? a.s >= 85 : a.s >= 72));
export const lastReal = (s: Save, r: string): RealCook | undefined => s.real.filter((a) => a.r === r).pop();
/** Stitches for cooking at home. Once per dish per day, because dinner is only dinner once. */
export const realXp = (s: Save, r: Recipe, now = Date.now()) => (s.real.some((a) => a.r === r.id && now - a.at < 12 * 3600000) ? 0 : 100 + r.level * 40);

/* ---------- reading aloud ---------- */
const WORD: [RegExp, string][] = [[/(\d)½/g, '$1 and a half'], [/(\d)¼/g, '$1 and a quarter'], [/(\d)¾/g, '$1 and three quarters'], [/(\d)⅓/g, '$1 and a third'], [/(\d)⅔/g, '$1 and two thirds'], [/½/g, 'half a'], [/¼/g, 'a quarter'], [/¾/g, 'three quarters of a'], [/⅓/g, 'a third of a'], [/⅔/g, 'two thirds of a'], [/⅛/g, 'an eighth of a'], [/°C/g, 'degrees Celsius'], [/°F/g, 'degrees Fahrenheit'], [/(\d) g\b/g, '$1 grams'], [/(\d) ml\b/g, '$1 millilitres'], [/(\d) mm\b/g, '$1 millimetres'], [/(\d) cm\b/g, '$1 centimetres']];
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
export function speak(t: string) { if (!canSpeak()) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(WORD.reduce((x, [a, b]) => x.replace(a, b), t)); u.lang = 'en-GB'; u.rate = 0.96; speechSynthesis.speak(u); } catch { /* no voice on this device */ } }
export const shush = () => { try { if (canSpeak()) speechSynthesis.cancel(); } catch { /* nothing to stop */ } };
