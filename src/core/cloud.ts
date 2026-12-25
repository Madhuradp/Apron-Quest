/**
 * Keeps one kitchen in step between a phone and a computer.
 *
 * Right now the only online home it knows is the private claude.ai page of this game. Opened as a file
 * or on your own website it finds nothing and stays quiet, and progress simply lives on the device.
 * To use your own database, write read, write and watch for it and return them from `home`.
 */
import type { Attempt } from './types';
import { WEEK } from './week';
import { RealCook, Save, adopt, getSave, slot, whenChanged } from './store';

interface Online {
  /** the stored text, or null when nothing was ever stored. Must throw when it cannot tell. */ read(name: string): Promise<string | null>;
  write(name: string, text: string): Promise<void>;
  /** call `changed` when another device wrote this name */ watch(name: string, changed: () => void): () => void;
}
async function home(): Promise<Online | null> {
  const use = (window as any).claude?.use as undefined | ((n: string) => Promise<any>); if (!use) return null;
  const [db, user] = await Promise.all([use('db'), use('user')]); const me = db && user && (await user.id()); if (!me) return null;
  const doc = (n: string) => db.doc(`data/users/${me}/${n}`);
  return {
    async read(n) { const s = await doc(n).get(); if (s.exists) return String(s.data().text); if (s.metadata?.fromCache) throw new Error('offline'); return null; },
    write: (n, text) => doc(n).set({ text }),
    watch: (n, changed) => doc(n).onSnapshot((s: any) => { if (s.exists && !s.metadata?.fromCache && !s.metadata?.hasPendingWrites) changed(); }, () => {}),
  };
}

/* The log is cut into pieces, so finishing one dish never means sending every dish again. Photos stay on the device. */
const PIECE = 40;
const pack = (s: Save) => { const log = s.log.map(({ ph, ...a }) => a), pieces: string[] = []; for (let i = 0; i < log.length; i += PIECE) pieces.push(JSON.stringify(log.slice(i, i + PIECE))); return { pieces, main: JSON.stringify({ pieces: pieces.length, save: { ...s, log: [], real: s.real.map(({ ph, ...a }) => a), resume: s.resume.map(({ ves, ...r }) => r) } }) }; };

/** Two devices, one kitchen: keep every dish from both, and take the rest from whichever was used last. */
export function merge(a: Save, b: Save): Save {
  const age = (s: Save) => (s.log.length || s.saved.length || s.real.length ? s.t ?? 0 : 0), [now, old] = age(a) >= age(b) ? [a, b] : [b, a], all = new Map<string, Attempt>();
  for (const x of [...old.log, ...now.log]) { const had = all.get(x.id); all.set(x.id, { ...had, ...x, ...(x.ph ?? had?.ph ? { ph: x.ph ?? had?.ph } : {}) }); }
  const log = [...all.values()].sort((x, y) => x.at - y.at), both = (k: 'won' | 'tried' | 'weeks') => [...new Set([...old[k], ...now[k]])], most = (k: 'burns' | 'kneads' | 'whisks' | 'eggs' | 'chops' | 'reads') => Math.max(old[k], now[k]);
  const cooked = new Map<string, RealCook>(); for (const x of [...old.real, ...now.real]) { const had = cooked.get(x.id), ph = x.ph ?? had?.ph; cooked.set(x.id, { ...had, ...x, ...(ph ? { ph } : {}) }); }
  const real = [...cooked.values()].sort((x, y) => x.at - y.at), weeks = both('weeks'), more = real.reduce((n, x) => n + x.x, 0) + weeks.length * WEEK.bonus;
  return { ...now, log, real, weeks, xp: log.every((x) => x.x != null) && log.length + real.length ? log.reduce((n, x) => n + x.x!, 0) + more : Math.max(old.xp, now.xp), won: both('won'), tried: both('tried'), burns: most('burns'), kneads: most('kneads'), whisks: most('whisks'), eggs: most('eggs'), chops: most('chops'), reads: most('reads'), met: old.met || now.met };
}

let online: Online | null = null, known = '', stop = () => {}, timer = 0, busy = false, again = false; const sent = new Map<string, string>();
export const inStep = () => !!online && known === slot();
async function pull(who: string): Promise<Save | null> {
  const m = await online!.read(who + '-main'); if (m === null) return null; const { pieces, save } = JSON.parse(m) as { pieces: number; save: Save };
  const parts = await Promise.all(Array.from({ length: pieces }, (_, i) => online!.read(`${who}-log${i}`))); sent.set(who + '-main', m); parts.forEach((p, i) => p && sent.set(`${who}-log${i}`, p)); return { ...save, real: save.real ?? [], weeks: save.weeks ?? [], stove: save.stove ?? null, log: parts.flatMap((p) => (p ? JSON.parse(p) as Attempt[] : [])) };
}
async function push() {
  if (!online || known !== slot()) return; if (busy) { again = true; return; } busy = true;
  try { const who = known, { pieces, main } = pack(getSave()); for (const [n, text] of [...pieces.map((p, i) => [`${who}-log${i}`, p] as const), [who + '-main', main] as const]) if (sent.get(n) !== text) { await online.write(n, text); sent.set(n, text); } } catch { /* no connection: the device still has everything, and the next change tries again */ }
  busy = false; if (again) { again = false; void push(); }
}
/** Read first, and only write after a real answer, so a slow connection can never wipe a kitchen. */
async function meet() {
  const who = slot(); if (!online || known === who) return; stop(); stop = () => {}; known = '';
  try { const theirs = await pull(who); if (who !== slot()) return; if (theirs) adopt(merge(getSave(), theirs)); known = who; if (theirs || getSave().log.length || getSave().saved.length) void push(); stop = online.watch(who + '-main', async () => { try { const m = await online!.read(who + '-main'); if (m === null || m === sent.get(who + '-main') || known !== who) return; const t = await pull(who); if (t && known === who) adopt(merge(getSave(), t)); } catch { /* try again on the next change */ } }); } catch { setTimeout(meet, 20000); }
}
export async function keepInStep() {
  whenChanged(() => { if (known !== slot()) void meet(); else { clearTimeout(timer); timer = window.setTimeout(push, 1800); } });
  try { online = await home(); } catch { online = null; } await meet();
}
