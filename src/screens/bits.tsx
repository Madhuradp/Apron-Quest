/** Small pictures several screens share. */
import { HatPic, Mascot } from '../art/Doll';
import { fabric, fabricUrl } from '../art/fabrics';
import type { Item } from '../data/rewards';

export const Spoons = ({ n }: { n: number }) => <span class="spoonrow" role="img" aria-label={`${n} of 5 spoons`}>{[1, 2, 3, 4, 5].map((i) => <svg key={i} viewBox="0 0 24 44" class={i <= n ? 'on' : ''}><path d="M12 2C6 2 4 8 5 13C6 18 9 19 10 20L9 40Q12 44 15 40L14 20C15 19 18 18 19 13C20 8 18 2 12 2Z" /></svg>)}</span>;
export const ItemPic = ({ i }: { i: Item }) => i.slot === 'apron' ? <span class="swatch" style={{ backgroundImage: fabricUrl(i.id), backgroundSize: `${Math.max(28, Math.round(fabric(i.id).size * 0.78))}px` }} /> : i.slot === 'hat' ? <HatPic id={i.id} /> : <Mascot outfit={{ mascot: i.slot === 'mascot' ? i.id : 'bear', apron: 'gingham', hat: 'none', extra: i.slot === 'extra' ? i.id : 'none' }} size={86} act="none" still />;
