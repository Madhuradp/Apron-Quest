/** Shows an activity in 3D where the device can, and as a flat picture where it cannot. Rules and touches are the same for both. */
import type { Ctx } from '../art/paint';
import { Pt, Scene, View } from './Scene';
import { Props3, Scene3, can3D } from './Scene3';
type Touch = { label: string; down?: (p: Pt) => void; move?: (p: Pt) => void; up?: (p: Pt) => void; hover?: (p: Pt) => void; cursor?: string };
export function Stage({ draw, bg, cloth, three, ...touch }: Touch & { draw: (c: Ctx, v: View) => void; bg?: any; cloth?: string; three: Omit<Props3, keyof Touch> }) { return can3D() ? <Scene3 {...three} {...touch} /> : <Scene bg={bg} cloth={cloth} draw={draw} {...touch} />; }
/** helpers for the marks drawn over the 3D view */
export const dot = (c: Ctx, [x, y]: [number, number], r = 8, col = 'rgba(232,69,44,.92)') => { c.beginPath(); c.arc(x, y, r + 3, 0, 7); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); };
/** a dashed ring lying on the table */
export const ring = (c: Ctx, at: (x: number, y: number, h?: number) => [number, number], x: number, y: number, r: number, o: { h?: number; col?: string; w?: number; sq?: (a: number) => number } = {}) => { c.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, q = r * (o.sq?.(a) ?? 1), p = at(x + Math.cos(a) * q, y + Math.sin(a) * q, o.h ?? 0); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.setLineDash([16, 13]); c.lineCap = 'round'; c.lineWidth = (o.w ?? 5) + 4; c.strokeStyle = 'rgba(20,24,60,.28)'; c.stroke(); c.lineWidth = o.w ?? 5; c.strokeStyle = o.col ?? 'rgba(255,255,255,.95)'; c.stroke(); c.setLineDash([]); };
/** an arrow that nudges in the direction to move */
export const nudge = (c: Ctx, a: [number, number], b: [number, number], t: number) => { const k = (t * 0.8) % 1, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, w = Math.atan2(b[1] - a[1], b[0] - a[0]); c.save(); c.globalAlpha = Math.sin(k * Math.PI); c.translate(x, y); c.rotate(w); c.lineCap = c.lineJoin = 'round'; for (const [col, l] of [['rgba(20,24,60,.35)', 17], ['#fff', 11]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = l; c.beginPath(); c.moveTo(-26, -26); c.lineTo(0, 0); c.lineTo(-26, 26); c.stroke(); } c.restore(); };
