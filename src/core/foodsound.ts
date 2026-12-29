/** What food sounds like. Every ingredient has a feel (powder, grain, leaf, thick liquid …), and every action asks for the sound of that feel. */
import { food } from '../art/foods';
import { clamp } from './util';
import { Loop, loop, play, sfx, stroke } from './sound';
export type Feel = 'powder' | 'fine' | 'grain' | 'dry' | 'liquid' | 'thick' | 'oil' | 'butter' | 'leaf' | 'shred' | 'soft' | 'firm' | 'dough' | 'egg' | 'citrus';
const list = (f: Feel, s: string) => s.split(' ').map((k) => [k, f] as const);
/** where the picture type alone would give the wrong idea */
const SPECIAL: Record<string, Feel> = Object.fromEntries([
  ...list('fine', 'sugar salt brownsugar palmsugar yeast semolina chilliflakes oregano pepper sesame tea breadcrumbs pinchsalt sprinkles saffron blacksalt'), ...list('grain', 'poha pinenuts wholespices cardamom staranise raisins'),
  ...list('dry', 'macaroni penne quinoa redlentils chia kidneybeans blackbeans spaghetti walnuts cashews pistachios peanuts chocchips darkchocolate biscuits cinnamonstick peas friedonions lasagnesheets croutons chickpeas tapioca ice mussels tortillachips puri curryroux'), ...list('oil', 'oil oliveoil sesameoil chillioil ghee'), ...list('butter', 'butter'),
  ...list('thick', 'yogurt honey ketchup mayo mustard mascarpone creamcheese currypaste pesto dosabatter coconutcream passata tinnedtomatoes ragu maple tamarind gingergarlic caesardressing mash curd ricotta tomatopaste sourcream oystersauce salsa gochujang tahini takosauce goldensyrup hummus'), ...list('citrus', 'lemon lime'),
  ...list('leaf', 'cabbage beansprouts nori coriander parsley chives springonion kasurimethi rosemary thyme sage lemongrass bayleaf dill bonito aonori filo'), ...list('dough', 'pizzadough piecrust samosasheets freshpasta gnocchi gyozawrappers naan'), ...list('soft', 'cookedrice scrambled mozzarella ramennoodles ricenoodles tagliatelle anchovies tuna benishoga octopus falafel jalebi churros'),
  ...list('firm', 'onion onionslices redonion shallot carrot celery potato mushroom pepperred capsicum courgette aubergine cucumber radish greenbeans olives pickles apple garlic ginger greenchilli redchilli jalapeno bread sponge bun tortillas cupcakes ladyfingers marshmallows scotchbonnet beefbones fries'),
]);
const BY_PIC: Record<string, Feel> = { pool: 'liquid', powder: 'powder', seed: 'grain', grain: 'grain', bean: 'grain', bit: 'shred', leaf: 'leaf', sprout: 'leaf', shred: 'shred', pat: 'butter', mac: 'dry', long: 'dry', stick: 'dry', egg: 'egg' };
export const feel = (id: string): Feel => SPECIAL[id] ?? BY_PIC[food(id).p] ?? 'soft';
/** hot liquids sound darker than cold ones, because the bubbles in them are bigger */
const HOT = new Set(['coffee', 'stock']);

const POUR: Record<Feel, [Loop, number, number]> = { powder: ['powder', 1, 1], fine: ['fine', 1, 1], grain: ['grain', 1, 1], dry: ['dry', 1, 1], liquid: ['water', 1, 1], thick: ['thick', 1, 1], oil: ['water', 0.45, 0.8], butter: ['mush', 0.6, 0.9], leaf: ['leaf', 1, 1], shred: ['shred', 1, 1], soft: ['mush', 0.7, 1], firm: ['dry', 0.4, 0.75], dough: ['mush', 0.6, 0.8], egg: ['thick', 1, 1.1], citrus: ['water', 0.5, 1.1] };
let pouring: Loop | null = null;
/** a steady pour. flow 0 to 1, full 0 to 1: the note of the vessel climbs as it fills */
export function pour(id: string | null, flow: number, full = 0, hot = false) {
  if (!id || flow <= 0) { if (pouring) { loop(pouring, 0); pouring = null; } return; }
  const f = feel(id), [n, v, rate] = POUR[f], wet = n === 'water'; if (pouring && pouring !== n) loop(pouring, 0); pouring = n;
  loop(n, (0.55 + 0.45 * flow) * v, { rate: rate * (0.94 + 0.12 * flow), ring: wet || n === 'grain' || n === 'dry' ? 420 * 3.4 ** clamp(full) : 0, dull: f === 'oil' ? 1500 : hot || HOT.has(id) ? 3000 : wet ? 9000 : 12000 });
}
const TIP: Record<Feel, string> = { powder: 'puff', fine: 'tipfine', grain: 'tipgrain', dry: 'tipdry', liquid: 'drizzle', thick: 'blob', oil: 'oil', butter: 'pat', leaf: 'leaf', shred: 'cheese', soft: 'wet', firm: 'veg', dough: 'pat', egg: 'set', citrus: 'squeeze' };
/** a spoonful, a piece or a small bowl of it lands in a dry bowl */
export function tip(id: string, v = 1, at = 0) { play(TIP[feel(id)], v, 0.08, at); }
/** dug out of the jar with a measuring spoon, then tipped in */
export function spoonful(id: string) { const f = feel(id); if (f === 'liquid' || f === 'oil' || f === 'thick' || f === 'citrus') tip(id); else { play('scoop', 0.7, 0.1); tip(id, 1, 0.2); } }
/** a pinch between the fingers, or a turn of the pepper mill */
export function pinch(id: string) { const f = feel(id); if (id === 'pepper') play('mill', 0.9, 0.06); else if (f === 'fine' || f === 'powder' || f === 'grain') play('shake', 1, 0.08); else tip(id, 0.8); }
/** ingredients go into a pan or pot. wet: there is liquid in it, hot: it is hot enough to sizzle, deep: it is full of hot fat */
export function toPan(id: string, o: { wet: boolean; hot: boolean; deep?: boolean }) {
  if (id === 'saffron') { play('drizzle', 0.5); return; } // it goes in with its warm milk
  const f = feel(id), juicy = !(f === 'oil' || f === 'powder' || f === 'fine' || f === 'grain' || f === 'dry');
  if (o.deep) { play('splish', 0.8, 0.1); play('deglaze', 0.75, 0.08, 0.03); return; }
  if (o.wet) { if (f === 'powder' || f === 'fine' || f === 'leaf' || f === 'liquid' || f === 'oil' || f === 'thick' || f === 'citrus') tip(id, f === 'powder' ? 0.7 : 1); else for (let i = 0, n = f === 'dry' || f === 'grain' ? 4 : 2; i < n; i++) play('splish', 0.85 - i * 0.15, 0.16, i * 0.085); return; }
  if (['long', 'mac', 'ribbon', 'noodle'].includes(food(id).p)) { play('wet', 1, 0.1); play('wet', 0.6, 0.12, 0.12); if (o.hot) play('sear', 0.8, 0.07, 0.05); return; } // pasta that goes into a pan of sauce is cooked and soft
  if (f === 'liquid' && o.hot) { play('drizzle', 0.6); play('deglaze', 1, 0.05, 0.04); return; }
  if (f === 'grain' || f === 'dry') play('pan', 1, 0.08); else tip(id); if (o.hot) play('sear', juicy ? 1 : 0.35, 0.07, 0.05);
}
/** the knife: what it goes through matters more than the knife */
const CUT: [string, string][] = [['crisp', 'onion shallot carrot celery cabbage pepperred apple springonion greenbeans lemongrass ginger lettuce cucumber scotchbonnet radish'], ['snap', 'darkchocolate walnuts cashews peanuts pistachios biscuits'], ['crust', 'bread'], ['meat', 'katsu cod octopus bacon beefsirloin chicken salmon guanciale tofu paneer feta freshpasta gnocchi piecrust pizzadough cookedrice sponge']];
export function chop(id: string, style: string) { if (id === 'darkchocolate' && style !== 'mince') { play(style === 'portion' ? 'meat' : 'mince', 1, 0.07); return; } play(CUT.find(([, l]) => l.split(' ').includes(id))?.[0] ?? (style === 'mince' ? 'mince' : 'soft'), 1, 0.07); }
/** picked up from the shelf: a paper bag, a jar, a bunch of herbs */
export function grab(id: string) { const f = feel(id); if (f === 'powder' || f === 'dry' || f === 'grain') play('packet', 1, 0.08); else if (f === 'leaf') play('leaf', 1, 0.08); else if (f === 'butter' || f === 'shred') play('foil', 1, 0.08); else if (f === 'fine' || f === 'liquid' || f === 'oil' || f === 'thick') play('jar', 1, 0.08); else play('set', 1, 0.1); }
/** a tool or a hand moves through something, as loud as it is quick. speed 0 to 1 */
export function rub(n: Loop, speed: number, v = 1, rate = 1, dull = 13000) { if (v > 0.04) stroke(n, (0.4 + 0.6 * clamp(speed)) * v, { rate: rate * (0.86 + 0.3 * clamp(speed)), dull }); }
/** mixing: the tool, and how wet or stiff it is by now. t is how far along, 0 to 1 */
export function mixing(how: string, tex: string, where: string, t: number, speed: number, first?: string) {
  const k = clamp(t), f = first ? feel(first) : null;
  if (how === 'whisk' || how === 'beat' || how === 'whip') { const stiff = how === 'whip' ? k : tex === 'cream' ? 0.6 + 0.3 * k : k * 0.25; if (tex !== 'cream' || how === 'whip') rub('whisk', speed, 0.95 - 0.35 * stiff, 1.08 - 0.12 * stiff, 12000 - 8500 * stiff); rub(stiff > 0.55 ? 'mush' : 'batter', speed, 0.55 + 0.2 * stiff, 1.05 - 0.2 * stiff); }
  else if (how === 'cream') { rub('mush', speed, 0.8, 0.95 - 0.1 * k, 7000 - 3000 * k); rub('fine', speed, 0.55 * (1 - k), 0.8); }
  else if (how === 'fold') { rub(tex === 'pieces' || tex === 'dough' ? 'mush' : 'smear', speed, tex === 'pieces' ? 0.6 : 0.85, 0.9); }
  else if (how === 'bring') { rub('rub', speed, 0.8 * (1 - k)); rub('mush', speed, 0.3 + 0.45 * k, 0.85); }
  else if (how === 'shake') { rub('water', speed, 0.75, 1.15); rub('dry', speed, 0.5, 1.35, 9500); }
  else if (how === 'knead') rub('rub', speed, 0.55, 0.8, 6000);
  else if (how === 'rub') { if (f === 'soft') rub('mush', speed, 0.6, 1.1); else rub('rub', speed, 1, 1.05); }
  else if (how === 'rinse') rub('rinse', speed, f === 'leaf' ? 1 : 0.9);
  else if (how === 'toss') { if (tex === 'salad') rub('leaf', speed, 1, 0.95); else { if (first === 'bread') rub('dry', speed, 0.5, 0.85, 7000); else rub('mush', speed, 0.8); if (where === 'pan') rub('panscrape', speed, 0.55); } }
  else { const thick = tex === 'paste' || tex === 'dough'; if (!thick) rub('stir', speed, where === 'pan' ? 0.6 : 0.85); rub(thick ? 'mush' : 'batter', speed, thick ? 0.9 : 0.75, tex === 'dough' ? 0.8 : 1); }
}
/** a layer goes on a stack */
export function lay(tex: string, id?: string) {
  if (tex === 'liquid') play('drizzle', 1, 0.06); else if (tex === 'smooth') play('blob', 1, 0.1); else if (tex === 'leaf' || tex === 'dust') tip(id ?? 'mint'); else if (tex === 'sheet' || tex === 'sponge' || tex === 'bun' || tex === 'bunbase') play('pat', 0.8, 0.1); else if (tex === 'patty') { play('wet', 1, 0.1); play('pat', 0.7, 0.08, 0.03); } else if (tex === 'finger') play('set', 1, 0.1); else if (tex === 'rice') play('wet', 0.8, 0.15); else tip(id && food(id) ? id : 'ragu');
}
/** a topping is put down, one piece at a time */
export function putDown(id: string, kind?: string) {
  if (kind === 'rosette' || kind === 'swirl' || kind === 'spoon') play('blob', kind === 'spoon' ? 1 : 0.7, 0.12); else if (kind === 'dimple') play('thump', 0.6, 0.12); else if (kind === 'ballraw') play('pat', 0.9, 0.1); else if (kind === 'shaving') play('cheese', 0.9, 0.12);
  else { const f = feel(id); if (f === 'leaf') play('leaf', 0.9, 0.1); else if (f === 'soft' && id !== 'feta') play('wet', 0.75, 0.14); else if (f === 'soft' || f === 'firm' || f === 'citrus' || f === 'grain') play('set', 0.9, 0.12); else if (f === 'dry') play('shake', 0.9, 0.12); else tip(id, 0.8); }
}
let far = 0;
/** toppings that go on in one long move: drizzled, sifted, grated, scattered. moved is how far the hand went, in picture units */
export function scatter(id: string, kind: string, moved: number) {
  const f = feel(id), q = clamp(moved / 60); far += moved;
  const now = (every: number) => { if (far < every) return false; far = 0; return true; };
  if (kind === 'drizzle') { if (f === 'thick') rub('thick', q, 0.8, 1.15); else rub('water', q, f === 'oil' ? 0.34 : 0.45, f === 'oil' ? 0.85 : 1.1, f === 'oil' ? 1500 : 7000); }
  else if (kind === 'pinchsalt') { if (now(150)) play('shake', 0.9, 0.12); }
  else if (f === 'leaf' || id === 'saffron') { if (now(170)) play('leaf', id === 'saffron' ? 0.35 : 0.8, 0.14); }
  else if (kind === 'grate') { if (f === 'shred') rub('grate', q, 0.9); else rub('grain', q, 0.4, 1.2); }
  else if (f === 'powder' || id === 'sugar') rub('sieve', q, 0.85); else if (now(130)) play(id === 'pepper' ? 'mill' : 'shake', 0.9, 0.12);
}
export { sfx };
