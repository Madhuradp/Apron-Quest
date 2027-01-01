/** Everything a player can wear, and how to earn it. */
import type { Save } from '../core/store';
import { levelAt } from '../core/score';
import { CLOTHS, Cloth } from '../art/looms';
import { RECIPES } from './index';

export type Slot = 'mascot' | 'apron' | 'hat' | 'extra';
/** ok: earned. at: how far along, and how far to go. dishes: the recipes that count */
interface Quest { ok: (s: Save) => boolean; at?: (s: Save) => [number, number]; dishes?: string[] }
export interface Item extends Quest { id: string; slot: Slot; name: string; how: string; /** a real cloth this one is drawn after */ cloth?: Cloth }
/** the different dishes on the player's log that are in this list */
const made = (s: Save, ids: string[]) => new Set(s.log.filter((a) => ids.includes(a.r)).map((a) => a.r)).size;
const some = (dishes: string[], n: number): Quest => ({ dishes, at: (s) => [made(s, dishes), n], ok: (s) => made(s, dishes) >= n });
const lv = (n: number): Quest => ({ at: (s) => [levelAt(s.xp).level, n], ok: (s) => levelAt(s.xp).level >= n });
const cat = (c: string, n: number) => some(RECIPES.filter((r) => r.cats.includes(c)).map((r) => r.id), n);
const cui = (c: string, n: number) => some(RECIPES.filter((r) => r.cuisine === c).map((r) => r.id), n);
const cuis = (c: string[], n: number) => some(RECIPES.filter((r) => c.includes(r.cuisine)).map((r) => r.id), n);
/** dishes that come from a region, going by what the recipe says */
const home = (at: RegExp, n: number) => some(RECIPES.filter((r) => at.test(r.from)).map((r) => r.id), n);
const all = (...ids: string[]) => some(ids, ids.length);
const top = (s: Save, id: string) => s.log.reduce((m, a) => (a.r === id && !a.part ? Math.max(m, a.s) : m), 0);
/** a whole dish with at least this score */
const best = (id: string, n: number): Quest => ({ dishes: [id], at: n > 1 ? (s) => [top(s, id), n] : undefined, ok: (s) => s.log.some((a) => a.r === id && a.s >= n && !a.part) });
const count = (f: (s: Save) => number, n: number): Quest => ({ at: (s) => [f(s), n], ok: (s) => f(s) >= n });
const lands = (s: Save) => new Set(s.log.map((a) => RECIPES.find((r) => r.id === a.r)?.cuisine).filter((c) => c && c !== 'Modern')).size;
const free = () => true;
const it = (slot: Slot, id: string, name: string, how = '', q: Quest | Quest['ok'] = free): Item => ({ slot, id, name, how, cloth: slot === 'apron' ? CLOTHS[id] : undefined, ...(typeof q === 'function' ? { ok: q } : q) });

export const ITEMS: Item[] = [
  it('mascot', 'cat', 'Miso the cat'), it('mascot', 'bear', 'Bao the bear'), it('mascot', 'bunny', 'Radish the bunny'),
  it('mascot', 'frog', 'Pickle the frog', 'Reach level 3', lv(3)), it('mascot', 'panda', 'Dumpling the panda', 'Cook 2 East Asian dishes', cuis(['Japanese', 'Chinese'], 2)), it('mascot', 'fox', 'Paprika the fox', 'Reach level 6', lv(6)),
  it('mascot', 'elephant', 'Laddoo the elephant', 'Cook 3 Indian dishes', cui('Indian', 3)), it('mascot', 'penguin', 'Sorbet the penguin', 'Make 3 desserts', cat('desserts', 3)), it('mascot', 'tiger', 'Masala the tiger', 'Reach level 10', lv(10)), it('mascot', 'dragon', 'Ember the little dragon', 'Get 95 or more on any dish from memory', (s) => s.log.some((a) => a.m === 'memory' && a.s >= 95)),

  it('apron', 'gingham', 'Blue gingham'), it('apron', 'butcher', 'Butcher stripe'),
  it('apron', 'denim', 'Denim', 'Cook your first dish', (s) => s.log.length >= 1), it('apron', 'trattoria', 'Trattoria check', 'Cook 3 pastas', cat('pasta', 3)), it('apron', 'lemons', 'Lemon grove', 'Reach level 4', lv(4)), it('apron', 'strawberry', 'Strawberry patch', 'Bake 2 cakes or bakes', cat('bakes', 2)),
  it('apron', 'blockprint', 'Jaipur block print', 'Cook 2 Indian dishes', cui('Indian', 2)), it('apron', 'waves', 'Indigo waves', 'Cook 2 Japanese dishes', cui('Japanese', 2)), it('apron', 'market', 'Night market', 'Cook 2 street foods', cat('street', 2)), it('apron', 'cherry', 'Black Forest', 'Get 80 or more on Black Forest cake', best('black-forest', 80)),
  it('apron', 'scorched', 'Scorched but proud', 'Burn something, three times', count((s) => s.burns, 3)), it('apron', 'flour', 'Flour-dusted linen', 'Knead 3 doughs', count((s) => s.kneads, 3)), it('apron', 'sunflower', 'Sunflower field', 'Cook on 3 different days', count((s) => new Set(s.log.map((a) => new Date(a.at).toDateString())).size, 3)), it('apron', 'patchwork', 'Patchwork week', 'Cook on 3 days in one week', (s) => s.weeks.length >= 1), it('apron', 'galaxy', 'Midnight snack', 'Reach level 8', lv(8)), it('apron', 'gold', 'Golden thread', 'Get 95 or more on 5 dishes', count((s) => new Set(s.log.filter((a) => a.s >= 95).map((a) => a.r)).size, 5)),

  // sewn for the newer dishes, see art/prints.ts
  it('apron', 'rainbow', 'Rainbow scales', 'Cook 4 dishes from Rainbow plates', cat('rainbow', 4)), it('apron', 'garden', 'Pea garden', 'Cook 4 dishes from Good for you', cat('healthy', 4)), it('apron', 'beetroot', 'Beetroot blush', 'Cook pink pasta and pink hummus', all('pink-pasta', 'pink-hummus')), it('apron', 'lollies', 'Ice lolly summer', 'Get 80 or more on rainbow fruit lollies', best('rainbow-lollies', 80)), it('apron', 'dragonfruit', 'Dragon fruit', 'Make a smoothie bowl and a chia pudding', all('smoothie-bowl', 'chia-pudding')),
  it('apron', 'noodles', 'Noodle doodle', 'Cook 5 dishes from First kitchen', cat('easy', 5)), it('apron', 'avocado', 'Avocado morning', 'Cook 6 vegan dishes', cat('vegan', 6)), it('apron', 'peacock', 'Peacock feather', 'Cook 10 vegetarian dishes', cat('veg', 10)), it('apron', 'spicebox', 'Spice box', 'Cook 8 Indian dishes', cui('Indian', 8)), it('apron', 'chaat', 'Chaat cart', 'Cook pani puri, pav bhaji and sprouts chaat', all('pani-puri', 'pav-bhaji', 'sprouts-chaat')), it('apron', 'jalebi', 'Jalebi swirl', 'Get 80 or more on jalebi', best('jalebi', 80)), it('apron', 'marigold', 'Marigold garland', 'Cook 4 dishes from Festival sweets', cat('festival', 4)),
  it('apron', 'sakura', 'Sakura picnic', 'Make onigiri, takoyaki and soufflé pancakes', all('onigiri', 'takoyaki', 'souffle-pancakes')), it('apron', 'boba', 'Bubble tea', 'Get 80 or more on bubble tea', best('bubble-tea', 80)), it('apron', 'bojagi', 'Bojagi patchwork', 'Get 80 or more on bibimbap', best('bibimbap', 80)), it('apron', 'lotus', 'Lotus pond', 'Cook pho and summer rolls', all('pho', 'summer-rolls')), it('apron', 'waxprint', 'Lagos wax print', 'Get 80 or more on jollof rice', best('jollof-rice', 80)), it('apron', 'fiesta', 'Paper fiesta', 'Cook 3 Mexican dishes', cui('Mexican', 3)),
  it('apron', 'aegean', 'Aegean olive', 'Get 80 or more on Greek salad', best('greek-salad', 80)), it('apron', 'tulips', 'Istanbul tulips', 'Cook baklava and red lentil soup', all('baklava', 'lentil-soup')), it('apron', 'sevilla', 'Sevilla tiles', 'Cook paella and churros', all('paella', 'churros')), it('apron', 'seaside', 'Seaside supper', 'Cook fish and chips and the rainbow salmon tray', all('fish-and-chips', 'salmon-traybake')), it('apron', 'pretzel', 'Pretzel check', 'Get 80 or more on soft pretzels', best('pretzels', 80)), it('apron', 'gingerbread', 'Gingerbread winter', 'Get 80 or more on gingerbread', best('gingerbread', 80)), it('apron', 'postcards', 'Postcards home', 'Cook dishes from 10 parts of the world', count(lands, 10)),

  // after traditional cloth, see art/looms.ts. The more you cook from a place, the more of its cloth you learn
  it('apron', 'asanoha', 'Hemp leaf sashiko', 'Cook 5 Japanese dishes', cui('Japanese', 5)), it('apron', 'calico', 'Nantong blue calico', 'Get 80 or more on egg fried rice', best('egg-fried-rice', 80)), it('apron', 'taiwanflower', 'Taiwan flower cloth', 'Get 90 or more on bubble tea', best('bubble-tea', 90)), it('apron', 'khit', 'Isan khit weave', 'Cook 3 Thai dishes', cui('Thai', 3)),
  it('apron', 'ajrakh', 'Ajrakh stars', 'Cook 5 Indian dishes', cui('Indian', 5)), it('apron', 'bandhani', 'Bandhani dots', 'Cook 12 Indian dishes', cui('Indian', 12)), it('apron', 'patola', 'Patan patola', 'Cook 18 Indian dishes', cui('Indian', 18)), it('apron', 'phulkari', 'Phulkari flowers', 'Cook 4 dishes from Punjab', home(/Punjab/, 4)), it('apron', 'kanchi', 'Kanchipuram silk', 'Cook masala dosa and ragi dosa', all('masala-dosa', 'ragi-dosa')), it('apron', 'paithani', 'Paithani peacock', 'Cook 4 dishes from Maharashtra', home(/Maharashtra|Mumbai/, 4)),
  it('apron', 'kilim', 'Anatolian kilim', 'Get 90 or more on baklava', best('baklava', 90)), it('apron', 'khayamiya', 'Cairo tentmaker', 'Cook falafel and pink hummus', all('falafel', 'pink-hummus')), it('apron', 'adire', 'Adire indigo', 'Get 90 or more on jollof rice', best('jollof-rice', 90)), it('apron', 'supra', 'Georgian supra', 'Get 80 or more on khachapuri', best('khachapuri', 80)),
  it('apron', 'perugia', 'Perugia linen', 'Cook 5 Italian dishes', cui('Italian', 5)), it('apron', 'flame', 'Florentine flame', 'Cook 9 Italian dishes', cui('Italian', 9)), it('apron', 'provence', 'Provence print', 'Cook 3 French dishes', cui('French', 3)), it('apron', 'toile', 'Toile de Jouy', 'Cook 6 French dishes', cui('French', 6)), it('apron', 'tartan', 'Scottish tartan', 'Cook 3 British dishes', cui('British', 3)), it('apron', 'rolakan', 'Skåne star', 'Get 80 or more on cinnamon rolls', best('cinnamon-rolls', 80)), it('apron', 'blaudruck', 'Blaudruck flowers', 'Cook 3 German dishes', cui('German', 3)),
  it('apron', 'feedsack', 'Flour sack flowers', 'Get 80 or more on crazy cake', best('crazy-cake', 80)), it('apron', 'starquilt', 'Star quilt', 'Cook 5 American dishes', cui('American', 5)), it('apron', 'bandana', 'Cowboy bandana', 'Cook bean chilli and stuffed peppers', all('bean-chilli', 'stuffed-peppers')), it('apron', 'poncho', 'Poncho of Salta', 'Get 80 or more on empanadas', best('empanadas', 80)), it('apron', 'chita', 'Chita flowers', 'Get 80 or more on a smoothie bowl', best('smoothie-bowl', 80)),
  it('apron', 'world', 'The whole wide world', 'Cook dishes from 18 parts of the world', count(lands, 18)),

  it('hat', 'none', 'No hat'), it('hat', 'toque', 'Chef hat'), it('hat', 'scarf', 'Head scarf', 'Cook your second dish', (s) => s.log.length >= 2), it('hat', 'straw', 'Straw hat', 'Make a soup or salad', cat('soups', 1)), it('hat', 'beret', 'Beret', 'Cook a French dish', cui('French', 1)), it('hat', 'pot', 'Saucepan helmet', 'Let something burn', (s) => s.burns >= 1), it('hat', 'toast', 'Toast hat', 'Make 2 breakfasts', cat('breakfast', 2)),
  it('hat', 'cherryhat', 'Cherry on top', 'Finish a Black Forest cake', best('black-forest', 1)), it('hat', 'mushroom', 'Mushroom cap', 'Cook mushroom risotto', best('mushroom-risotto', 1)), it('hat', 'flower', 'Flower crown', 'Cook 10 dishes', count((s) => s.log.length, 10)), it('hat', 'pagri', 'Celebration pagri', 'Cook chicken biryani or butter chicken', { dishes: ['chicken-biryani', 'butter-chicken'], ok: (s) => best('chicken-biryani', 1).ok(s) || best('butter-chicken', 1).ok(s) }), it('hat', 'egg', 'Fried egg', 'Crack 12 eggs', count((s) => s.eggs, 12)), it('hat', 'wizard', 'Kitchen wizard', 'Cook 3 dishes from memory', count((s) => s.log.filter((a) => a.m === 'memory').length, 3)), it('hat', 'laurel', 'Laurel wreath', 'Cook 5 different dishes for real', count((s) => new Set(s.real.map((a) => a.r)).size, 5)), it('hat', 'crown', 'Crown of spoons', 'Cook 25 different dishes', count((s) => new Set(s.log.map((a) => a.r)).size, 25)),

  it('extra', 'none', 'Nothing'), it('extra', 'spoon', 'Wooden spoon'), it('extra', 'whisk', 'Whisk', 'Whip or whisk 5 times', count((s) => s.whisks, 5)), it('extra', 'glasses', 'Round glasses', 'Read a full recipe', (s) => s.reads >= 1), it('extra', 'scarfneck', 'Neckerchief', 'Try 3 instructors', count((s) => s.tried.length, 3)), it('extra', 'goggles', 'Onion goggles', 'Chop 8 things', count((s) => s.chops, 8)), it('extra', 'headphones', 'Headphones', 'Cook with Jax', (s) => s.tried.includes('jax')), it('extra', 'bow', 'Red bow', 'Reach level 5', lv(5)), it('extra', 'goldspoon', 'Golden spoon', 'Cook a dish for real, at home', (s) => s.real.length >= 1), it('extra', 'medal', 'Improvement medal', 'Beat your own score by 20', (s) => improved(s) >= 20),
];
export function improved(s: Save) { let top = 0; const first: Record<string, number> = {}; for (const a of s.log) { const k = a.r + a.v; if (first[k] == null) first[k] = a.s; else top = Math.max(top, a.s - first[k]); } return top; }
export const item = (slot: Slot, id: string) => ITEMS.find((i) => i.slot === slot && i.id === id);
export const owned = (s: Save, i: Item) => i.ok === free || s.won.includes(i.slot + ':' + i.id);
/** Items this save has just earned. */
export const newlyWon = (s: Save) => ITEMS.filter((i) => i.ok !== free && !s.won.includes(i.slot + ':' + i.id) && i.ok(s));

/** how far along, 0 to 1 */
export const along = (s: Save, i: Item) => { const q = i.at?.(s); return q ? Math.min(1, q[0] / q[1]) : 0; };
/** what this dish would bring closer if it were cooked well now: the nearest first */
export function helps(s: Save, id: string) { const then = { ...s, log: [...s.log, { r: id, s: 100 } as Save['log'][number]] }; return ITEMS.filter((i) => i.dishes?.includes(id) && !owned(s, i) && (i.ok(then) || along(then, i) > along(s, i))).sort((a, b) => along(s, b) - along(s, a) || a.dishes!.length - b.dishes!.length); }
/** the dishes that would still count, the easiest first */
export const left = (s: Save, i: Item) => { const l = i.dishes ?? [], open = l.length === 1 ? l : l.filter((d) => !s.log.some((a) => a.r === d)), lev = (d: string) => RECIPES.find((r) => r.id === d)!.level; return [...open].sort((a, b) => lev(a) - lev(b)); };
/** Puts everything that has been earned into the wardrobe. Change the save with this inside update(). */
export function collect(s: Save): Item[] { const w = newlyWon(s), k = w.map((i) => i.slot + ':' + i.id); if (w.length) { s.won = [...s.won, ...k]; s.fresh = [...s.fresh, ...k]; } return w; }
