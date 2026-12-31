import type { Role } from '../art/foods';

export type Unit = 'g' | 'ml' | 'tsp' | 'tbsp' | 'pc' | 'pinch';
/** learn = every instruction and gauge. practice = short titles, hints on request. memory = you decide what comes next. */
export type Mode = 'learn' | 'practice' | 'memory';
/** m measuring, t timing and heat, k technique, f following the recipe, p presentation */
export type Crit = 'm' | 't' | 'k' | 'f' | 'p';
export const CRIT: Record<Crit, string> = { m: 'Measuring', t: 'Timing and heat', k: 'Technique', f: 'Following the recipe', p: 'Presentation' };
export type Skill = 'measuring' | 'knife' | 'heat' | 'baking' | 'dough' | 'mixing' | 'shaping' | 'seasoning' | 'plating' | 'patience';
export const SKILL: Record<Skill, string> = { measuring: 'Measuring', knife: 'Knife work', heat: 'Stove control', baking: 'Baking', dough: 'Dough', mixing: 'Mixing and whisking', shaping: 'Shaping', seasoning: 'Seasoning', plating: 'Plating and decorating', patience: 'Waiting well' };

export interface Ing {
  /** key used by the steps */ k: string;
  /** picture and name to use, when it differs from the key */ f?: string;
  n: number; u: Unit; alt?: string; name?: string; prep?: string; role?: Role;
  /** what happens to the dish without it / with too much / too little */
  no?: string; over?: string; under?: string;
  /** made in an earlier stage; only gathered when a version buys it */ made?: boolean;
}
export type Amt = string | [string, number];
/** Text for a mistake: what it does to the dish, and how to avoid it next time. */
export type Bad = Partial<Record<'over' | 'under' | 'hot' | 'cold' | 'stir' | 'uneven' | 'fast' | 'lumps' | 'thick' | 'thin' | 'leak' | 'order' | 'soggy' | 'dry', string | [string, string]>>;

interface Base {
  /** short title */ t: string;
  /** the full instruction */ say: string;
  /** what it should look, smell or feel like when it is right */ cue?: string;
  /** the reason behind it */ why?: string;
  bad?: Bad;
}
export interface GatherStep extends Base { a: 'gather' }
export interface MeasureStep extends Base { a: 'measure'; items: Amt[]; auto?: Amt[]; into?: 'bowl' | 'jug' }
export interface CutStep extends Base { a: 'cut'; k: string; style: 'slice' | 'dice' | 'mince' | 'strips' | 'portion' | 'layers'; mm: number; len?: number; as?: CutArt; also?: string[]; pieces?: number }
export type CutArt = 'round' | 'long' | 'clove' | 'bunch' | 'slab' | 'dough' | 'log' | 'rope' | 'spiral' | 'maki' | 'sponge' | 'loaf' | 'tray';
export type Goal = 'soft' | 'golden' | 'brown' | 'crisp' | 'simmer' | 'thick' | 'boil' | 'aldente' | 'melt' | 'amber' | 'float' | 'set' | 'pop' | 'fragrant' | 'wilt' | 'warm' | 'dry' | 'glossy' | 'curdle' | 'tender';
export interface StoveStep extends Base {
  a: 'stove'; in: string; kind?: 'pan' | 'pot' | 'saucepan' | 'wok' | 'cooker'; clear?: boolean;
  /** tapped in one after another at the start */ add?: Amt[];
  heat: [number, number]; mins: [number, number]; secs?: number;
  /** 0 leave it alone, 1 now and then, 2 often, 3 all the time */ stir?: 0 | 1 | 2 | 3;
  goal: Goal; /** colour position of the pieces when done, 0 raw .. 3 brown */ to?: number; only?: string[];
  liq?: { c: string; end?: string; lvl?: number; endLvl?: number; thick?: number; endThick?: number } | null;
  /** fat goes in first and has to be hot */ oil?: string | false; deep?: boolean;
  /** keep it between these temperatures */ temp?: [number, number]; lid?: boolean; ladle?: { k: string; n: number; ml: number }; whistles?: number; rise?: boolean; end?: string; drain?: boolean; out?: boolean; boilFirst?: boolean; /** the step before piped it straight into the hot fat, so it is in the pan already */ ready?: boolean;
  /** the pan must have cooled below this before the first thing goes in (carbonara!) */ cool?: number; /** colour the added food starts at, 1 for already cooked */ at?: number; /** draw an ingredient as something else, eggs as scrambled for example */ as?: Record<string, string>;
}
export type FlipShape = 'pancake' | 'crepe' | 'patty' | 'chicken' | 'tortilla' | 'naan' | 'paratha' | 'sandwich' | 'bun' | 'toast' | 'paneer' | 'dosa' | 'round' | 'gyoza' | 'egg' | 'bacon' | 'souffle' | 'tako';
export interface GriddleStep extends Base { a: 'griddle'; k: string; shape: FlipShape; n: number; heat: [number, number]; sides: [number, number]; secs?: number; press?: boolean; fat?: string; pour?: number; on?: 'pan' | 'tawa'; add?: Amt[]; safe?: number; /** thicker than usual: 2 = twice */ thick?: number; /** cooked on one side only */ single?: boolean }
export type OvenItem = 'cake' | 'cookies' | 'pizza' | 'dish' | 'loaf' | 'rolls' | 'pie' | 'tray' | 'ramekins' | 'cupcakes' | 'brownies' | 'buns' | 'focaccia' | 'cheesecake' | 'pretzels' | 'boat' | 'pasties' | 'men' | 'baklava' | 'gratin';
export interface OvenStep extends Base { a: 'oven'; item: OvenItem; c: number; mins: [number, number]; secs?: number; test?: 'skewer' | 'look' | 'jiggle' | 'thermo' | 'tap'; hue?: [string, string, string]; rise?: number; safe?: number; ings?: string[] }
export type MixHow = 'whisk' | 'stir' | 'fold' | 'cream' | 'whip' | 'knead' | 'mash' | 'rub' | 'blend' | 'pound' | 'toss' | 'rinse' | 'beat' | 'bring' | 'shake';
export interface MixStep extends Base {
  a: 'mix'; how: MixHow; add?: Amt[]; looks: string[]; stop?: [number, number]; secs?: number; hue?: [string, string]; tex?: 'dough' | 'batter' | 'cream' | 'crumbs' | 'paste' | 'salad' | 'pieces' | 'water' | 'pasta'; vessel?: 'bowl' | 'board' | 'blender' | 'mortar' | 'pan' | 'jar'; offHeat?: boolean; bits?: string[]; /** whole eggs lying in the bowl at the start */ yolks?: number; /** how many times the water is changed when rinsing */ rounds?: number;
}
export interface StreamStep extends Base { a: 'stream'; k: string; into: string; hue: [string, string]; of: string; secs?: number; hot?: boolean; add?: Amt[] }
export interface RollStep extends Base { a: 'roll'; k?: string; from?: number; to: number; shape?: 'round' | 'rect' | 'rope'; tool?: 'pin' | 'hands' | 'press'; hue?: string; wide?: string; delicate?: number; n?: number }
export interface SpreadStep extends Base { a: 'spread'; /** colour of what is already in the tin or ramekin */ fill?: string; on: 'pizza' | 'round' | 'buns' | 'layer' | 'cake' | 'bread' | 'nori' | 'dough' | 'tawa' | 'brulee' | 'tin' | 'rolls' | 'pie' | 'focaccia'; what: string; hue: string; tool?: 'spoon' | 'spatula' | 'brush' | 'torch' | 'ladle' | 'hand' | 'sieve'; border?: number; add?: Amt[]; need?: number }
export interface PlaceItem { k: string; n: number; name?: string; s?: number; grow?: boolean; kind?: 'rosette' | 'swirl' | 'shaving' | 'spoon' | 'piece' | 'dimple' | 'drizzle' | 'dust' | 'grate' | 'ballraw' | 'pinchsalt' | 'stamp' | 'pile'; pat?: 'ring' | 'scatter' | 'grid' | 'free' | 'centre'; hue?: string; /** exact target spots */ at?: [number, number][] }
export interface PlaceStep extends Base { a: 'place'; on: 'dish' | 'pizza' | 'tray' | 'sheet' | 'cake' | 'focaccia' | 'nori' | 'spiral'; items: PlaceItem[]; final?: boolean; /** it has not been in the oven yet */ raw?: boolean; /** colour of the rolled dough underneath */ hue?: string; pat?: PlaceItem['pat']; /** served on the side */ with?: string[] }
export interface ShapeStep extends Base { a: 'shape'; how: 'ball' | 'seal' | 'rollup' | 'ridge' | 'dip' | 'cone' | 'pouch' | 'press'; n?: number; g?: number; of: string; hue?: string; what?: 'gyoza' | 'ravioli' | 'samosa' | 'paratha' | 'cinnamon' | 'maki' | 'omelette' | 'dosa' | 'summer' }
export interface RestStep extends Base { a: 'rest'; kind: 'rest' | 'proof' | 'chill' | 'soak' | 'cool' | 'marinate' | 'ferment' | 'set' | 'press'; mins: number; double?: boolean; q?: [string, string, string, string]; hue?: string; /** what you see waiting: see things() in three/rest3.ts */ show?: string }
export interface SeasonStep extends Base { a: 'season'; dish: string; hue?: string; dims: Partial<Record<Taste, number>>; with: string[] }
export type Taste = 'salt' | 'sour' | 'sweet' | 'heat';
export interface EggsStep extends Base { a: 'eggs'; n: number; sep?: boolean; k?: string }
export interface LayerStep extends Base { a: 'layer'; in: 'glassdish' | 'burger' | 'cake' | 'pot' | 'taco' | 'cup' | 'bowl'; order: string[]; opts: Record<string, { name: string; hue: string; h: number; tex?: 'smooth' | 'chunky' | 'sheet' | 'leaf' | 'rice' | 'bun' | 'bunbase' | 'sponge' | 'patty' | 'finger' | 'dust' | 'liquid' | 'noodle'; k?: string }> }
/** follow a line with the finger: twist a rope of dough, pipe a spiral, ice a biscuit. free = draw whatever you like */
export type TraceWhat = 'pretzel' | 'spiral' | 'lines' | 'boat' | 'icing' | 'zigzag' | 'free';
export interface TraceStep extends Base { a: 'trace'; what: TraceWhat; n?: number; /** what comes out of the bag or bottle */ k?: string; hue?: string; /** already on the dish at this point, so it is not drawn twice */ bare?: string[] }
export type Step = TraceStep | GatherStep | MeasureStep | CutStep | StoveStep | GriddleStep | OvenStep | MixStep | StreamStep | RollStep | SpreadStep | PlaceStep | ShapeStep | RestStep | SeasonStep | EggsStep | LayerStep;

export interface Stage { id: string; name: string; /** real kitchen time in minutes */ mins: number; steps: Step[]; blurb?: string }
export interface Version { id: string; name: string; blurb: string; stages: string[]; /** ready-made things bought for this version */ buy?: string[]; /** parts of the finished picture this version does not have */ hide?: string[] }
export interface Recipe {
  id: string; name: string; from: string; cuisine: string; cats: string[]; diet: 'veg' | 'egg' | 'meat' | 'fish'; vegan?: boolean;
  level: 1 | 2 | 3; serves: string; blurb: string; ing: Ing[]; stages: Stage[]; versions: Version[];
  /** pages the amounts and times were checked against */ refs?: [string, string][]; tip?: string; safety?: string;
}

export interface Flaw { what: string; so: string; fix: string; sev: 1 | 2 | 3; tag?: string; /** the step it happened in */ at?: string }
/** How the finished plate looks after everything that happened to it. All 0..1. */
export interface Look { burn: number; pale: number; wet: number; dry: number; sunk: number; lumpy: number; messy: number; missing: string[]; bare?: string[]; /** what the player drew on the dish: strokes split by ; and points by spaces */ doodle?: string }
export const freshLook = (): Look => ({ burn: 0, pale: 0, wet: 0, dry: 0, sunk: 0, lumpy: 0, messy: 0, missing: [] });
export interface Res { pts: Partial<Record<Crit, number>>; flaws: Flaw[]; good?: string; look?: Partial<Look>; snap?: string }

export interface Attempt { id: string; r: string; v: string; m: Mode; at: number; s: number; c: Partial<Record<Crit, number>>; k: Partial<Record<Skill, number>>; fl: { what: string; so: string; fix: string; sev: number; at?: string }[]; ph?: string; part?: string; /** steps the instructor did */ h?: number; /** stitches earned */ x?: number; /** it was the dish of the day */ d?: boolean }
