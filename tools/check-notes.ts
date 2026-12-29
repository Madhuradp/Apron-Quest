/** Checks what the pets say: every dish has notes, every note belongs to a real step, and none of them is an order or a speech. npm run check */
import { FOODS } from '../src/art/foods';
import { RECIPES } from '../src/data/index';
import { allGood } from '../src/data/health';
import { allNotes, known, notesFor } from '../src/data/senses/index';

const N = allNotes(), bad: string[] = []; let steps = 0, own = 0, notes = 0, longest = 0;
/** pets describe, the instructor tells you what to do */
const ORDER = /^(Add|Stir|Turn|Wait|Put|Take|Use|Keep|Pour|Cook|Do not|Don't|Press|Let|Watch|Give|Mix|Cut|Make|Leave|Check|Try)\b/;
const look = (where: string, l: { s: string; t: string }[]) => { for (const n of l) { notes++; const w = n.t.split(' ').length; longest = Math.max(longest, w); if (!'slfhtg'.includes(n.s)) bad.push(`${where}: unknown sense "${n.s}" in "${n.t}"`); if (w > 26) bad.push(`${where}: too long (${w} words): ${n.t}`); if (ORDER.test(n.t)) bad.push(`${where}: sounds like an instruction: ${n.t}`); if (/[\u2014\u2013]|\s-\s/.test(n.t)) bad.push(`${where}: dash in "${n.t}"`); } };
for (const id of Object.keys(N)) { const r = RECIPES.find((x) => x.id === id); if (!r) { bad.push(`${id}: no such recipe`); continue; } const real = new Set(r.stages.flatMap((s) => s.steps.map((x) => x.t))); look(id, N[id].end); for (const [k, l] of Object.entries(N[id].steps)) { if (!real.has(k)) bad.push(`${id}: no step called "${k}"`); if (!l.length) bad.push(`${id}, ${k}: empty`); look(`${id}, ${k}`, l); } }
for (const r of RECIPES) { if (!N[r.id]?.story) bad.push(`${r.id}: no story`); if ((N[r.id]?.end.length ?? 0) < 2) bad.push(`${r.id}: the finished dish needs at least 2 notes`); for (const s of r.stages) for (const x of s.steps) { steps++; if (N[r.id]?.steps[x.t]?.length) own++; if (notesFor(r, x).length < 2) bad.push(`${r.id}, ${x.t}: fewer than 2 notes`); } }
const GD = allGood(); look('health', Object.values(GD.ING).map(([, t]) => ({ s: 'g', t }))); for (const r of RECIPES) if (!GD.DISH[r.id]) bad.push(`${r.id}: health.ts says nothing about it`); for (const [k, t] of Object.entries(GD.DISH)) { if (!RECIPES.some((r) => r.id === k)) bad.push(`health.ts: no recipe "${k}"`); if (t.split(' ').length > 34) bad.push(`health.ts, ${k}: too long`); if (ORDER.test(t)) bad.push(`health.ts, ${k}: sounds like an instruction`); }
const K = known(), ids = new Set(Object.keys(FOODS)); for (const k of Object.keys(K)) if (!ids.has(k)) bad.push(`know.ts: no food called "${k}"`);
console.log(`${steps} steps, ${own} with notes of their own, ${notes} notes, longest ${longest} words, ${Object.keys(K).length} ingredients described`);
if (bad.length) { console.log(bad.join('\n')); process.exit(1); } else console.log('The pets have something to say about every step.');
