import { Mascot, Portrait } from './art/Doll';
import { useEffect, useRef, useState } from 'preact/hooks';
import { dress } from './art/fabrics';
import { TEACHERS } from './art/teachers';
import { music, setBuzz, setVolume, sfx, wake } from './core/sound';
import { getSave, update, useSave } from './core/store';
import { cx as cls } from './core/util';
import type { Recipe, Version } from './core/types';
import { recipe } from './data';
import { ITEMS, collect, newlyWon, owned } from './data/rewards';
import type { Start } from './play/Cook';
import { gl, warm } from './play/gl';
import { Home } from './screens/Home';
import { Journal } from './screens/Journal';
import { Real, Timers } from './screens/Real';
import { Detail, Recipes } from './screens/Recipes';
import { Wardrobe } from './screens/Wardrobe';
import { You } from './screens/You';

export type Go = (to: string, with_?: any) => void;
const NAV: [string, string, string][] = [['kitchen', 'Kitchen', 'M4 10H20V17Q20 20 17 20H7Q4 20 4 17ZM2 11H4M20 11H22M8 6Q7 4.500 8 3M12 6Q11 4.500 12 3M16 6Q15 4.500 16 3'], ['recipes', 'Recipes', 'M12 6Q8 3.500 3 5V19Q8 17.500 12 20Q16 17.500 21 19V5Q16 3.500 12 6ZM12 6V20'], ['journal', 'Journal', 'M6 3H18Q19 3 19 4V21L12 17L5 21V4Q5 3 6 3ZM9 8H15M9 12H13'], ['wardrobe', 'Wardrobe', 'M8 3V7Q12 9 16 7V3M8 7V11Q5 12 5 14V20Q12 22 19 20V14Q19 12 16 11V7M9 14H15V17Q12 18.500 9 17Z'], ['you', 'You', 'M12 12A4 4 0 1 0 12 4A4 4 0 0 0 12 12ZM4 21Q4 15 12 15Q20 15 20 21']];
/** Cooking and real cooking are pages of their own, so the phone's Back button leaves them the way the cross does. */
const swap = (to: string) => { if (read() !== to) location.replace('#' + to); };
const read = () => { try { return decodeURIComponent(location.hash.replace(/^#/, '')) || 'kitchen'; } catch { return 'kitchen'; } };

function Welcome() {
  const s = useSave(), [i, setI] = useState(0), pets = ITEMS.filter((x) => x.slot === 'mascot' && owned(s, x));
  return <div class="over welcome"><div class="modal" role="dialog" aria-modal="true" aria-label="Welcome">{i === 0 ? <><Mascot outfit={s.outfit} mood="wow" act="cheer" size={190} /><h1>Welcome to Apron Quest</h1><p>Cook real recipes with your hands on the screen. Every amount, time and temperature is the real one, and so are the mistakes. Do it here a few times and you will be able to do it in your own kitchen.</p><button type="button" class="btn go big" onClick={() => { wake(); sfx('pop'); setI(1); }}>Tie my apron</button></>
    : i === 1 ? <><h1>Who is cooking?</h1><div class="pick">{pets.map((p) => <button key={p.id} type="button" class={cls('pickone', s.outfit.mascot === p.id && 'on')} aria-pressed={s.outfit.mascot === p.id} onClick={() => { sfx('pop'); update((q) => { q.outfit = { ...q.outfit, mascot: p.id }; }); }}><Mascot outfit={{ ...s.outfit, mascot: p.id }} mood={s.outfit.mascot === p.id ? 'happy' : 'calm'} size={118} still={s.outfit.mascot !== p.id} /><b>{p.name}</b></button>)}</div><button type="button" class="btn go big" onClick={() => { sfx('tap'); setI(2); }}>Next</button></>
      : <><h1>Who will teach you?</h1><p>They all teach the same recipes. Only the company changes.</p><div class="pick six">{TEACHERS.map((t) => <button key={t.id} type="button" class={cls('pickone', s.teacher === t.id && 'on')} aria-pressed={s.teacher === t.id} onClick={() => { sfx(t.id === 'honk' ? 'honk' : 'pop'); update((q) => { q.teacher = t.id; }); }}><Portrait id={t.id} mood={s.teacher === t.id ? 'happy' : 'calm'} talk={s.teacher === t.id} still={s.teacher !== t.id} /><b>{t.name}</b><span>{t.role}</span></button>)}</div><button type="button" class="btn go big" onClick={() => { sfx('great'); update((q) => { q.met = true; }); }}>Into the kitchen</button></>}</div></div>;
}
let cooking: typeof import('./play/Cook') | null = null; const getCook = () => import('./play/Cook').then((m) => (cooking = m));
export function App() {
  const s = useSave(), [at, setAt] = useState(() => (read() === 'cook' ? 'kitchen' : read())), [ex, setEx] = useState<any>({}), [cook, setCook] = useState<Start | null>(null), [real, setReal] = useState<{ r: Recipe; v: Version } | null>(null), [toast, setToast] = useState(''), [, poke] = useState(0), main = useRef<HTMLElement>(null), n = useRef(0);
  const go: Go = (to, w = {}) => { if (to === 'cook') { sfx('good'); n.current++; now.current = w as Start; came.current = true; setCook(w as Start); location.hash = 'cook'; return; } if (to === 'real') { sfx('page'); open.current = w; came.current = true; setReal(w as { r: Recipe; v: Version }); location.hash = 'real'; return; } setEx(w); setAt(to); if (read() !== to) location.hash = to; main.current?.scrollTo(0, 0); };
  /** came: the page before this one is the recipe, so leaving means going back to it */
  const came = useRef(false), out = (id: string) => { if (came.current) history.back(); else swap('recipe-' + id); };
  const now = useRef<Start | null>(null), open = useRef<{ r: Recipe; v: Version } | null>(null); now.current = cook; open.current = real;
  const say = (t: string, ms = 3200) => { setToast(t); setTimeout(() => setToast(''), ms); };
  /** the dish on the stove at home, if there is one */
  const stove = () => { const q = getSave().stove, r = q && recipe(q.r), v = r && r.versions.find((x) => x.id === q!.v); return r && v ? { r, v } : null; };
  useEffect(() => { const h = () => { const r = read(), c = now.current;
      if (r === 'cook') { if (!c) swap('kitchen'); return; }
      if (r === 'real') { if (!open.current) { const q = stove(); if (q) setReal(q); else swap('kitchen'); } return; }
      if (c) { now.current = null; setCook(null); if (getSave().resume.some((x) => x.r === c.r.id && x.v === c.v.id)) say(`${c.r.name} is saved on the counter.`); }
      if (open.current) { open.current = null; setReal(null); }
      setAt((a) => { if (a !== r) { setEx({}); main.current?.scrollTo(0, 0); } return r; }); }; if (read() === 'real' || read() === 'cook') h(); addEventListener('hashchange', h); const w = () => wake(); addEventListener('pointerdown', w); addEventListener('keydown', w); return () => { removeEventListener('hashchange', h); removeEventListener('pointerdown', w); removeEventListener('keydown', w); }; }, []);
  useEffect(() => dress(s.outfit.apron), [s.outfit.apron]);
  /* new clothes arrive with updates: whoever has already earned them gets them at the door */
  useEffect(() => { if (!s.met || cook || real) return; const n = newlyWon(getSave()).length; if (!n) return; update((q) => { collect(q); }); say(`${n === 1 ? 'Something new is' : `${n} new things are`} waiting in your wardrobe.`, 4200); }, [s.met, s.name]);
  /* the cooking part is big, so it is fetched while you look around */
  gl.want = s.set.look; if (!gl.started) gl.painted = s.set.art !== 'photo'; useEffect(() => { const f = () => poke((x) => x + 1); addEventListener('aq:flat', f); return () => removeEventListener('aq:flat', f); }, []);
  useEffect(() => { const t = setTimeout(() => { warm(); void getCook().catch(() => {}); }, 1500); return () => clearTimeout(t); }, []);
  useEffect(() => { if (!cook || cooking) return; let on = true; getCook().then(() => { if (on) poke((x) => x + 1); }).catch(() => { if (on) { leave(); say('The kitchen could not be loaded. Check your connection and try again.', 4200); } }); return () => { on = false; }; }, [cook]);
  useEffect(() => { setVolume(s.set.sound); setBuzz(!s.set.calm && s.set.sound > 0); music(s.set.music); document.documentElement.classList.toggle('calm', s.set.calm); document.documentElement.classList.toggle('bigtext', s.set.big); document.documentElement.classList.toggle('photo', !gl.painted); }, [s.set.sound, s.set.music, s.set.calm, s.set.big, s.set.art]);
  /* on claude.ai a new version reloads open pages: put the cook back where they were */
  useEffect(() => { const hot = (window as any).claude?.hot; try { hot?.snapshot(() => { const c = now.current; return c ? { r: c.r.id, v: c.v.id, m: c.m, part: c.part } : {}; }); hot?.ready?.((d: any) => { const r = d?.r && recipe(d.r), v = r && r.versions.find((x) => x.id === d.v); if (r && v) { n.current++; setCook({ r, v, m: d.m, part: d.part, resume: true }); swap('cook'); } }); } catch { /* not on claude.ai */ } }, []);
  const leave = (to?: string) => { if (to === 'again') { n.current++; setCook({ ...cook!, resume: false }); return; } const c = now.current; now.current = null; setCook(null); if (to === 'real' && c) { sfx('page'); open.current = { r: c.r, v: c.v }; setReal(open.current); came.current = false; swap('real'); return; } if (to || !c) swap('kitchen'); else out(c.r.id); if (to === 'saved') say(`${c?.r.name} is saved on the counter.`); };
  const r = at.startsWith('recipe-') ? recipe(at.slice(7)) : null, tab = r ? 'recipes' : at; const news = s.fresh.length;
  const back = () => { const q = stove(); if (!q) return; const c = now.current; now.current = null; setCook(null); open.current = q; setReal(q); came.current = false; if (c) swap('real'); else location.hash = 'real'; };
  if (real) return <div class="app cooking"><Real key={real.r.id + real.v.id} r={real.r} v={real.v} leave={(to) => { const q = open.current; open.current = null; setReal(null); if (to === 'journal') { setEx({ tab: 'home' }); setAt('journal'); } if (to === 'journal') swap('journal'); else if (to === 'home' || !q) swap('kitchen'); else out(q.r.id); }} /></div>;
  if (cook && !cooking) return <div class="app cooking"><p class="opening" role="status">Laying out the kitchen</p></div>;
  const Cook = cooking?.Cook; if (cook && Cook) return <div class="app cooking"><Cook key={n.current} start={cook} leave={leave} /><Timers go={back} /></div>;
  return <div class="app"><nav class="dock" aria-label="Main"><span class="logo" aria-hidden="true">Apron Quest</span>{NAV.map(([id, l, d]) => <a key={id} href={'#' + id} class={cls('dk', tab === id && 'on')} aria-current={tab === id ? 'page' : undefined} onClick={(e) => { e.preventDefault(); sfx('tap'); go(id); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg><span>{l}</span>{id === 'wardrobe' && news > 0 && <i class="count" aria-label={`${news} new`}>{news}</i>}</a>)}</nav>
    <main ref={main} key={r ? r.id : tab}>{r ? <Detail r={r} go={go} /> : at === 'recipes' ? <Recipes key={JSON.stringify(ex)} go={go} init={ex} /> : at === 'journal' ? <Journal go={go} init={ex} /> : at === 'wardrobe' ? <Wardrobe key={JSON.stringify(ex)} init={ex} go={go} /> : at === 'you' ? <You go={go} /> : <Home go={go} />}</main>
    <Timers go={back} />{!s.met && <Welcome />}{toast && <p class="toast" role="status">{toast}</p>}</div>;
}
