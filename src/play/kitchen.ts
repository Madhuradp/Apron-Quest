/** Where in the kitchen a step happens, and what has to stand there for this recipe. */
import type { Step } from '../core/types';
export type Spot = 'fridge' | 'sink' | 'board' | 'mix' | 'stove' | 'oven' | 'table';
export const WHERE: Record<Spot, string> = { fridge: 'at the fridge', sink: 'at the sink', board: 'on the board', mix: 'on the counter', stove: 'at the stove', oven: 'at the oven', table: 'at the table' };
/** things on the counter that only some recipes need */
export type Gear = 'blender' | 'mortar' | 'bowl' | 'whisk' | 'rubber' | 'masher' | 'wood' | 'ladle' | 'spatula' | 'fork' | 'skimmer' | 'board' | 'pin' | 'scales' | 'colander' | 'pan' | 'pot' | 'saucepan' | 'wok' | 'cooker' | 'oven' | 'bag' | 'brush' | 'torch' | 'jar' | 'eggs';
export function spotOf(s: Step): Spot {
  const q = s as any; switch (s.a) {
    case 'cut': return 'board'; case 'roll': case 'shape': return 'board'; case 'stove': case 'griddle': return 'stove'; case 'oven': return 'oven';
    case 'mix': return q.how === 'rinse' && q.add?.[0] !== 'ricepaper' ? 'sink' : q.vessel === 'pan' ? 'stove' : q.how === 'knead' ? 'board' : 'mix';
    case 'rest': return q.kind === 'chill' || q.kind === 'marinate' ? 'fridge' : /^pot/.test(q.show ?? '') ? 'stove' : q.show === 'oven' ? 'oven' : 'mix';
    case 'stream': return /roux|pan/.test(q.into) ? 'stove' : 'mix'; case 'trace': return ['lines', 'zigzag', 'icing'].includes(q.what) ? 'table' : q.what === 'spiral' ? 'stove' : 'board'; case 'spread': return q.on === 'tawa' ? 'stove' : 'table';
    case 'place': case 'layer': return 'table'; case 'season': return 'mix'; default: return 'mix';
  }
}
export function gearOf(steps: Step[]): Gear[] {
  const g = new Set<Gear>(); for (const s of steps) { const q = s as any; switch (s.a) {
    case 'cut': g.add('board'); break; case 'measure': g.add('scales'); break; case 'roll': g.add('pin'); break; case 'oven': g.add('oven'); break; case 'eggs': g.add('eggs').add('bowl'); break; case 'shape': g.add('board'); break;
    case 'griddle': g.add('pan').add('spatula'); break; case 'stream': g.add('whisk'); break; case 'spread': if (q.tool === 'brush' || q.tool === 'torch') g.add(q.tool); break; case 'trace': g.add('bag'); break;
    case 'stove': g.add(q.kind ?? 'pan'); if (q.drain) g.add('colander'); g.add(q.deep ? 'skimmer' : q.kind === 'wok' ? 'spatula' : q.kind === 'pot' && q.liq ? 'ladle' : 'wood'); break;
    case 'mix': if (q.how === 'blend') g.add('blender'); else if (q.how === 'pound') g.add('mortar'); else if (q.how === 'shake') g.add('jar'); else if (q.how !== 'knead' && q.vessel !== 'pan') g.add('bowl'); if (q.how === 'whisk' || q.how === 'whip') g.add('whisk'); if (q.how === 'beat') g.add('fork'); if (q.how === 'fold') g.add('rubber'); if (q.how === 'mash') g.add('masher'); if (q.how === 'stir' || q.how === 'toss' || q.how === 'cream') g.add('wood'); break;
  } } return [...g];
}
