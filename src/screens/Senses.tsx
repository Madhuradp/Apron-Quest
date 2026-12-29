/** What a dish smells, looks and feels like when it is right. Shown on the recipe page, after cooking and at the real stove. */
import { useEffect, useState } from 'preact/hooks';
import type { Recipe, Step, Version } from '../core/types';
import type { Note } from '../data/senses';
import { SENSE } from '../data/pets';
import { SenseIcon } from '../art/SenseIcon';

type Book = typeof import('../data/senses'); let book: Book | null = null;
const open = () => import('../data/senses').then((m) => (book = m));
/** the notes are read when they are first needed, so the first screen stays light */
export function useNotes() { const [, f] = useState(0); useEffect(() => { let on = true; if (!book) open().then(() => { if (on) f(1); }).catch(() => { /* the page works without them */ }); return () => { on = false; }; }, []); return book; }
export const Notes = ({ list }: { list: Note[] }) => <ul class="senses">{list.map((n) => <li key={n.t}><SenseIcon s={n.s} /><b>{SENSE[n.s]}</b><span>{n.t}</span></li>)}</ul>;
export function Taste({ r, story }: { r: Recipe; story?: boolean }) { const b = useNotes(), d = b?.notesOf(r.id); return d && d.end.length ? <section class="taste"><h2>At its best</h2><Notes list={d.end} />{story && d.story && <p class="story">{d.story}</p>}</section> : null; }
/** up to three things to notice in one step */
export function StepNotes({ r, s, title }: { r: Recipe; s: Step; title?: string }) { const b = useNotes(), l = (b?.notesOf(r.id).steps[s.t] ?? []).slice(0, 3); return l.length ? <section class="stepsenses">{title && <h2>{title}</h2>}<Notes list={l} /></section> : null; }
/** what the dish does for you, with the pages the facts come from */
export function GoodFor({ r, v }: { r: Recipe; v: Version }) { const b = useNotes(), t = b?.goodDish(r.id); return b && t ? <section class="goodfor"><h2>What is good in it</h2><p class="gooddish"><SenseIcon s="g" /><span>{t}</span></p><ul>{b.goodIn(r, v).map((g) => <li key={g.k + g.tag}><b>{g.name[0].toUpperCase() + g.name.slice(1)}</b><em>{g.tag}</em><span>{g.t}</span></li>)}</ul><details><summary>Where these facts come from</summary><p>This is general information about food, not medical advice. If you have an allergy, take medicine or eat for a health condition, your doctor knows best.</p><p>{b.GOOD_REFS.map(([n, h], i) => <span key={h}>{i > 0 && ', '}<a href={h} target="_blank" rel="noopener noreferrer">{n}</a></span>)}</p></details></section> : null; }
