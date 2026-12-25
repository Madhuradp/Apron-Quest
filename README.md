# Apron Quest

A cooking game that teaches real recipes. You weigh, chop, knead, fry, pipe, bake and decorate by hand in a warm, hand-painted 3D kitchen, in a phone or computer browser. Every amount, time and temperature is a real one, and so are the mistakes. A pet can keep you company and tell you what the food smells, looks, feels and sounds like at that very moment. When you know a dish, **Cook it for real** takes it to your own stove, with a shopping list, one big step at a time, real timers and reminders of what went wrong in practice.

## Play it

**The quick way:** double-click `Play Apron Quest.html`. It opens in your browser and needs no internet and no installation. The file is about 9 MB, so give it a few seconds the first time.

**The builder's way:** install [Node.js](https://nodejs.org) 22 or newer, open a terminal in this folder, and run:

```
npm install
npm run dev
```

Open the "Local" address it prints. To play on your phone, connect the phone to the same Wi-Fi and open the "Network" address. When you save a file, the game updates by itself.

**For everyone else:** upload the `website` folder, and anyone can play from a link. `docs/WEBSITE.md` shows how.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the game while you work on it |
| `npm run check` | Checks every recipe for mistakes: missing ingredients, wrong totals, impossible times |
| `npm run typecheck` | Checks the code |
| `npm run build` | Makes the website in the `website` folder, ready to upload or to wrap for the app stores |
| `npm run build:single` | Makes one file, `dist-single/index.html`. Rename it to `Play Apron Quest.html` to refresh the double-click version |

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/data/recipes` | All the recipes, in plain text. Start here. See `docs/ADDING-RECIPES.md` |
| `src/data/index.ts` | The list of recipes and shelves |
| `src/data/dialogue.ts` | What each instructor says |
| `src/data/pets.ts`, `src/data/senses` | The pets and what they notice. `senses/one.ts` to `four.ts` hold a few plain-text notes for each recipe step, `senses/know.ts` what single ingredients smell and feel like |
| `src/data/rewards.ts` | Mascots, aprons, hats and extras, and how each one is unlocked |
| `src/play/acts` | The cooking activities: measure, cut, stove, griddle, oven, mix, roll, shape, spread, pipe and draw, decorate |
| `src/play/Cook.tsx` | Runs one cooking session from the pantry to the score |
| `src/core/score.ts` | How scores and mistakes work |
| `src/core/store.ts` | Players, saved progress, sign-up and log-in |
| `src/core/cloud.ts` | Keeps a phone and a computer in step when there is an online database |
| `src/three` | The 3D world: `stage.ts` (light), `brush.ts` (the hand-painted look), `lens.ts` (lens blur and soft shade), `mat.ts` (how food looks raw, cooked, browned and burnt), the pans, the tools, the hand, and the finished dishes in `dish3.ts`, `dish3b.ts` and `dish3c.ts` |
| `src/assets` | Dish pictures (`dish` painted, `photo` realistic), ingredient pictures, the kitchen pictures, wood, cloth and marble, and the sounds |
| `src/core/foodsound.ts` | What each ingredient sounds like (powder, grain, leaf, thin or thick liquid) for pouring, spooning, chopping, mixing and frying. Change a food's sound here |
| `src/core/sound.ts` | Plays the recordings. They are in `src/assets/sound`, with their positions and loudness in `map.json` |
| `src/core/real.ts`, `src/screens/Real.tsx` | Cook it for real: shopping list, equipment, timers, notes from practice |
| `src/core/week.ts` | Dish of the day, and three days a week |
| `src/art` | The characters, aprons and ingredient list, plus simple flat drawings for devices that cannot show 3D |
| `src/screens` | Kitchen, Recipes, Journal, Wardrobe, You |
| `src/styles.css` | Colours, layout and animation |
| `public` | App icon, install file and the picture people see when you share the link |
| `site`, `site.json` | The parts only the public website has: privacy page, "not found" page, offline play, web address and contact |
| `website` | The finished website. Do not edit it by hand, because `npm run build` makes it again |

## How scoring works

Each step gives points for measuring, timing and heat, technique, or presentation. Following the recipe is scored across the whole dish: taking the right ingredients, doing steps in order, and not asking for hints. One serious mistake, like burning the garlic, also costs points from the final score, because at home it would spoil the dish too.

There are three ways to cook each recipe. **Learn** shows everything. **Practice** shows only step names, and hints cost points. **From memory** asks what comes next and hides the amounts. The harder ways earn more stitches.

## Painted or realistic

The food is hand-painted by default. On the You screen, **Food style** switches to the realistic look. Both looks share the same 3D food, so a new recipe gets both. The card pictures come from `/tools/photo.html`, see `docs/ADDING-RECIPES.md`.

## Slow phones

The game watches how fast it draws. When a phone struggles, it first drops the lens blur, then the soft shade, then a few pixels. A device that cannot show 3D smoothly gets hand-drawn pictures and the same rules. On the You screen, **Pictures while you cook** sets this by hand: Automatic, Best, Light or Drawn.

## Accounts, for now

Sign-up works, but accounts and progress live in the browser on one device. The website can go online like this, and the You screen tells players so. There are two ways to move between devices:

- On the **You** screen, "Copy my kitchen code" carries your scores, recipes and wardrobe to another browser.
- The private claude.ai page of the game keeps progress with your Claude account, so your phone and computer share one kitchen there.

For progress that follows every player from phone to laptop, you need a log-in service and an online database. The places to change are marked `CLOUD` in `src/core/store.ts`, and `src/core/cloud.ts` already does the syncing and only needs three small functions for your database. See `docs/APP-STORES.md`.

## Credits

The game uses open-source sounds, scans and software. `CREDITS.md` lists them all. One licence (Google Scanned Objects, CC BY 4.0) asks for a visible credit, which is on the You screen. Keep it there when you publish.
