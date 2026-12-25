/** Every picture exists twice: painted by hand, which is how the game looks, and as a photograph for players who prefer that (Settings, Food style). The one-file version only carries the painted ones. */
import { gl } from '../play/gl';
import dayPaint from '../assets/paint/kitchen-day.webp';
import nightPaint from '../assets/paint/kitchen-night.webp';
import foodsPaint from '../assets/foods.webp';
import dayPhoto from '../assets/kitchen-day.webp';
import nightPhoto from '../assets/kitchen-night.webp';
import foodsPhoto from '../assets/foods-photo.webp';

const all = (g: Record<string, string>) => new Map(Object.entries(g).map(([k, v]) => [k.slice(k.lastIndexOf('/') + 1, -5), v]));
const PAINT = all(import.meta.glob('../assets/dish/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>), PHOTO = ONE_FILE ? new Map<string, string>() : all(import.meta.glob('../assets/photo/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>);
const photo = () => !gl.painted && !ONE_FILE;
export const dishUrl = (id: string) => (photo() && PHOTO.get(id)) || PAINT.get(id);
export const kitchenUrl = (night: boolean) => (ONE_FILE || gl.painted ? (night ? nightPaint : dayPaint) : night ? nightPhoto : dayPhoto);
export const foodsUrl = () => (ONE_FILE || gl.painted ? foodsPaint : foodsPhoto);
