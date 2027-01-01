/** Apron quests: how far along you are, and which dishes get you there. */
import { Mascot } from '../art/Doll';
import type { Go } from '../app';
import { sfx } from '../core/sound';
import { Save, useSave } from '../core/store';
import { cx as cls } from '../core/util';
import { recipe } from '../data';
import { ITEMS, Item, along, helps, left, owned } from '../data/rewards';
import { DishPic } from '../art/DishPic';
import { ItemPic } from './bits';

const say = (i: Item, s: Save) => { const q = i.at?.(s); if (!q) return ''; return i.dishes?.length === 1 ? (q[0] ? `Best so far ${q[0]}` : '') : `${Math.min(q[0], q[1])} of ${q[1]}`; };
/** a seam that gets sewn as you go */
export function Sewn({ i }: { i: Item }) { const s = useSave(), t = say(i, s); return i.at ? <span class="sewn"><span class="seam"><i style={{ width: `${along(s, i) * 100}%` }} /></span>{t && <em>{t}</em>}</span> : null; }
/** where the pattern comes from */
export const ClothStory = ({ i }: { i: Item }) => (i.cloth ? <p class="clothsay"><b>{i.cloth.from}</b>{i.cloth.say}</p> : null);
/** under a locked thing in the wardrobe: the way to it */
export function QuestPanel({ i, go, doll }: { i: Item; go: Go; doll: boolean }) {
  const s = useSave(), todo = left(s, i), few = (i.dishes?.length ?? 0) <= 5, cooked = few && (i.dishes?.length ?? 0) > 1 ? i.dishes!.filter((d) => !todo.includes(d)) : [], show = todo.slice(0, 6);
  return <div class="quest pocket" ref={(el) => { if (el && !el.dataset.seen) { el.dataset.seen = '1'; el.scrollIntoView?.({ block: 'nearest', behavior: s.set.calm || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }}>{doll && <Mascot outfit={{ ...s.outfit, [i.slot]: i.id }} mood="wow" act="cheer" size={150} />}<div><h2>{i.name}</h2><p>{i.how}.</p><Sewn i={i} /><ClothStory i={i} />
    {show.length > 0 && <><p class="tiny">{i.dishes!.length === 1 ? 'This is the dish' : cooked.length ? 'Still to cook' : 'Dishes that count'}</p><div class="qdishes">{show.map((d) => <button key={d} type="button" class="qdish" onClick={() => { sfx('tap'); go('recipe-' + d); }}><DishPic id={d} size={120} /><span>{recipe(d)!.name}</span></button>)}</div>{todo.length > show.length && <p class="tiny">And {todo.length - show.length} more.</p>}</>}
    {cooked.length > 0 && <p class="tiny">Already cooked: {cooked.map((d) => recipe(d)!.name).join(', ')}.</p>}</div></div>;
}
/** small label with a swatch */
export function QuestTag({ i, onClick }: { i: Item; onClick?: () => void }) { const s = useSave(), t = say(i, s), C = <><ItemPic i={i} /><span><b>{i.name}{i.slot === 'apron' ? ' apron' : ''}</b><em>{t ? `${t}. ` : ''}{i.how}</em></span></>; return onClick ? <button type="button" class="qtag" onClick={onClick}>{C}</button> : <div class="qtag">{C}</div>; }
/** on the recipe page: what this dish would bring closer */
export function Earns({ id, go }: { id: string; go: Go }) {
  const s = useSave(), l = helps(s, id).filter((i) => i.slot === 'apron').slice(0, 2); if (!l.length) return null;
  return <section class="earns"><h2>{l.length > 1 ? 'Aprons this dish helps you earn' : 'An apron this dish helps you earn'}</h2><div class="qtags">{l.map((i) => <QuestTag key={i.id} i={i} onClick={() => { sfx('tap'); go('wardrobe', { tab: i.slot, look: i.id }); }} />)}</div></section>;
}
/** on the results page: what came closer just now */
export function Closer({ id }: { id: string }) { const s = useSave(), l = ITEMS.filter((i) => i.slot === 'apron' && i.dishes?.includes(id) && !owned(s, i) && along(s, i) > 0).sort((a, b) => along(s, b) - along(s, a)).slice(0, 2); return l.length ? <div class="closer"><h2>Getting closer</h2><div class="qtags">{l.map((i) => <QuestTag key={i.id} i={i} />)}</div></div> : null; }
/** on the kitchen page: the aprons that are nearly sewn */
export function NextAprons({ go }: { go: Go }) {
  const s = useSave(), first = ['asanoha', 'ajrakh', 'perugia'], todo = ITEMS.filter((i) => i.slot === 'apron' && i.dishes && !owned(s, i)), l = todo.sort((a, b) => along(s, b) - along(s, a) || first.indexOf(b.id) - first.indexOf(a.id) || a.dishes!.length - b.dishes!.length).slice(0, 3);
  if (!l.length) return null; const mine = ITEMS.filter((i) => i.slot === 'apron'), have = mine.filter((i) => owned(s, i)).length;
  return <section class="resume nextap"><div class="between row"><h2>Your next aprons</h2><button type="button" class="link" onClick={() => go('wardrobe', { tab: 'apron' })}>{have} of {mine.length} sewn</button></div><div class="rrow">{l.map((i) => { const d = left(s, i)[0]; return <div class="rcard" key={i.id}><ItemPic i={i} /><div><b>{i.name}</b><p>{i.how}</p><Sewn i={i} />{d && <div class="row"><button type="button" class={cls('btn small')} onClick={() => go('recipe-' + d)}>{recipe(d)!.name}</button></div>}</div></div>; })}</div></section>;
}
