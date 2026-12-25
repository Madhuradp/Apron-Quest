/** Weighing, pouring, spooning and counting. */
import { useRef, useState } from 'preact/hooks';
import { food } from '../../art/foods';
import { Ctx, blob, ell, fade, gloss, mix, paint, rr, shadow, tone } from '../../art/paint';
import { amountRes } from '../../core/score';
import { pour, spoonful, tip } from '../../core/foodsound';
import { sfx } from '../../core/sound';
import type { MeasureStep, Res } from '../../core/types';
import { amountText, amtKey, foodId, frac, ingName, qty } from '../../core/units';
import { avg, clamp } from '../../core/util';
import { Measure3 } from '../../three/measure3';
import { Scene, View } from '../Scene';
import { Scene3, Stage3, can3D } from '../Scene3';
import { Act, Gauge, Hold, Note, addFlaw, useAuto, useOnce, useTick } from '../kit';

const SP: [string, string, number][] = [['1 tbsp', 'tbsp', 3], ['1 tsp', 'tsp', 1], ['½ tsp', '½', 0.5], ['¼ tsp', '¼', 0.25]];
export function Measure({ s, cx, done }: Act<MeasureStep>) {
  const fin = useOnce(done), items = s.items.filter((a) => cx.has(amtKey(a))), autos = (s.auto ?? []).filter((a) => cx.has(amtKey(a)));
  const [i, setI] = useState(0), st = useRef({ a: 0, hold: false, ht: 0, drip: 0, in: autos.map((a) => ({ id: foodId(cx.amt(a).ing), k: 0.4 })) as { id: string; k: number }[], pts: [] as number[], fl: [] as Res['flaws'], drops: [] as { x: number; y: number; v: number }[], tilt: 0, shake: 0 }).current; useTick(70);
  const cur = items[i], A = cur ? cx.amt(cur) : null, u = A?.ing.u, n = A?.n ?? 1, id = A ? foodId(A.ing) : 'flour', kind = u === 'g' ? 'scale' : u === 'ml' ? 'jug' : u === 'tsp' || u === 'tbsp' ? 'spoon' : 'count', liquid = food(id).p === 'pool' || kind === 'jug';
  const unit = u === 'tbsp' ? 3 : 1, top = n * 1.6;
  const next = (got = st.a) => {
    if (!A) return; const r = amountRes(A.ing, n, got); st.pts.push(r.s); addFlaw(st.fl, r.fl); cx.ratio[A.ing.k] = got / n; st.in.push({ id, k: clamp(got / n, 0, 2) * (kind === 'scale' || kind === 'jug' ? clamp(n / 220, 0.35, 1.3) : 0.32) }); st.a = 0; st.hold = false; pour(null, 0);
    sfx(r.s > 90 ? 'good' : r.s > 60 ? 'tap' : 'bad'); cx.mood(r.s > 90 ? 'happy' : r.s > 60 ? 'calm' : 'worried', r.s > 96 ? 'Spot on.' : undefined);
    if (i + 1 < items.length) setI(i + 1); else end();
  };
  const end = () => fin({ pts: st.pts.length ? { m: avg(st.pts) } : {}, flaws: st.fl, good: st.pts.length ? avg(st.pts) > 94 ? 'Measured to the gram' : undefined : undefined });
  useAuto(cx, (q) => { for (const a of items) { const { ing, n } = cx.amt(a), g = n * (q > 0.5 ? 1 + (1 - q) * 0.3 : 1.6), r = amountRes(ing, n, g); st.pts.push(r.s); addFlaw(st.fl, r.fl); cx.ratio[ing.k] = g / n; } end(); });
  const bowl = (c: Ctx, y: number) => { // glass bowl from the side, filled in layers
    const R = 250, H = 230, rim = () => { c.beginPath(); c.moveTo(-R, y - H); c.bezierCurveTo(-R + 10, y - 40, -R * 0.62, y, 0, y); c.bezierCurveTo(R * 0.62, y, R - 10, y - 40, R, y - H); }; let lv = 0; c.save(); rim(); c.closePath(); c.save(); c.clip();
    c.fillStyle = 'rgba(220,240,250,.55)'; c.fillRect(-R, y - H, R * 2, H); const all = [...st.in, ...(cur && kind !== 'jug' ? [{ id, k: (st.a / n) * (kind === 'scale' ? clamp(n / 220, 0.35, 1.3) : 0.32) }] : [])], sum = all.reduce((q, l) => q + l.k, 0), sc = Math.min(1, 2.5 / Math.max(0.1, sum)) * 78;
    for (const l of all) { const h = l.k * sc, col = food(l.id).c[0], pool = food(l.id).p === 'pool'; if (h < 0.5) continue; const yy = y - lv; paint(c, () => { c.beginPath(); c.moveTo(-R, yy + 40); c.lineTo(-R, yy - h * (pool ? 1 : 0.55)); if (pool) c.lineTo(R, yy - h); else c.bezierCurveTo(-R * 0.4, yy - h * 1.35, R * 0.35, yy - h * 1.4, R, yy - h * 0.55); c.lineTo(R, yy + 40); c.closePath(); }, col, { box: [-R, yy - h * 1.3, R * 2, h * 1.6], line: 2, strokes: 9, seed: l.id.length }); lv += h; }
    c.restore(); rim(); c.lineWidth = 9; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke(); c.lineWidth = 2.6; c.strokeStyle = 'rgba(80,110,140,.65)'; c.stroke(); gloss(c, -R * 0.66, y - H * 0.56, 22, 74, 0.35, 0.9); c.restore(); ell(c, 0, y - H, R, 26); c.lineWidth = 7; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke(); c.lineWidth = 2; c.strokeStyle = 'rgba(80,110,140,.6)'; c.stroke(); return y - lv;
  };
  /** pouring speeds up the longer you hold */
  const tick = (v: View) => {
    const { cur, n, id, top } = now.current;
    if (st.hold && cur) { st.ht += v.dt; const f = (0.07 + 0.62 * clamp(st.ht / 1.7) ** 1.6) * n; st.a = Math.min(n * 2.6, st.a + f * v.dt); st.drip = 0.16; } else if (st.drip > 0) { st.drip -= v.dt; st.a += n * 0.05 * v.dt; }
    st.tilt += ((st.hold ? 1 : 0) - st.tilt) * Math.min(1, v.dt * 9); pour(cur && (st.hold || st.drip > 0) ? id : null, st.hold ? 0.3 + clamp(st.ht / 1.7) * 0.7 : 0.15, st.a / top);
  };
  const now = useRef({ cur, n, kind, id, top, a0: 0 }); now.current = { cur, n, kind, id, top, a0: now.current.a0 };
  const make = (S: Stage3) => {
    const m = new Measure3(); S.root.add(m.g); let key = '', last = 0;
    return (v: View) => { tick(v); const q = now.current, k = q.cur ? q.id + '|' + q.kind + '|' + q.n : ''; if (q.cur && k !== key) { key = k; last = 0; m.item(q.id, q.kind as 'scale', q.top, q.n, cx.learn); } if (q.kind === 'spoon' && st.a > last + 1e-6) m.dip(); last = st.a; if (key) m.step(v.t, v.dt, { a: st.a, n: q.n, hold: st.hold, flow: st.hold ? 0.25 + clamp(st.ht / 1.7) * 0.75 : st.drip > 0 ? 0.12 : 0, tilt: st.tilt, layers: st.in, k: (st.a / q.n) * (q.kind === 'scale' ? clamp(q.n / 220, 0.35, 1.3) : 0.32), text: q.cur ? `${Math.round(st.a)} g` : '0 g' }); };
  };
  const draw = (c: Ctx, v: View) => {
    tick(v);
    const col = food(id).c[0], base = Math.min(v.hh - 60, 420); let surf = 0;
    if (kind === 'jug') {
      const H = 520, W = 200, y0 = base, lv = clamp(st.a / top), wall = () => { c.beginPath(); c.moveTo(-W, y0 - H); c.lineTo(-W * 0.86, y0); c.lineTo(W * 0.86, y0); c.lineTo(W, y0 - H); }; shadow(c, 0, y0 + 6, 250, 34, 0.4); c.save(); wall(); c.closePath(); c.save(); c.clip(); c.fillStyle = 'rgba(224,242,250,.6)'; c.fillRect(-W, y0 - H, W * 2, H); const yy = y0 - lv * (H - 70), w = Math.sin(v.t * 9) * (st.hold ? 7 : 1.4);
      c.fillStyle = fade(col, food(id).p === 'pool' ? 0.95 : 0.9); c.beginPath(); c.moveTo(-W, yy); c.quadraticCurveTo(-W / 2, yy + w, 0, yy); c.quadraticCurveTo(W / 2, yy - w, W, yy); c.lineTo(W, y0); c.lineTo(-W, y0); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-W, yy - 2, W * 2, 6); c.restore(); wall(); c.lineJoin = 'round';
      c.lineWidth = 11; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke(); c.lineWidth = 3; c.strokeStyle = 'rgba(70,100,140,.7)'; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 34; c.beginPath(); c.arc(W + 16, y0 - H * 0.56, 98, -1.3, 1.35); c.stroke(); c.strokeStyle = 'rgba(70,100,140,.5)'; c.lineWidth = 3; c.beginPath(); c.arc(W + 16, y0 - H * 0.56, 115, -1.3, 1.35); c.stroke(); c.beginPath(); c.arc(W + 16, y0 - H * 0.56, 81, -1.3, 1.35); c.stroke();
      const raw = top / 5, mag = 10 ** Math.floor(Math.log10(raw)), stp = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= raw)!; c.fillStyle = '#c8321e'; c.strokeStyle = '#c8321e'; c.font = "700 30px Deg,'Zen Maru Gothic',sans-serif"; c.textAlign = 'left'; for (let m = stp / 2; m <= top; m += stp / 2) { const y = y0 - (m / top) * (H - 70), big = Math.abs(m / stp - Math.round(m / stp)) < 0.01; c.lineWidth = big ? 5 : 3; c.beginPath(); c.moveTo(-W * 0.86, y); c.lineTo(-W * 0.86 + (big ? 62 : 34), y); c.stroke(); if (big) c.fillText(`${Math.round(m)}`, -W * 0.86 + 72, y + 10); } gloss(c, W * 0.62, y0 - H * 0.6, 16, 150, 0.03, 0.8); c.restore(); surf = y0 - clamp(lv, 0, 1) * (H - 70); if (cx.learn) { const ty = y0 - (n / top) * (H - 70); c.setLineDash([14, 10]); c.strokeStyle = '#2f8a4a'; c.lineWidth = 6; c.beginPath(); c.moveTo(-W - 40, ty); c.lineTo(W + 6, ty); c.stroke(); c.setLineDash([]); c.fillStyle = '#2f8a4a'; c.beginPath(); c.moveTo(-W - 40, ty); c.lineTo(-W - 74, ty - 18); c.lineTo(-W - 74, ty + 18); c.fill(); }
    } else {
      const y0 = kind === 'scale' ? base - 120 : base - 10; shadow(c, 0, base + 8, 330, 40, 0.4);
      if (kind === 'scale') { paint(c, () => rr(c, -300, base - 118, 600, 124, 34), '#e8452c', { box: [-300, base - 118, 600, 124], line: 5 }); paint(c, () => rr(c, -150, base - 90, 300, 74, 14), '#25304f', { box: [-150, base - 90, 300, 74], line: 4, strokes: 2 }); c.fillStyle = '#bff5c9'; c.font = "700 56px Deg,'Zen Maru Gothic',sans-serif"; c.textAlign = 'center'; c.fillText(cur ? `${Math.round(st.a)} g` : '0 g', 0, base - 34); paint(c, () => ell(c, 0, base - 122, 262, 20), '#dfe4ea', { box: [-262, base - 142, 524, 40], line: 4 }); }
      surf = bowl(c, y0 - 4);
    }
    if (cur && (kind === 'scale' || kind === 'jug')) { const x = 190, y = Math.max(-v.hh + 150, -330); c.save(); c.translate(x, y + st.tilt * 10); c.rotate(-st.tilt * 1.75); c.scale(2.7, 2.7); food(id).icon(c); c.restore(); if (st.hold || st.drip > 0) { const sx = x - 150, sy = y + 60, wd = 10 + clamp(st.ht) * 24; if (liquid) { const g = c.createLinearGradient(0, sy, 0, surf); g.addColorStop(0, col); g.addColorStop(1, fade(col, 0.8)); c.strokeStyle = g; c.lineWidth = wd; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx + 26, sy); c.bezierCurveTo(sx, sy + 20, sx - 10, sy + 80, sx - 14 + Math.sin(v.t * 20) * 3, surf); c.stroke(); } else for (let k = 0; k < 26; k++) { const p = (v.t * 2.4 + k / 26) % 1; c.fillStyle = tone(col, (k % 3 - 1) * 0.12); ell(c, sx + Math.sin(k * 9.1) * wd * 1.2 - p * 16, sy + p * (surf - sy), 7, 7); c.fill(); } } }
    st.shake = Math.max(0, st.shake - v.dt * 3);
  };
  if (!cur) return <div class="act"><Scene label="An empty bowl" draw={draw} /><div class="ctl"><Note tone="bad">You did not bring anything to measure here.</Note><button type="button" class="btn go" onClick={end}>Carry on</button></div></div>;
  const tsp = Math.round(st.a * unit * 4) / 4, shown = kind === 'spoon' ? (unit === 3 ? `${Math.floor(tsp / 3) ? `${Math.floor(tsp / 3)} tbsp` : ''}${tsp % 3 ? ` ${frac(tsp % 3)} tsp` : ''}`.trim() || 'nothing yet' : tsp ? `${frac(tsp)} tsp` : 'nothing yet') : qty(kind === 'count' ? st.a : Math.round(st.a), u!);
  const add = (k: number) => { st.a = Math.max(0, st.a + k); if (k < 0) sfx('tap'); else if (kind === 'spoon') spoonful(id); else tip(id); };
  const touch = { label: `Measuring ${ingName(A!.ing)}`, down: () => { if (kind === 'scale' || kind === 'jug') { st.hold = true; st.ht = 0; } else if (kind === 'count') add(1); }, up: () => { st.hold = false; } };
  return <div class="act">{can3D() ? <Scene3 place="wood" make={make} box={[8.6, 6.8, 5.2]} pitch={24} centre={[0.3, 3.0, 0]} {...touch} /> : <Scene draw={draw} {...touch} />}
    <div class="ctl">
      <div class="mhead"><strong>{ingName(A!.ing)}</strong><span>{cx.learn ? <>needs {amountText(A!.ing, cx.set.units, n)}</> : <>how much does it need?</>}</span><em>{items.length > 1 ? `${i + 1} of ${items.length}` : ''}</em></div>
      {(kind === 'scale' || kind === 'jug') && <>{cx.learn && <Gauge v={st.a / top} zone={[(n * 0.96) / top, (n * 1.04) / top]} label={shown} />}<div class="row"><Hold on={(d) => { st.hold = d; if (d) st.ht = 0; }} class="grow">Hold to pour</Hold><button type="button" class="btn ghost" disabled={st.a <= 0} onClick={() => { st.a = Math.max(0, st.a - n * 0.035); sfx('tap'); }}>Take a little out</button></div></>}
      {kind === 'spoon' && <><div class="spoons">{SP.map(([l, , t], k) => <button key={l} type="button" class={`btn sp sp${k}`} onClick={() => add(t / unit)}>{l}</button>)}</div><div class="row between"><span class="read">In the bowl: <b>{shown}</b></span><button type="button" class="btn ghost" disabled={st.a <= 0} onClick={() => { st.a = 0; sfx('tap'); }}>Tip it out</button></div></>}
      {kind === 'count' && <div class="row between"><button type="button" class="round big" aria-label="One less" disabled={st.a <= 0} onClick={() => add(n < 1 ? -0.5 : -1)}>−</button><span class="read big"><b>{frac(st.a)}</b></span><button type="button" class="round big" aria-label="One more" onClick={() => add(n < 1 || n % 1 ? 0.5 : 1)}>+</button></div>}
      <button type="button" class="btn go" disabled={st.a <= 0} onClick={() => next()}>{i + 1 < items.length ? 'That is enough, next' : 'That is enough'}</button>
    </div></div>;
}
