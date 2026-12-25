/** Reasons to come back that do not punish anybody for a busy day: one dish of the day, and three days a week. */
import { RECIPES } from '../data';
import { hash, rng, shuffle } from './util';
import type { Recipe } from './types';
import type { Save } from './store';

export const WEEK = { days: 3, bonus: 80 };
const DAY = 86400000, midnight = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
/** the Monday this moment belongs to */
export const monday = (t: number) => { const d = new Date(midnight(t)); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const key = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const weekKey = (t: number) => key(monday(t));
export const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export interface Day { game: boolean; real: boolean; today: boolean; ahead: boolean }
/** Which days of this week had cooking in them, in the game or at home. */
export function thisWeek(s: Save, now = Date.now()): Day[] {
  const m = monday(now), g = new Set(s.log.map((a) => key(a.at))), r = new Set(s.real.map((a) => key(a.at)));
  return NAMES.map((_, i) => { const d = new Date(m); d.setDate(d.getDate() + i); const k = key(d.getTime()); return { game: g.has(k), real: r.has(k), today: k === key(now), ahead: d.getTime() > now }; });
}
export const daysDone = (s: Save, now = Date.now()) => thisWeek(s, now).filter((d) => d.game || d.real).length;
/** The same dish for the whole day. Beginners get an easy one, and what you never cooked comes first. */
export function dishOfDay(s: Save, now = Date.now()): Recipe {
  const t = midnight(now), before = s.log.filter((a) => a.at < t), n = new Set(before.map((a) => a.r)).size, top = n < 4 ? 1 : n < 12 ? 2 : 3, seen = new Set([...before.map((a) => a.r), ...s.real.filter((a) => a.at < t).map((a) => a.r)]);
  const fit = RECIPES.filter((r) => r.level <= top), fresh = fit.filter((r) => !seen.has(r.id)), pool = fresh.length > 2 ? fresh : fit, day = Math.floor((t + DAY / 2) / DAY); return shuffle(pool, rng(hash('round' + Math.floor(day / pool.length))))[day % pool.length];
}
/** Double stitches, once, for cooking the dish of the day. */
export const DAILY = 2;
export const dailyLeft = (s: Save, r: string, now = Date.now()) => dishOfDay(s, now).id === r && !s.log.some((a) => a.r === r && !a.part && a.at >= midnight(now));
/** Three days in the kitchen, in the game or at home, earn a bonus once a week. Call it inside update(). */
export function claimWeek(q: Save, now = Date.now()): boolean { const k = weekKey(now); if (q.weeks.includes(k) || daysDone(q, now) < WEEK.days) return false; q.weeks = [...q.weeks, k]; q.xp += WEEK.bonus; return true; }
