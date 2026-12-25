/** Shared parts every cooking activity uses: the cooking context, dials, hold buttons, gauges. */
import { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Amt, Flaw, Goal, Ing, Look, Mode, Recipe, Res, Step } from '../core/types';
import type { Settings } from '../core/store';
import { sfx } from '../core/sound';
import { clamp, cx as cls } from '../core/util';
import { amountText, amtKey, ingName, qty, nameFor } from '../core/units';

export type Mood = 'calm' | 'happy' | 'wow' | 'worried' | 'shock' | 'think';
export interface Batch { id: string; t: number; pts: { x: number; y: number; r: number; v: number; o: number }[] }
/** What is going on in the pan or the oven right now, for the pet to react to. d = 1 is just right */
export interface Live { go?: boolean; d?: number; lo?: number; hi?: number; /** degrees of the pan, the oil or the oven */ T?: number; dry?: boolean; /** a wok or a griddle that should be smoking hot */ fierce?: boolean; boil?: number; stick?: number; burn?: number; foam?: number; cold?: boolean; goal?: Goal; /** minutes in a real kitchen, start to end */ mins?: number; /** colours: raw, now, right, too far */ card?: [string, string, string, string] }
export interface Vessel { kind: 'pan' | 'pot' | 'saucepan' | 'wok' | 'cooker'; batches: Batch[]; liq: { c: string; lvl: number; thick: number } | null; oil: number; oilC: string; T: number; lv: number; char: number }
export interface Cx {
  r: Recipe; mode: Mode; learn: boolean; set: Settings; look: Look; ratio: Record<string, number>; ves: Record<string, Vessel>;
  has(k: string): boolean; ing(k: string): Ing; amt(a: Amt): { ing: Ing; n: number }; txt(a: Amt): string; name(k: string): string;
  mood(m: Mood, say?: string): void; auto: number | null; bump(k: 'burns' | 'kneads' | 'whisks' | 'eggs' | 'chops', n?: number): void; cloth: string;
  live: Live; /** brings one thing that is still on the shelf and says what it was */ fetch?: () => string | null;
}
export interface Act<S extends Step> { s: S; cx: Cx; done: (r: Res) => void }
export const makeCx = (o: Omit<Cx, 'ing' | 'amt' | 'txt' | 'name' | 'live'>): Cx => {
  const ing = (k: string): Ing => o.r.ing.find((i) => i.k === k) ?? { k, n: 1, u: 'pc' };
  const amt = (a: Amt) => { const i = ing(amtKey(a)); return { ing: i, n: typeof a === 'string' ? i.n : a[1] }; };
  return { ...o, live: {}, ing, amt, txt: (a) => { const { ing: i, n } = amt(a); return `${amountText(i, o.set.units, n)} ${nameFor(i, n)}`; }, name: (k) => ingName(ing(k)).replace(/^(good )?ready-made /, '') };
};

/** Re-render the controls a few times a second while the canvas animates. */
export function useTick(ms = 110) { const [, f] = useState(0); useEffect(() => { const i = setInterval(() => f((n) => n + 1), ms); return () => clearInterval(i); }, [ms]); }
/** The test robot: finishes a step by itself at a given quality (0..1). */
export function useAuto(cx: Cx, go: (q: number) => void) { const f = useRef(go); f.current = go; useEffect(() => { if (cx.auto == null) return; const i = setTimeout(() => f.current(cx.auto!), 90); return () => clearTimeout(i); }, []); }
/** Make sure `done` only fires once. */
export function useOnce(done: (r: Res) => void) { const d = useRef(false); return (r: Res) => { if (d.current) return; d.current = true; done(r); }; }

export function Hold({ on, children, class: k = '', disabled }: { on: (d: boolean) => void; children: ComponentChildren; class?: string; disabled?: boolean }) {
  const f = useRef(on); f.current = on; const h = useRef(false); const set = (v: boolean) => { if (h.current === v) return; h.current = v; f.current(v); };
  useEffect(() => { const u = () => set(false); addEventListener('pointerup', u); addEventListener('pointercancel', u); addEventListener('blur', u); return () => { removeEventListener('pointerup', u); removeEventListener('pointercancel', u); removeEventListener('blur', u); }; }, []);
  return <button type="button" class={cls('btn hold', k)} disabled={disabled} onPointerDown={(e) => { e.preventDefault(); set(true); }} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } }} onKeyUp={() => set(false)} onContextMenu={(e) => e.preventDefault()}>{children}</button>;
}
export const HEAT = ['Off', 'Very low', 'Low', 'Low', 'Medium-low', 'Medium', 'Medium', 'Medium-high', 'High', 'High', 'Full blast'];
export const heatWord = ([a, b]: [number, number]) => { const m = (a + b) / 2; return b === 0 ? 'heat off' : m <= 2 ? 'low heat' : m <= 3.6 ? 'medium-low heat' : m <= 5.6 ? 'medium heat' : m <= 7.2 ? 'medium-high heat' : 'high heat'; };
/** A stove or oven dial. Drag round it, use the plus and minus, or the arrow keys. */
export function Dial({ v, max, step = 1, set, label, text, zone, from: first = 0 }: { v: number; max: number; step?: number; set: (n: number) => void; label: string; text: string; zone?: [number, number] | null; /** the lowest setting that is not off */ from?: number }) {
  const el = useRef<HTMLDivElement>(null), now = useRef(v), rep = useRef(0), a0 = -135, a1 = 135, ang = a0 + (v / max) * (a1 - a0); now.current = v;
  const put = (n: number) => { n = clamp(Math.round(n / step) * step, 0, max); if (n > 0 && n < first) n = n > now.current ? first : 0; if (n !== now.current) { sfx('click'); now.current = n; set(n); } };
  const stop = () => { clearTimeout(rep.current); clearInterval(rep.current); }, bump = (d: number) => put(now.current + d * step); useEffect(() => stop, []);
  const btn = (d: number) => ({ onPointerDown: () => { stop(); bump(d); rep.current = window.setTimeout(() => { rep.current = window.setInterval(() => bump(d), max > 20 ? 45 : 130); }, 360); }, onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop, onContextMenu: (e: Event) => e.preventDefault(), onClick: (e: MouseEvent) => { if (e.detail === 0) bump(d); } });
  const from = (e: PointerEvent) => { const b = el.current!.getBoundingClientRect(); let a = Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)) * 57.2958; a = clamp(a, a0, a1); put(((a - a0) / (a1 - a0)) * max); };
  const P = (deg: number, r: number) => [50 + Math.sin(deg / 57.2958) * r, 50 - Math.cos(deg / 57.2958) * r]; const arc = (a: number, b: number, r: number) => { const [x, y] = P(a, r), [X, Y] = P(b, r); return `M${x} ${y}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${X} ${Y}`; };
  const Z = (n: number) => a0 + (clamp(n, 0, max) / max) * (a1 - a0);
  return <div class="dial"><button type="button" class="round" aria-label={`Lower ${label}`} {...btn(-1)}>−</button>
    <div ref={el} class="knob" role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={v} aria-valuetext={text} onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); from(e); }} onPointerMove={(e) => { if (e.buttons) from(e); }} onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { bump(1); e.preventDefault(); } if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { bump(-1); e.preventDefault(); } }}>
      <svg viewBox="0 0 100 100" aria-hidden="true"><path d={arc(a0, a1, 44)} class="dtrack" />{zone && <path d={arc(Z(zone[0]), Math.max(Z(zone[0]) + 6, Z(zone[1])), 44)} class="dzone" />}<path d={arc(a0, Math.max(a0 + 0.1, ang), 44)} class="dfill" /><circle cx="50" cy="52" r="33" class="dsh" /><circle cx="50" cy="50" r="33" class="dcap" /><g transform={`rotate(${ang} 50 50)`}><rect x="46.5" y="19" width="7" height="22" rx="3.5" class="dmark" /></g></svg></div>
    <button type="button" class="round" aria-label={`Raise ${label}`} {...btn(1)}>+</button><span class="dtext">{text}</span></div>;
}
/** A bar with a green "just right" zone. */
export function Gauge({ v, zone, label, lo, hi, tone = '' }: { v: number; zone?: [number, number] | null; label: string; lo?: string; hi?: string; tone?: string }) {
  const inz = zone && v >= zone[0] && v <= zone[1];
  return <div class={cls('gauge', inz && 'in', tone)} role="meter" aria-label={label} aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}><span class="glabel">{label}</span><div class="gbar">{zone && <i class="gzone" style={{ left: `${zone[0] * 100}%`, width: `${(zone[1] - zone[0]) * 100}%` }} />}<b style={{ left: `${clamp(v) * 100}%` }} /></div>{(lo || hi) && <div class="gends"><span>{lo}</span><span>{hi}</span></div>}</div>;
}
export const Note = ({ children, tone = '' }: { children: ComponentChildren; tone?: string }) => <p class={cls('note', tone)} role="status">{children}</p>;
export const GOAL: Record<Goal, [string, string, string]> = { // label for: not yet, right, too far
  soft: ['still raw', 'soft and see-through', 'browning'], golden: ['pale', 'golden', 'too dark'], brown: ['pale', 'deep brown', 'burnt'], crisp: ['soft', 'crisp', 'burnt'], simmer: ['thin and raw', 'cooked and rich', 'catching'], thick: ['runny', 'coats the spoon', 'gluey'], boil: ['still', 'rolling boil', 'boiling away'], aldente: ['hard inside', 'al dente', 'mushy'], melt: ['solid', 'melted', 'splitting'], amber: ['pale', 'amber', 'burnt'], float: ['sunk', 'floating', 'falling apart'], set: ['runny', 'just set', 'rubbery'], pop: ['quiet', 'crackling', 'burnt'], fragrant: ['raw smell', 'fragrant', 'bitter'], wilt: ['stiff', 'wilted, bright', 'dull and khaki'], warm: ['cold', 'hot', 'boiled'], dry: ['wet', 'dry', 'scorched'], glossy: ['loose', 'glossy', 'sticky'], curdle: ['milky', 'curds and clear whey', 'rubbery'], tender: ['tough', 'tender', 'falling apart'],
};
/** The same goal inside a sentence: "wait until it coats the spoon". */
export const goalText = (g: Goal) => ({ thick: 'it coats the spoon', boil: 'it is at a rolling boil', curdle: 'you see curds and clear whey', wilt: 'it is wilted and bright green', pop: 'the crackling slows down' } as Partial<Record<Goal, string>>)[g] ?? `it is ${GOAL[g][1]}`;
export const addFlaw = (list: Flaw[], f: Flaw | undefined | false) => { if (f) list.push(f); };
export { cls, clamp, qty };
