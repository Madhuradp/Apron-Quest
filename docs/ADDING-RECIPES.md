# Adding or changing a recipe

Recipes are written in `src/data/recipes`. The smallest complete example is `mango-lassi` in `indian.ts`. Copy one that is close to what you want and change it.

## The parts of a recipe

```ts
{ id: 'mango-lassi', name: 'Mango lassi', from: 'Punjab, India', cuisine: 'Indian',
  cats: ['drinks', 'indian', 'quick'],       // which shelves it stands on
  diet: 'veg', level: 1, serves: '2',
  blurb: 'One or two lines that make you want to cook it.',
  ing: [ I('mango', 2, 'pc'), I('milk', 120, 'ml', '½ cup') ],
  stages: [ S('all', 'The whole glass', 8, [ /* steps */ ]) ],
  versions: [ V('full', 'The whole glass', 'Two glasses in 8 minutes', ['all']) ] }
```

- **Ingredients**: `I(key, amount, unit, 'amount in cups or spoons', extras)`. Units are `g`, `ml`, `tsp`, `tbsp`, `pc` and `pinch`. The key picks the picture, and all keys are in `src/art/foods.ts`. In extras you can write `name`, `prep`, and what goes wrong: `no` (left out), `over` (too much) and `under` (too little).
- **Stages**: parts a player can finish on different days, with the real kitchen time in minutes.
- **Versions**: from scratch or shortcut. Each version lists its stages. If a version buys something ready-made, list it at the end: `V('quick', 'With bought buns', '…', ['burger'], ['bun'])`. That ingredient needs `made: true`.

## The steps

Every step has a title and the full instruction. Add `cue` (what to look for), `why` (the reason) and `bad` (what a mistake does to the dish, and how to avoid it).

| Step | Use it for | The important options |
| --- | --- | --- |
| `measure` | Weighing and measuring | A list of ingredients. Use `['butter', 30]` for part of an amount |
| `cut` | Knife work | `style` (slice, dice, mince, strips, portion, layers), `mm` |
| `stove` | Pans and pots | `add`, `heat: [low, high]` from 0 to 10, `mins: [from, to]`, `stir` from 0 (leave it) to 3 (all the time), `goal` |
| `griddle` | Things you flip | `shape` (pancake, patty, tortilla, toast, egg, bacon, souffle, tako and more), `n`, `heat`, `sides: [first, second]` in minutes, `safe` temperature |
| `oven` | Baking | `item`, `c` (temperature), `mins`, `test` |
| `mixIt` | Whisking, folding, kneading, blending, shaking a jar | `how`, three or four words for how it looks as it changes. A fourth one means it can be overdone, so also set `stop` |
| `stream` | Pouring slowly while whisking | `k`, `into` |
| `roll`, `shape` | Dough and rice | `to` (thickness in mm), `shape: 'rope'` for long ropes, `how` (ball, seal, rollup, ridge, dip, pouch, press) |
| `trace` | Following a line: twisting, piping, icing, drawing | `what`: pretzel, spiral, lines, boat, icing, zigzag, or free to draw anything. The lines are in `src/play/guides.ts` |
| `spread`, `place`, `layer` | Sauce, toppings, stamping out shapes, decorating, stacking | `on`, `items`, `order` |
| `rest` | Waiting | Minutes, a quiz question to pass the time, and `show` (what stands there waiting, see below) |
| `season` | Tasting and adjusting | The right level for salt, sour, sweet and heat, from 0 to 1 |
| `eggs` | Cracking and separating | How many, `sep: true` to separate |

## What waits in a `rest` step

`show` picks the thing you see next to the clock. Without it you get a covered bowl.

| `show` | What it looks like |
| --- | --- |
| `'rack:cake'`, `'rack:loaf'`, `'rack:pie'`, `'rack:cupcakes'` | Baked and out on a wire rack |
| `'bake:dish'`, `'bake:cookies'`, `'bake:brownies'`, `'bake:rolls'` | Baked and still in its dish or tin |
| `'rise:rolls'`, `'rise:buns'`, `'rise:focaccia'`, `'balls'` | Raw dough that puffs up while the clock runs |
| `'soak:basmati'`, `'soak:basmati+moongdal'`, `'soak:noodles'` | Grains or noodles under water |
| `'marinade:chicken'`, `'marinade:eggs'`, `'ice:eggs'`, `'ice:spinach'`, `'syrup'` | In a marinade, iced water or syrup |
| `'pot:pot'`, `'pot:cooker'`, `'pot:saucepan+rice'` | A pot with the lid on |
| `'soak:chickpeas'`, `'pearls'`, `'tea'`, `'pani'`, `'cutlets'`, `'dish:paella'`, `'rack:men'`, `'bake:baklava'` | Things from the newer recipes. `dish:` with a recipe id shows that finished dish |
| `'bowl:cabbage'`, `'tray'`, `'sheet'`, `'discs'`, `'chips'`, `'layers'`, `'ramekins:cold'`, `'oven'` | Pieces in a bowl, rice on a tray, a sheet of pasta, wrapped pastry, cookie dough, the layers you just stacked, custards, a pizza stone heating up |

The list lives in `things()` in `src/three/rest3.ts`.

## The finished dish

A new recipe needs two things with the same name as its `id`:

1. **A 3D dish** in `src/three/dish3e.ts`. Copy a dish that looks similar. Each one is a few lines that put food on a plate: `K.bowl(...)`, `K.pool(...)` for a sauce, `K.sc('basil', 6, 1.8, 1.0)` to scatter pieces. Missing ingredients, burnt spots and spills are added for you.
2. **Two pictures for the card.** Run `npm run dev`, open `/tools/photo.html?id=your-recipe`, press **Save the picture**, and put the file in `src/assets/dish`. That is the painted one. Do the same with `&paint=0` at the end of the address for the realistic one, and put it in `src/assets/photo`.

## What is good in it

Add one line with the recipe's `id` to the list of dishes in `src/data/health.ts`, and one line for every new ingredient. Plain facts only: no calories, no promises, nothing that a health service would not say.

## What the pets say

Every step can have a few notes about the smell, the look, the feel, the sound or the time. They are plain text in `src/data/senses`. This is what one dish looks like:

```
# mango-lassi
~ One or two sentences about where the dish comes from.
> s How the finished glass smells.
> l How it looks.
- Blend it smooth
h A rattle, then a smooth hum.
f Thick and cold.
```

`#` is the recipe id, `~` its story, `>` the finished dish, and `-` the title of a step, exactly as in the recipe. The first letter of a note is the sense: `s` smell, `l` look, `f` feel, `h` hear, `t` time. Pets only describe. Telling people what to do is the instructor's job. A step without notes still gets something from its ingredients (`know.ts`) and from the kind of work (`PLAIN` in `src/data/pets.ts`).

## Before you save

Run `npm run check`. It finds ingredients that are listed but never used, amounts that do not add up, times that cannot be right, missing pictures, and notes that belong to no step. Then cook it once yourself in Learn mode.
