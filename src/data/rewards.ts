/** Everything a player can wear, and how to earn it. */
import type { Save } from '../core/store';
import { levelAt } from '../core/score';
import { RECIPES } from './index';

export type Slot = 'mascot' | 'apron' | 'hat' | 'extra';
export interface Item { id: string; slot: Slot; name: string; how: string; ok: (s: Save) => boolean; }
const lv = (n: number) => (s: Save) => levelAt(s.xp).level >= n;
const cat = (c: string, n: number) => (s: Save) => new Set(s.log.filter((a) => RECIPES.find((r) => r.id === a.r)?.cats.includes(c)).map((a) => a.r)).size >= n;
const cui = (c: string, n: number) => (s: Save) => new Set(s.log.filter((a) => RECIPES.find((r) => r.id === a.r)?.cuisine === c).map((a) => a.r)).size >= n;
const best = (id: string, n: number) => (s: Save) => s.log.some((a) => a.r === id && a.s >= n && !a.part);
const free = () => true;
const it = (slot: Slot, id: string, name: string, how = '', ok: Item['ok'] = free): Item => ({ slot, id, name, how, ok });

export const ITEMS: Item[] = [
  it('mascot', 'cat', 'Miso the cat'), it('mascot', 'bear', 'Bao the bear'), it('mascot', 'bunny', 'Radish the bunny'),
  it('mascot', 'frog', 'Pickle the frog', 'Reach level 3', lv(3)), it('mascot', 'panda', 'Dumpling the panda', 'Cook 2 East Asian dishes', (s) => cui('Japanese', 1)(s) && cui('Chinese', 1)(s) || cui('Japanese', 2)(s)), it('mascot', 'fox', 'Paprika the fox', 'Reach level 6', lv(6)),
  it('mascot', 'elephant', 'Laddoo the elephant', 'Cook 3 Indian dishes', cui('Indian', 3)), it('mascot', 'penguin', 'Sorbet the penguin', 'Make 3 desserts', cat('desserts', 3)), it('mascot', 'tiger', 'Masala the tiger', 'Reach level 10', lv(10)), it('mascot', 'dragon', 'Ember the little dragon', 'Get 95 or more on any dish from memory', (s) => s.log.some((a) => a.m === 'memory' && a.s >= 95)),

  it('apron', 'gingham', 'Blue gingham'), it('apron', 'butcher', 'Butcher stripe'),
  it('apron', 'denim', 'Denim', 'Cook your first dish', (s) => s.log.length >= 1), it('apron', 'trattoria', 'Trattoria check', 'Cook 3 pastas', cat('pasta', 3)), it('apron', 'lemons', 'Lemon grove', 'Reach level 4', lv(4)), it('apron', 'strawberry', 'Strawberry patch', 'Bake 2 cakes or bakes', cat('bakes', 2)),
  it('apron', 'blockprint', 'Jaipur block print', 'Cook 2 Indian dishes', cui('Indian', 2)), it('apron', 'waves', 'Indigo waves', 'Cook 2 Japanese dishes', cui('Japanese', 2)), it('apron', 'market', 'Night market', 'Cook 2 street foods', cat('street', 2)), it('apron', 'cherry', 'Black Forest', 'Get 80 or more on Black Forest cake', best('black-forest', 80)),
  it('apron', 'scorched', 'Scorched but proud', 'Burn something, three times', (s) => s.burns >= 3), it('apron', 'flour', 'Flour-dusted linen', 'Knead 3 doughs', (s) => s.kneads >= 3), it('apron', 'sunflower', 'Sunflower field', 'Cook on 3 different days', (s) => new Set(s.log.map((a) => new Date(a.at).toDateString())).size >= 3), it('apron', 'patchwork', 'Patchwork week', 'Cook on 3 days in one week', (s) => s.weeks.length >= 1), it('apron', 'galaxy', 'Midnight snack', 'Reach level 8', lv(8)), it('apron', 'gold', 'Golden thread', 'Get 95 or more on 5 dishes', (s) => new Set(s.log.filter((a) => a.s >= 95).map((a) => a.r)).size >= 5),

  it('hat', 'none', 'No hat'), it('hat', 'toque', 'Chef hat'), it('hat', 'scarf', 'Head scarf', 'Cook your second dish', (s) => s.log.length >= 2), it('hat', 'straw', 'Straw hat', 'Make a soup or salad', cat('soups', 1)), it('hat', 'beret', 'Beret', 'Cook a French dish', cui('French', 1)), it('hat', 'pot', 'Saucepan helmet', 'Let something burn', (s) => s.burns >= 1), it('hat', 'toast', 'Toast hat', 'Make 2 breakfasts', cat('breakfast', 2)),
  it('hat', 'cherryhat', 'Cherry on top', 'Finish a Black Forest cake', best('black-forest', 1)), it('hat', 'mushroom', 'Mushroom cap', 'Cook mushroom risotto', best('mushroom-risotto', 1)), it('hat', 'flower', 'Flower crown', 'Cook 10 dishes', (s) => s.log.length >= 10), it('hat', 'pagri', 'Celebration pagri', 'Cook chicken biryani or butter chicken', (s) => best('chicken-biryani', 1)(s) || best('butter-chicken', 1)(s)), it('hat', 'egg', 'Fried egg', 'Crack 12 eggs', (s) => s.eggs >= 12), it('hat', 'wizard', 'Kitchen wizard', 'Cook 3 dishes from memory', (s) => s.log.filter((a) => a.m === 'memory').length >= 3), it('hat', 'laurel', 'Laurel wreath', 'Cook 5 different dishes for real', (s) => new Set(s.real.map((a) => a.r)).size >= 5), it('hat', 'crown', 'Crown of spoons', 'Cook 25 different dishes', (s) => new Set(s.log.map((a) => a.r)).size >= 25),

  it('extra', 'none', 'Nothing'), it('extra', 'spoon', 'Wooden spoon'), it('extra', 'whisk', 'Whisk', 'Whip or whisk 5 times', (s) => s.whisks >= 5), it('extra', 'glasses', 'Round glasses', 'Read a full recipe', (s) => s.reads >= 1), it('extra', 'scarfneck', 'Neckerchief', 'Try 3 instructors', (s) => s.tried.length >= 3), it('extra', 'goggles', 'Onion goggles', 'Chop 8 things', (s) => s.chops >= 8), it('extra', 'headphones', 'Headphones', 'Cook with Jax', (s) => s.tried.includes('jax')), it('extra', 'bow', 'Red bow', 'Reach level 5', lv(5)), it('extra', 'goldspoon', 'Golden spoon', 'Cook a dish for real, at home', (s) => s.real.length >= 1), it('extra', 'medal', 'Improvement medal', 'Beat your own score by 20', (s) => improved(s) >= 20),
];
export function improved(s: Save) { let top = 0; const first: Record<string, number> = {}; for (const a of s.log) { const k = a.r + a.v; if (first[k] == null) first[k] = a.s; else top = Math.max(top, a.s - first[k]); } return top; }
export const item = (slot: Slot, id: string) => ITEMS.find((i) => i.slot === slot && i.id === id);
export const owned = (s: Save, i: Item) => i.ok === free || s.won.includes(i.slot + ':' + i.id);
/** Items this save has just earned. */
export const newlyWon = (s: Save) => ITEMS.filter((i) => i.ok !== free && !s.won.includes(i.slot + ':' + i.id) && i.ok(s));
