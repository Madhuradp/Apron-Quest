/**
 * Players and their progress.
 * Accounts live on this device for now. To move to real online accounts, replace the
 * functions marked CLOUD with calls to a log-in service. Progress itself travels through
 * cloud.ts, which can use any online database.
 */
import { useEffect, useState } from 'preact/hooks';
import type { Attempt, Look, Mode, Res } from './types';

export interface Settings { units: 'metric' | 'us'; sound: number; music: boolean; calm: boolean; big: boolean; /** skin of the hands on screen, 0 light to 4 dark */ tone: number; /** how cooking is shown: 3D as good as the device allows, or drawn */ look: 'auto' | 'best' | 'light' | 'drawn'; /** how the food looks: painted by hand, or like a photograph */ art: 'painted' | 'photo' }
/** A dish the player stopped halfway. */
export interface Resume { r: string; v: string; m: Mode; stage: number; step: number; res: Res[]; look: Look; have: string[]; ratio: Record<string, number>; follow: number; at: number; part?: string; ves?: unknown }
/** A dish somebody really cooked, at their own stove. */
export interface RealCook { id: string; r: string; v: string; at: number; /** how it turned out, 1 to 5 */ s: number; /** size of the batch */ n: number; note?: string; ph?: string; /** stitches earned */ x: number }
/** A real dish that is being cooked right now. */
export interface RealNow { r: string; v: string; n: number; tick: string[]; /** -1 while shopping */ step: number; at: number }
export interface Save {
  v: 1; name: string; xp: number; log: Attempt[]; saved: string[]; won: string[]; fresh: string[];
  outfit: { mascot: string; apron: string; hat: string; extra: string }; teacher: string; tried: string[];
  burns: number; kneads: number; whisks: number; eggs: number; chops: number; reads: number;
  resume: Resume[]; set: Settings; met: boolean; real: RealCook[]; stove: RealNow | null; /** weeks with three days in the kitchen */ weeks: string[]; /** the pet that came along last time, '' for nobody */ pal: string; /** dishes cooked together with each pet */ pals: Record<string, number>; /** when it last changed */ t?: number;
}
interface Account { id: string; name: string; email: string; salt: string; hash: string; made: number }

export const blankSave = (name = 'Guest'): Save => ({ v: 1, name, xp: 0, log: [], saved: [], won: [], fresh: [], outfit: { mascot: 'cat', apron: 'gingham', hat: 'toque', extra: 'none' }, teacher: 'asha', tried: [], burns: 0, kneads: 0, whisks: 0, eggs: 0, chops: 0, reads: 0, resume: [], set: { units: 'metric', sound: 0.7, music: false, calm: false, big: false, tone: 2, look: 'auto', art: 'painted' }, met: false, real: [], stove: null, weeks: [], pal: 'pup', pals: {} });

/* ---------- a safe wrapper: storage can be full, blocked or missing ---------- */
const mem: Record<string, string> = {};
export const disk = {
  get(k: string): string | null { try { return localStorage.getItem(k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } },
  set(k: string, v: string): boolean { mem[k] = v; try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k: string) { delete mem[k]; try { localStorage.removeItem(k); } catch { /* storage blocked */ } },
};
const read = <T,>(k: string, d: T): T => { try { const s = disk.get(k); return s ? JSON.parse(s) as T : d; } catch { return d; } };
const accounts = () => read<Account[]>('aq:accounts', []);
const saveKey = (id: string) => 'aq:save:' + id;

let who = disk.get('aq:who') || 'guest';
let save: Save = load(who);
const subs = new Set<() => void>();
function load(id: string): Save { const s = read<Partial<Save> | null>(saveKey(id), null), b = blankSave(); return s ? { ...b, ...s, outfit: { ...b.outfit, ...s.outfit }, set: { ...b.set, ...s.set } } : b; }
/** cloud.ts listens here and sends changes online. */
let changed = () => {};
export const whenChanged = (f: () => void) => { changed = f; };
/** A short name for whose save this is: the guest, or a player, the same on every device. */
export const slot = () => { const e = account()?.email; if (!e) return 'guest'; let h = 5381; for (let i = 0; i < e.length; i++) h = (Math.imul(h, 33) ^ e.charCodeAt(i)) >>> 0; return 'p' + h.toString(36) + e.length; };
/** Take over a save that was merged with another device. */
export function adopt(s: Save) { const b = blankSave(); save = { ...b, ...s, outfit: { ...b.outfit, ...s.outfit }, set: { ...b.set, ...s.set } }; flush(); subs.forEach((f) => f()); }
function flush() {
  if (!disk.set(saveKey(who), JSON.stringify(save))) { // out of room: drop the oldest photos first, never the scores
    for (const a of [...save.log, ...save.real]) if (a.ph) { delete a.ph; if (disk.set(saveKey(who), JSON.stringify(save))) break; }
  }
}
export const getSave = () => save;
export const isGuest = () => who === 'guest';
export const account = () => accounts().find((a) => a.id === who) ?? null;
export function update(fn: (s: Save) => void) { save = { ...save, t: Date.now() }; fn(save); flush(); subs.forEach((f) => f()); changed(); }
export function useSave(): Save { const [, t] = useState(0); useEffect(() => { const f = () => t((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return save; }

/* ---------- sign up, log in ---------- */
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function digest(pw: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  if (globalThis.crypto?.subtle) { const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, k, 256)); }
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57; const s = salt + pw; for (let n = 0; n < 4000; n++) for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } return 'x' + (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
}
const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export async function signUp(name: string, email: string, pw: string): Promise<string | null> { // CLOUD
  name = name.trim(); email = email.trim().toLowerCase();
  if (name.length < 2) return 'Choose a name with at least 2 letters.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'That email address does not look right. It should look like name@example.com.';
  if (pw.length < 8) return 'Use at least 8 characters for the password.';
  if (accounts().some((a) => a.email === email)) return 'There is already a player with that email on this device. Log in instead.';
  const salt = newId(), acc: Account = { id: newId(), name, email, salt, hash: await digest(pw, salt), made: Date.now() };
  disk.set('aq:accounts', JSON.stringify([...accounts(), acc]));
  const mine: Save = isGuest() ? { ...save, name } : blankSave(name); // a guest keeps everything they cooked
  const wasGuest = isGuest(); who = acc.id; disk.set('aq:who', who); save = mine; flush(); if (wasGuest) disk.del(saveKey('guest')); subs.forEach((f) => f()); changed(); return null;
}
export async function logIn(email: string, pw: string): Promise<string | null> { // CLOUD
  const a = accounts().find((x) => x.email === email.trim().toLowerCase());
  if (!a) return 'No player with that email on this device. Check the spelling, or sign up.';
  if (await digest(pw, a.salt) !== a.hash) return 'That password does not match. Try again.';
  who = a.id; disk.set('aq:who', who); save = load(who); subs.forEach((f) => f()); changed(); return null;
}
/** The account is only on this device, so whoever holds the device may choose a new password. An online service does this by email. */
export async function newPassword(email: string, pw: string): Promise<string | null> { // CLOUD
  const a = accounts().find((x) => x.email === email.trim().toLowerCase());
  if (!a) return 'No player with that email on this device. Check the spelling, or sign up.';
  if (pw.length < 8) return 'Use at least 8 characters for the password.';
  const salt = newId(), hash = await digest(pw, salt); disk.set('aq:accounts', JSON.stringify(accounts().map((x) => (x.id === a.id ? { ...x, salt, hash } : x)))); return logIn(email, pw);
}
/** Whoever is left at the counter has already seen the welcome. */
export function logOut() { who = 'guest'; disk.set('aq:who', who); save = { ...load(who), met: true }; flush(); subs.forEach((f) => f()); changed(); }
export function deleteAccount() { const id = who; if (id !== 'guest') disk.set('aq:accounts', JSON.stringify(accounts().filter((a) => a.id !== id))); disk.del(saveKey(id)); logOut(); }

/* ---------- moving a kitchen to another device ---------- */
export const backupCode = () => { const s = { ...save, log: save.log.map(({ ph, ...a }) => a), real: save.real.map(({ ph, ...a }) => a), resume: [], stove: null }; return 'AQ1.' + btoa(unescape(encodeURIComponent(JSON.stringify(s)))); };
export function restore(code: string): string | null {
  try { const s = JSON.parse(decodeURIComponent(escape(atob(code.trim().replace(/^AQ1\./, ''))))) as Save; if (s.v !== 1 || !Array.isArray(s.log)) throw 0; const b = blankSave(save.name); save = { ...b, ...s, name: isGuest() ? s.name : save.name, set: { ...b.set, ...s.set }, outfit: { ...b.outfit, ...s.outfit }, t: Date.now() }; flush(); subs.forEach((f) => f()); changed(); return null; } catch { return 'That code is not complete. Copy all of it, starting with AQ1.'; }
}

/* ---------- questions the screens ask ---------- */
export const attempts = (s: Save, r: string) => s.log.filter((a) => a.r === r);
export const atHome = (s: Save, r: string) => s.real.filter((a) => a.r === r);
export const bestOf = (s: Save, r: string) => attempts(s, r).filter((a) => !a.part).reduce((m, a) => Math.max(m, a.s), 0);
export const mastery = (s: Save, r: string) => { const a = attempts(s, r).filter((x) => !x.part && x.s >= 65); return a.some((x) => x.m === 'memory') ? 3 : a.some((x) => x.m === 'practice') ? 2 : a.length ? 1 : 0; };
