/** A small picture of an ingredient, cut from one sheet of 3D renders (made by tools/dev/atlas.mjs in the order of FOODS). */
import { FOODS } from '../art/foods';
import { foodsUrl } from '../art/pics';

const COLS = 15, ids = Object.keys(FOODS), ROWS = Math.ceil(ids.length / COLS), at = new Map(ids.map((k, i) => [k, i]));
export function FoodPic({ id, size = 64 }: { id: string; size?: number }) {
  const i = at.get(id) ?? 0, c = i % COLS, r = Math.floor(i / COLS);
  return <span class="foodpic" aria-hidden="true" style={{ width: size, height: size, backgroundImage: `url("${foodsUrl()}")`, backgroundSize: `${COLS * 100}% ${ROWS * 100}%`, backgroundPosition: `${(c / (COLS - 1)) * 100}% ${(r / (ROWS - 1)) * 100}%` }} />;
}
