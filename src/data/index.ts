import type { Recipe } from '../core/types';
import { pasta } from './recipes/pasta';
import { onepot } from './recipes/onepot';
import { soups } from './recipes/soups';
import { indian } from './recipes/indian';
import { street } from './recipes/street';
import { morning } from './recipes/morning';
import { bakes } from './recipes/bakes';
import { sweets } from './recipes/sweets';
import { bowls } from './recipes/bowls';
import { sharing } from './recipes/sharing';
import { fun } from './recipes/fun';
import { festival } from './recipes/festival';
import { easy } from './recipes/easy';
import { veg } from './recipes/veg';
import { bright } from './recipes/bright';
import { vegan } from './recipes/vegan';

export const RECIPES: Recipe[] = [...pasta, ...onepot, ...soups, ...indian, ...street, ...morning, ...bakes, ...sweets, ...bowls, ...sharing, ...fun, ...festival, ...easy, ...veg, ...vegan, ...bright];
/** shelves that came later, and the earlier dishes that belong on them too */
const ALSO: Record<string, string[]> = {
  fun: ['gyoza', 'maki', 'samosa', 'cupcakes', 'black-forest', 'margherita-pizza', 'ravioli', 'cinnamon-rolls', 'creme-brulee', 'choc-chip-cookies', 'hot-chocolate'],
  bowls: ['chicken-biryani', 'egg-fried-rice', 'mushroom-risotto', 'mango-sticky-rice', 'khichdi'],
  sharing: ['chicken-tacos', 'samosa', 'gyoza', 'margherita-pizza', 'focaccia', 'shakshuka', 'gulab-jamun'],
  festival: ['gulab-jamun', 'black-forest', 'chicken-biryani', 'samosa', 'cupcakes'],
  comfort: ['mac-cheese', 'lasagne', 'khichdi', 'tomato-soup', 'ramen', 'hot-chocolate', 'apple-pie', 'smash-burger', 'butter-chicken', 'pancakes'],
  healthy: ['khichdi', 'dal-tadka', 'chana-masala', 'rajma-chawal', 'bean-chilli', 'summer-rolls', 'ratatouille', 'shakshuka', 'palak-paneer', 'guacamole', 'poha', 'smoothie-bowl', 'bibimbap', 'pho'],
  rainbow: ['bibimbap', 'summer-rolls', 'smoothie-bowl', 'ratatouille', 'pani-puri', 'paneer-tikka', 'chicken-tacos', 'maki', 'cupcakes', 'paella'],
  easy: ['aglio-olio', 'mac-cheese', 'egg-fried-rice', 'tomato-soup', 'shakshuka', 'khichdi', 'pancakes', 'french-omelette', 'banana-bread', 'masala-chai', 'mango-lassi', 'hot-chocolate', 'guacamole', 'bacon-eggs'],
  veg: ['palak-paneer', 'khichdi', 'masala-dosa', 'aloo-paratha', 'samosa', 'pav-bhaji', 'pani-puri', 'mac-cheese', 'aglio-olio', 'ratatouille', 'tomato-soup', 'margherita-pizza', 'falafel', 'jollof-rice', 'focaccia'],
};
/** everything vegan stands on the vegan shelf by itself */
for (const r of RECIPES) if (r.vegan && !r.cats.includes('vegan')) r.cats.push('vegan');
for (const [c, ids] of Object.entries(ALSO)) for (const r of RECIPES) if (ids.includes(r.id) && !r.cats.includes(c)) r.cats.push(c);
export const recipe = (id: string) => RECIPES.find((r) => r.id === id);
export interface Cat { id: string; name: string; dish: string; blurb: string }
export const CATS: Cat[] = [
  { id: 'fun', name: 'Fun to make', dish: 'takoyaki', blurb: 'Twist it, stamp it, shake it, draw on it' }, { id: 'healthy', name: 'Good for you', dish: 'rainbow-bowl', blurb: 'Lots of plants, beans and whole grains. Fig the hedgehog lives here' }, { id: 'rainbow', name: 'Rainbow plates', dish: 'rainbow-lollies', blurb: 'As many colours as fit on one plate' }, { id: 'easy', name: 'First kitchen', dish: 'bombay-toastie', blurb: 'Cheap, simple and hard to get wrong. For students and beginners' }, { id: 'veg', name: 'Vegetarian', dish: 'paneer-butter-masala', blurb: 'No meat, no fish, no egg, nothing missing' }, { id: 'vegan', name: 'Vegan', dish: 'summer-rolls', blurb: 'Only plants, and still the first plate to be empty' }, { id: 'quick', name: 'Under 30 minutes', dish: 'egg-fried-rice', blurb: 'Dinner before the hunger wins' }, { id: 'pasta', name: 'Pasta and noodles', dish: 'tagliatelle-ragu', blurb: 'From a quick toss to hand-rolled sheets' }, { id: 'onepot', name: 'One-pot meals', dish: 'shakshuka', blurb: 'One pan, one spoon, no pile of dishes' }, { id: 'indian', name: 'Indian kitchen', dish: 'masala-dosa', blurb: 'Tempering, layering and proper dum' }, { id: 'bowls', name: 'Rice bowls', dish: 'bibimbap', blurb: 'Good things piled on good rice' }, { id: 'comfort', name: 'Comfort food', dish: 'bacon-eggs', blurb: 'For rainy evenings and hard weeks' }, { id: 'sharing', name: 'Sharing plates', dish: 'paella', blurb: 'Put it in the middle and pass it round' }, { id: 'world', name: 'World classics', dish: 'maki', blurb: 'Famous dishes and the trick behind each one' }, { id: 'street', name: 'Street food', dish: 'chicken-tacos', blurb: 'Hot, fast and eaten standing up' }, { id: 'soups', name: 'Soups and salads', dish: 'ramen', blurb: 'Bowls that warm you or wake you up' }, { id: 'breakfast', name: 'Breakfast', dish: 'pancakes', blurb: 'Reasons to get out of bed' }, { id: 'breads', name: 'Breads and doughs', dish: 'focaccia', blurb: 'Flour, water, time and your hands' }, { id: 'bakes', name: 'Cakes and bakes', dish: 'black-forest', blurb: 'Bake it, or just do the decorating' }, { id: 'desserts', name: 'Desserts', dish: 'creme-brulee', blurb: 'Something sweet to finish' }, { id: 'festival', name: 'Festival sweets', dish: 'jalebi', blurb: 'What people make when there is something to celebrate' }, { id: 'drinks', name: 'Drinks', dish: 'masala-chai', blurb: 'Warm mugs and cold glasses' },
];
export const inCat = (c: string) => RECIPES.filter((r) => r.cats.includes(c));
