import { Mascot, Pet, Portrait } from '../art/Doll';
import { useState } from 'preact/hooks';
import { TEACHERS } from '../art/teachers';
import { sfx } from '../core/sound';
import { update, useSave } from '../core/store';
import { cx as cls } from '../core/util';
import { ITEMS, Slot, item, owned } from '../data/rewards';
import { FRIEND, PETS, dishesWith, petOpen } from '../data/pets';
import { ItemPic } from './bits';

type Tab = Slot | 'teacher' | 'pets';
const TABS: [Tab, string][] = [['mascot', 'Mascot'], ['apron', 'Apron'], ['hat', 'Hat'], ['extra', 'Extras'], ['teacher', 'Instructor'], ['pets', 'Pets']];
export function Wardrobe({ init }: { init: { tab?: string } }) {
  const s = useSave(), [tab, setTab] = useState<Tab>((init.tab as any) ?? 'apron'), [try_, setTry] = useState<{ slot: Slot; id: string } | null>(null), fit = try_ ? { ...s.outfit, [try_.slot]: try_.id } : s.outfit, list = ITEMS.filter((i) => i.slot === tab), mine = ITEMS.filter((i) => owned(s, i)).length, cur = try_ && item(try_.slot, try_.id);
  return <div class="page wardrobe"><div class="mirror"><Mascot outfit={fit} mood={try_ ? 'wow' : 'happy'} act={try_ ? 'cheer' : 'idle'} /><p>{cur ? <><b>{cur.name}</b><br />To unlock: {cur.how.charAt(0).toLowerCase() + cur.how.slice(1)}</> : <><b>{item('mascot', s.outfit.mascot)?.name}</b><br />{mine} of {ITEMS.length} things unlocked</>}</p></div>
    <div class="closet"><h1>Wardrobe</h1><p class="lead">Your apron dresses the whole kitchen. Cook more to earn new things.</p><div class="tabs" role="tablist">{TABS.map(([k, n]) => <button key={k} type="button" role="tab" aria-selected={tab === k} class={cls('tab', tab === k && 'on')} onClick={() => { setTab(k); setTry(null); }}>{n}{k !== 'teacher' && k !== 'pets' && s.fresh.some((f) => f.startsWith(k + ':')) && <i class="newdot" aria-label="new" />}</button>)}</div>
      {tab === 'teacher' ? <div class="teachers">{TEACHERS.map((t) => <button key={t.id} type="button" class={cls('teacher pocket', s.teacher === t.id && 'on')} aria-pressed={s.teacher === t.id} onClick={() => { sfx(t.id === 'honk' ? 'honk' : 'pop'); update((q) => { q.teacher = t.id; }); }}><Portrait id={t.id} mood={s.teacher === t.id ? 'happy' : 'calm'} talk={s.teacher === t.id} still={s.teacher !== t.id} /><span><b>{t.name}</b><em>{t.role}</em><q>{t.line}</q></span></button>)}</div>
        : tab === 'pets' ? <><p class="petlead">You are asked who comes along every time you cook. After {FRIEND} dishes together, a pet wears a scarf cut from your apron.</p><div class="teachers">{PETS.map((p) => { const ok = petOpen(s, p), n = dishesWith(s, p.id); return <div key={p.id} class={cls('teacher petrow pocket', !ok && 'shut')}><Pet id={p.id} mood="happy" scarf={n >= FRIEND ? s.outfit.apron : ''} class="palpic" /><span><b>{p.name}</b><em>{p.kind[0].toUpperCase() + p.kind.slice(1)}{n > 0 ? `, ${n} ${n === 1 ? 'dish' : 'dishes'} together` : ''}</em><q>{ok ? `${p.notices}. ${p.can}.` : `To meet ${p.name}: ${p.how!.charAt(0).toLowerCase() + p.how!.slice(1)}.`}</q></span></div>; })}</div></>
        : <div class="items">{list.map((i) => { const ok = owned(s, i), key = i.slot + ':' + i.id, on = s.outfit[i.slot] === i.id; return <button key={key} type="button" class={cls('item', on && !try_ && 'on', !ok && 'locked', s.fresh.includes(key) && 'new')} aria-pressed={on} onClick={() => { if (!ok) { sfx('tap'); setTry(try_?.id === i.id ? null : { slot: i.slot, id: i.id }); return; } sfx('pop'); setTry(null); update((q) => { q.outfit = { ...q.outfit, [i.slot]: i.id }; q.fresh = q.fresh.filter((f) => f !== key); }); }}><ItemPic i={i} /><b>{i.name}</b><span>{ok ? (on ? 'Wearing it' : 'Tap to wear') : i.how}</span></button>; })}</div>}</div></div>;
}
