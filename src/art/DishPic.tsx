/** Pictures of the finished dishes, taken from the 3D ones. A dish that went wrong is shown a little darker or paler. */
import { useRef } from 'preact/hooks';
import type { Look } from '../core/types';
import { dishUrl } from './pics';
export { dishUrl };
export function DishPic({ id, look, class: k }: { id: string; look?: Look; class?: string; size?: number }) {
  const r = useRef<HTMLImageElement>(null), f = look && (look.burn > 0.15 || look.pale > 0.25) ? `brightness(${(1 - look.burn * 0.45 + look.pale * 0.08).toFixed(2)}) saturate(${(1 - look.burn * 0.3 - look.pale * 0.3).toFixed(2)}) contrast(${(1 + look.burn * 0.15).toFixed(2)})` : undefined;
  return <img ref={(e) => { r.current = e; if (e?.complete && e.naturalWidth) e.classList.add('in'); }} src={dishUrl(id)} class={'dishpic ' + (k ?? '')} alt="" width="540" height="540" loading="lazy" decoding="async" style={f ? { filter: f } : undefined} onLoad={() => r.current?.classList.add('in')} />;
}
