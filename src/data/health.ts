/** What food does for you. Plain facts of the kind the NHS, the WHO and university nutrition departments publish. No calories, no forbidden food, no miracles.
 *  First the ingredients: food | what it is known for | one sentence. Then the dishes: one or two sentences about the whole plate. */
import { food } from '../art/foods';
import type { Ing, Recipe, Version } from '../core/types';
import { foodId } from '../core/units';

const INGREDIENTS = `
atta | Whole grain | Whole wheat flour keeps the bran, so it has much more fibre than white flour.
ragiflour | Calcium | Finger millet has far more calcium than wheat or rice, and calcium builds bones and teeth.
semolina | Energy | Semolina is durum wheat. It gives energy and some plant protein.
oats | Oat fibre | Oats contain beta-glucan, a soft fibre that helps to keep cholesterol down.
quinoa | Protein and fibre | Quinoa is a seed with all nine essential amino acids, which is rare in a plant.
poha | Easy energy | Poha is rice, so it is mostly starch. It is light and easy to digest.
basmati | Energy | Rice is mostly starch, the fuel that muscles and brains run on. Brown rice adds fibre.
sushirice | Energy | Rice is mostly starch, the fuel that muscles and brains run on.
arborio | Energy | Risotto rice is starchy fuel. The vegetables you stir in bring the vitamins.
stickyrice | Energy | Sticky rice is almost pure starch. A small portion fills you up.
cookedrice | Energy | Rice is mostly starch, the fuel that muscles and brains run on.
bombarice | Energy | Rice is mostly starch, the fuel that muscles and brains run on.
spaghetti | Energy | Pasta is starch with a little protein. Wholewheat pasta has about twice the fibre.
penne | Energy | Pasta is starch with a little protein. Wholewheat pasta has about twice the fibre.
moongdal | Plant protein | Moong dal brings protein and fibre together, and it is gentle on the stomach.
toordal | Plant protein | Dal gives plant protein, fibre and folate. With rice, the two proteins complete each other.
chanadal | Plant protein | Chana dal is rich in protein and fibre, so it keeps you full for a long time.
uraddal | Plant protein | Urad dal brings protein and iron to a dosa that would otherwise be all rice.
redlentils | Plant protein and iron | Lentils have protein, fibre and iron. A squeeze of lemon helps the body take in that iron.
chickpeas | Fibre and protein | Chickpeas have protein and plenty of fibre, and most people eat too little fibre.
kidneybeans | Fibre and protein | Kidney beans are packed with fibre and protein. They have to boil hard first, because raw ones are poisonous.
blackbeans | Fibre and protein | Black beans have protein and a lot of fibre. The dark skin holds the same kind of pigment as blueberries.
moong | Plant protein | Moong beans have protein, fibre and folate, and a whole crop of sprouts inside.
besan | Plant protein | Gram flour is ground chana dal, so it has more protein and fibre than wheat flour.
sprouts | Fresh plant protein | Sprouting uses up some of the starch and makes vitamin C, which a dry bean does not have.
peas | Protein in a pod | Peas have more protein than most green vegetables, and fibre as well.
greenbeans | Fibre | Green beans give fibre and vitamin K for very little work.
tofu | Complete protein | Soya beans have all the essential amino acids. Many kinds of tofu are also set with calcium.
paneer | Protein and calcium | Paneer is rich in protein and calcium. It has quite a lot of saturated fat too, so it goes well with vegetables.
egg | Protein and choline | Eggs have complete protein, vitamin D and B12. The yolk is where most of the vitamins are.
eggyolk | Vitamins A and D | Most of the vitamins of an egg are in the yolk.
milk | Calcium | Milk gives calcium, protein, iodine and vitamin B12.
oatmilk | Light | Oat drink has a little fibre. Many brands add calcium, and the label tells you.
yogurt | Calcium and live cultures | Yoghurt has calcium and protein, and the live kinds carry friendly bacteria.
buttermilk | Calcium | Buttermilk is low in fat and still has the calcium of milk.
feta | Calcium | Feta has calcium and protein. It is salty, so the dish needs hardly any other salt.
cheddar | Calcium | Cheese is rich in calcium and protein. It has salt and saturated fat too, and a little gives a lot of taste.
parmesan | Calcium | Parmesan is so full of flavour that a small handful does the job. It is rich in calcium.
mozzarella | Calcium | Mozzarella gives calcium and protein, with less salt than most hard cheeses.
chicken | Lean protein | Chicken is rich in protein, which builds and repairs muscle. Without the skin it is low in fat.
chickenbreast | Lean protein | Chicken breast is one of the leanest sources of protein.
biryanichicken | Lean protein | Chicken is rich in protein, which builds and repairs muscle.
beefmince | Iron and B12 | Beef has a kind of iron that the body takes in easily, and vitamin B12 for nerves and blood.
beefsirloin | Iron and B12 | Beef has a kind of iron that the body takes in easily, and vitamin B12 for nerves and blood.
salmon | Omega-3 fats | Salmon is an oily fish. Its omega-3 fats are good for the heart, and it is a rare food with vitamin D.
cod | Lean protein | White fish is high in protein, low in fat, and a good source of iodine.
prawns | Lean protein | Prawns are nearly pure protein, with iodine and very little fat.
mussels | Iron and B12 | Mussels are rich in iron, vitamin B12 and omega-3 fats.
tuna | Protein | Tuna is rich in protein and vitamin D.
onion | Fibre for your gut | Onions contain inulin, a fibre that friendly gut bacteria like to eat.
redonion | Purple pigment | The purple in a red onion is anthocyanin, the same family of colour as in blueberries.
shallot | Fibre for your gut | Shallots contain inulin, a fibre that friendly gut bacteria like to eat.
springonion | Vitamin K | The green part is the healthy part. It has vitamin K and vitamin C.
garlic | Flavour without salt | Garlic gives so much flavour that a dish needs less salt.
ginger | Settles the stomach | Ginger is an old remedy for feeling sick, and studies back it up for mild nausea.
gingergarlic | Flavour without salt | Ginger and garlic give so much flavour that a dish needs less salt.
tomato | Lycopene | Tomatoes get their red from lycopene. Cooking them with a little oil helps the body take it in.
cherrytomato | Vitamin C and lycopene | Small tomatoes have more skin for their size, and that is where much of the good stuff is.
tinnedtomatoes | Lycopene | Tinned tomatoes count too. Heat makes their red lycopene easier for the body to use.
passata | Lycopene | Cooked tomatoes give more lycopene than raw ones, because heat sets it free.
tomatopaste | Lycopene | Tomato paste is many tomatoes in one spoon, with all of their lycopene.
carrot | Vitamin A | The orange is beta-carotene. The body turns it into vitamin A, which eyes need to see in the dark.
sweetpotato | Vitamin A and fibre | Sweet potatoes are one of the best sources of beta-carotene, and the skin adds fibre.
potato | Potassium | Potatoes have potassium and vitamin C. More of the fibre stays in if the skin does.
beetroot | Nitrates | Beetroot is rich in natural nitrates, which relax blood vessels and may help blood pressure a little.
spinach | Vitamin K and folate | Spinach is full of vitamin K, which blood needs to clot, and folate, which helps to make new cells.
broccoli | Vitamins C and K | Broccoli is full of vitamin C, vitamin K and fibre. Short cooking keeps more of the vitamin C in.
cauliflower | Vitamin C | Cauliflower is pale and still rich in vitamin C. White vegetables count as well.
cabbage | Vitamin C | Cabbage is one of the cheapest ways to get vitamin C and fibre.
redcabbage | Vitamin C and purple | Red cabbage has even more vitamin C than green, and a deep purple pigment on top.
lettuce | Water and vitamin K | Lettuce is mostly water, and the darker the leaf, the more vitamins it has.
mushroom | B vitamins | Mushrooms have B vitamins, and a savoury taste that lets you use less salt.
pepperred | Vitamin C | A red pepper has more vitamin C than an orange of the same weight.
pepperyellow | Vitamin C | Yellow peppers are among the richest vegetables in vitamin C.
capsicum | Vitamin C | Green peppers are red ones that were picked early. They are still full of vitamin C.
courgette | Light and watery | Courgettes are mostly water, with some potassium and vitamin C.
aubergine | Fibre | Aubergine gives fibre. It drinks oil like a sponge, so the oven is often kinder than the pan.
cucumber | Water | Cucumber is about 95 percent water, which is a nice way to drink.
radish | Vitamin C | Radishes are crisp, peppery and a good little source of vitamin C.
corn | Whole grain | Corn is a whole grain with fibre. Its yellow pigments collect in the back of your eyes.
beansprouts | Vitamin C | Bean sprouts are light, crunchy and have vitamin C.
celery | Water and fibre | Celery is mostly water and fibre, and it gives a pot a lot of flavour.
avocado | Unsaturated fat | Most of the fat in an avocado is the unsaturated kind that is kind to the heart. It has fibre as well.
olives | Unsaturated fat | Olives have the same good fat as olive oil. They are salty, so a few go a long way.
nori | Iodine | Seaweed is rich in iodine, which the thyroid needs. A sheet or two is plenty.
greenchilli | Vitamin C | Chillies have a lot of vitamin C, and heat that makes you forget about salt.
redchilli | Vitamin C | Chillies have a lot of vitamin C, and heat that makes you forget about salt.
coriander | Vitamin K | A big handful of coriander gives vitamin K and lots of flavour for free.
parsley | Vitamins K and C | Parsley is not only decoration. It is one of the richest foods in vitamin K.
basil | Vitamin K | Basil gives vitamin K, and a smell that makes less salt feel like enough.
mint | Fresh flavour | Mint makes things taste sweet and fresh without any sugar.
lemon | Vitamin C | Lemon juice has vitamin C, and it helps the body take in iron from beans and greens.
lime | Vitamin C | Lime juice has vitamin C, and it helps the body take in iron from beans and greens.
banana | Potassium | Bananas have potassium and vitamin B6, and enough sweetness to replace sugar.
apple | Fibre | Apples have a soft fibre called pectin, and a lot of it sits just under the skin.
mango | Vitamins A and C | Mango is orange because of beta-carotene, and it is rich in vitamin C too.
strawberry | Vitamin C | Weight for weight, strawberries have about as much vitamin C as oranges.
blueberries | Blue pigment | The blue is anthocyanin. Frozen berries have about as much of it as fresh ones.
kiwi | Vitamin C | One kiwi gives an adult most of the vitamin C of a whole day, or more.
pomegranate | Fibre and red pigment | The seeds inside give fibre, and the juice around them is full of red plant pigments.
cherries | Red pigment | Cherries are red because of anthocyanins, the same family as in berries.
raisins | Fibre and iron | Raisins have fibre and a bit of iron. They are very sweet, so a handful is enough.
tamarind | Sour without vinegar | Tamarind gives sourness, and some magnesium and potassium.
chia | Omega-3 and fibre | Chia seeds are about one third fibre, and they have a plant kind of omega-3.
sesame | Calcium and good fat | Sesame seeds have calcium, iron and mostly unsaturated fat.
tahini | Calcium and good fat | Tahini is only ground sesame, with calcium, iron and mostly unsaturated fat.
peanutbutter | Protein and good fat | Peanut butter has protein and mostly unsaturated fat. The best jars list only peanuts.
walnuts | Omega-3 fats | Walnuts have more plant omega-3 than any other common nut.
cashews | Magnesium | Cashews have magnesium, iron and unsaturated fat, and they make a sauce creamy without cream.
peanuts | Protein and good fat | Peanuts are really beans. They have protein, fibre and unsaturated fat.
pistachios | Protein and fibre | Pistachios have protein, fibre and unsaturated fat.
pinenuts | Good fat | Pine nuts have magnesium and mostly unsaturated fat.
oliveoil | Unsaturated fat | Olive oil is mostly unsaturated fat, the kind that is kind to the heart.
oil | Unsaturated fat | Vegetable oil is mostly unsaturated fat. A spoon of it also helps you take in vitamins A, E and K.
coconutmilk | Rich | Coconut milk is delicious and high in saturated fat, so it is more of a treat than a drink.
turmeric | Golden colour | The yellow is curcumin. Big health claims about it are not proven yet, but it is a lovely spice.
cumin | Iron | Cumin seeds are rich in iron, though nobody eats them by the bowl.
cinnamon | Sweetness without sugar | Cinnamon makes food taste sweeter than it is.
darkchocolate | Cocoa | Dark chocolate has more cocoa and less sugar than milk chocolate, with some iron and magnesium.
cocoa | Cocoa | Cocoa powder has fibre, iron and magnesium. The sugar around it is the treat part.
soysauce | Salty | Soy sauce is strong and very salty, so with it a dish rarely needs any other salt.
honey | Sugar | Honey is still sugar to the body. It is just sugar with a nicer story. Babies under one cannot have it.
sugar | Treat | Sugar gives quick energy and nothing else. The WHO suggests keeping added sugar to about 12 teaspoons a day or less.
butter | Treat | Butter is mostly saturated fat. It tastes wonderful, and the heart likes it in small amounts.
ghee | Treat | Ghee is pure butterfat. It is so aromatic that one spoon does the work of three.
cream | Treat | Cream is rich in saturated fat. A swirl on top gives most of the pleasure.
salt | A little | The body needs some salt, but less than a teaspoon a day from all food together.
`;
const DISHES = `
aglio-olio | Olive oil and garlic do all the work, and both are good news. A salad or some broccoli next to it brings the fibre.
carbonara | Eggs and cheese give plenty of protein. It is rich and salty, so it is a happy sometimes dinner. Green vegetables love it.
mac-cheese | Comfort food with a lot of calcium and a lot of butter. Peas or broccoli in the sauce make it a rounder meal.
tagliatelle-ragu | Meat for iron, and tomatoes, carrot and celery hiding in the sauce. Slow cooking makes the red lycopene easy to use.
ravioli | Spinach and ricotta bring folate and calcium. The butter is for joy.
gnocchi-pesto | Basil, nuts and olive oil make a sauce full of unsaturated fat. Potatoes bring potassium.
lasagne | Protein, calcium and tomatoes in one dish, and rather a lot of cheese. A big salad is its best friend.
pad-thai | Prawns, tofu, egg and peanuts give protein from four sides. The sauce is sweet and salty, so go gently with it.
shakshuka | Two kinds of vegetables and eggs in one pan. Tomatoes and peppers give vitamin C, and eggs give protein.
khichdi | Rice and dal complete each other’s protein. It is soft, gentle and easy to digest, which is why people eat it when they are ill.
mushroom-risotto | Mushrooms bring B vitamins and a deep flavour. The butter and cheese are rich, and a small bowl is satisfying.
thai-green-curry | Herbs, beans and protein in one pot. Coconut milk is high in saturated fat, so more vegetables and less sauce is a good plan.
egg-fried-rice | Egg, peas and carrot turn leftover rice into a proper meal. Soy sauce is the salt.
ratatouille | Nothing but vegetables and olive oil. One portion gives you several of your daily fruit and vegetables.
chicken-biryani | Protein, rice and a whole cupboard of spices. Raita and salad add the fresh part.
tomato-soup | Cooked tomatoes give more lycopene than raw ones. The cheese toast on the side is the treat.
ramen | Egg, meat and greens in a bowl of broth. Most of the salt is in the broth, so nobody has to finish it.
caesar-salad | Crisp leaves and protein from chicken. The dressing is where the richness is.
butter-chicken | Tomatoes and chicken under a cloud of butter and cream. A wonderful treat with extra dal or salad on the side.
palak-paneer | A whole bunch of spinach in one bowl, with folate and vitamin K, and calcium from the paneer.
masala-dosa | Rice and urad dal make a better protein together than alone, and fermenting makes them easier to digest.
aloo-paratha | Whole wheat flour keeps the fibre in, and yoghurt on the side adds calcium.
samosa | Potatoes and peas in a crisp, deep-fried coat. Party food, best shared.
gulab-jamun | Milk, sugar and joy. This is a festival sweet, and festivals are important.
masala-chai | Warm, spiced, and with calcium from the milk. The sugar is up to you, and the spices are sweet on their own.
mango-lassi | Yoghurt for calcium and live cultures, mango for vitamins A and C. A ripe mango hardly needs sugar.
margherita-pizza | Tomato, cheese and basil on bread. A simple pizza has less salt and fat than most loaded ones.
smash-burger | Plenty of iron and protein, and quite some fat and salt. Tomato, onion and lettuce belong in there for a reason.
maki | Salmon and avocado give good fats, and nori gives iodine. The soy sauce is the salty part.
gyoza | Pork and cabbage in a thin coat, half fried and half steamed, so they need only a little oil.
chicken-tacos | Lean chicken, avocado, lime and fresh vegetables on corn. A colourful and balanced plate.
pancakes | Soft, sweet and mostly white flour. Berries or a banana on top bring the vitamins.
french-omelette | Eggs are among the most complete foods there are. A tomato salad next to it finishes the meal.
crepes | A thin blanket for whatever you like. Fruit and yoghurt make it breakfast, and chocolate makes it a party.
focaccia | Bread with a lot of olive oil, which is the good kind of fat. Go easy on the salt flakes.
cinnamon-rolls | Butter, sugar and patience. A treat, and everyone knows it. It is best warm and shared.
black-forest | A celebration cake. The cherries are fruit, the rest is a birthday.
cupcakes | Mostly sugar and butter, and that is the point. One is a treat, and baking them for friends is good for you too.
choc-chip-cookies | A treat. Dark chocolate chips are less sweet, and one warm cookie beats three cold ones.
brownies | Dense chocolate happiness. A small square is enough, because it is so rich.
banana-bread | Ripe bananas bring sweetness and potassium, so the recipe needs less sugar than most cakes.
apple-pie | A lot of apple under a buttery roof. It is a pudding, with some fibre in it.
tiramisu | Eggs, cream, coffee and sugar. A Sunday treat in a small glass. It contains raw egg and caffeine.
creme-brulee | Egg yolks and cream under a sheet of burnt sugar. Tiny dishes were invented for this.
lava-cake | Dark chocolate, butter and a little drama. A small one is just right.
mango-sticky-rice | Mango for vitamins A and C, with sweet coconut rice. More mango and less rice is delicious too.
hot-chocolate | Milk gives calcium, and dark chocolate needs less sugar than milk chocolate.
bibimbap | At least five vegetables, an egg and rice. Few dishes in the world show so many colours in one bowl.
katsu-curry | Protein and carrots, with a crisp fried coat. Shredded raw cabbage next to it adds crunch and vitamin C.
omurice | Egg and rice, with vegetables hiding inside. Ketchup is a bit sweet and salty.
onigiri | Rice for energy, fish for protein and nori for iodine. A lunch you can hold in one hand.
paella | Rice, seafood, beans and peppers. Seafood gives iodine and lean protein.
jollof-rice | Rice cooked in tomatoes and peppers, so the red is all vegetables. Beans or fish make it complete.
pho | Clear broth, lean beef, fresh herbs and sprouts. Light and filling. The broth carries most of the salt.
french-onion-soup | A kilo of onions, full of fibre that gut bacteria love. The cheese on top is rich, so a cup is plenty.
falafel | Chickpeas and herbs give fibre and plant protein. Baking them with a little oil is lighter than frying.
guacamole | Avocado gives unsaturated fat and fibre. With vegetable sticks it is lighter than with chips.
empanadas | Meat, egg and olives in pastry. Filling and rich, and a fresh salad balances it.
khachapuri | A boat of cheese, with a lot of calcium, a lot of salt and a lot of friends. It is made for sharing.
pav-bhaji | A mountain of mashed vegetables. The butter makes it street food, and half of it still tastes right.
fish-and-chips | White fish has lean protein and iodine. Frying makes it a treat, and peas are the traditional apology.
bacon-eggs | Protein for a slow morning. Bacon is salty, processed meat, so it is one for now and then.
takoyaki | Octopus is lean protein, in a ball of batter. A snack to share, with a sweet, salty sauce.
pretzels | Bread in a pretty shape. Most of the salt sits on top, so it is easy to leave some off.
churros | Fried dough and sugar. Pure fun, best straight from the pan and with company.
bubble-tea | Tapioca pearls are starch and the syrup is sugar, so it is a dessert in a glass. Less syrup still tastes good.
souffle-pancakes | Mostly egg and air. Berries on top bring the vitamins.
gingerbread | Spices make it taste sweeter than it is. It is still a biscuit, and still a party.
pani-puri | Mint, tamarind, potato and chickpeas in a crisp shell. Clean water matters most here, so homemade is the safest.
jalebi | Sugar in its prettiest shape. A festival sweet, best hot, and one or two are enough.
gajar-halwa | A kilo of carrots goes in, with all their beta-carotene. So do sugar and ghee, which makes it a dessert.
baklava | Pistachios and walnuts bring good fats, and syrup and butter bring the rest. That is why the pieces are so small.
masala-noodles | Carrot, peas and tomato turn instant noodles into a meal. Your own spice mix has far less salt than the packet.
bombay-toastie | Potato, tomato, onion and mint chutney fit between two slices. Wholemeal bread adds fibre.
egg-bhurji | Eggs with onion, tomato and chilli give protein and vitamin C. Wholemeal pav adds fibre.
quesadilla | Beans and corn bring fibre and protein, and cheese brings calcium. It is a better balanced snack than it looks.
garlic-bread | Bread, butter and garlic. A side dish for sharing, and a salad on the table makes it a meal.
poha | Light on the stomach, with good fat from the peanuts. Lemon helps you take in the iron. Peas make it even better.
paneer-butter-masala | Tomatoes, cashews and paneer give calcium and protein. Butter and cream make it rich, so it likes company from dal and salad.
rajma-chawal | Beans and rice complete each other’s protein, and one bowl gives a lot of fibre. A full, balanced meal for very little money.
dal-tadka | Protein, fibre and folate in one bowl. With rice or roti, it is one of the best balanced everyday meals in the world.
gobi-manchurian | Cauliflower has vitamin C, and frying makes it a party snack. The sauce is salty, so nothing else needs salt.
hakka-noodles | Cabbage, carrot and pepper keep their vitamins because they cook for only a minute or two.
paneer-tikka | Protein and calcium from paneer and yoghurt, vitamin C from the peppers, and hardly any oil.
chana-masala | Chickpeas give fibre and plant protein. Tomato and amchur are sour, and that helps you take in the iron.
penne-arrabbiata | Tomatoes, garlic and olive oil. Simple, vegan, and good for the heart. White beans would add protein.
summer-rolls | Raw vegetables, herbs and tofu, with nothing fried but the tofu. The peanut sauce brings good fat.
smoothie-bowl | Berries and banana with all of their fibre. The fruit is sweet by itself, so it needs no sugar.
bean-chilli | Two kinds of beans and three vegetables. One bowl gives about a third of the fibre you need in a day.
crazy-cake | No egg and no butter, but it is still cake. A treat that nearly everybody at the table can eat.
rainbow-bowl | Whole grain, beans, good fat and four colours of vegetables. If you want to know what a balanced plate looks like, it looks like this.
pink-hummus | Fibre and protein from chickpeas, good fat from tahini, and nitrates from beetroot. The vegetables you dip count as well.
ragi-dosa | Finger millet has about ten times more calcium than wheat or rice, and it is a whole grain.
moong-chilla | A pancake made of protein. Lentils and spinach give fibre, folate and iron, with no flour at all.
sprouts-chaat | Sprouts, raw vegetables, fruit and nuts in one bowl. Lemon helps your body take in the iron.
lentil-soup | Lentils give protein, fibre and iron, and carrots give vitamin A. The lemon at the end helps with the iron.
greek-salad | Vegetables and olive oil, the heart of Mediterranean cooking. Feta and olives are salty, so it needs almost no salt.
salmon-traybake | Oily fish once a week is what the NHS recommends, for its omega-3 fats. Five colours of vegetables come with it.
chia-pudding | Chia gives fibre and plant omega-3, milk gives calcium, and kiwi and strawberries give vitamin C.
stuffed-peppers | Peppers for vitamin C, beans and quinoa for protein and fibre. The bowl is also a vegetable, which is efficient.
pink-pasta | A whole beetroot for each person, and calcium from the feta. Walnuts add plant omega-3.
rainbow-lollies | Whole fruit with its fibre still in, and one spoon of honey for six. It is much more fruit than most ice lollies.
`;
const lines = (t: string) => t.trim().split('\n').map((l) => l.split('|').map((x) => x.trim()));
export interface Good { k: string; name: string; tag: string; t: string }
const ING: Record<string, [string, string]> = Object.fromEntries(lines(INGREDIENTS).map(([k, tag, t]) => [k, [tag, t]]));
const DISH: Record<string, string> = Object.fromEntries(lines(DISHES).map(([k, t]) => [k, t]));
/** said about things that are fine, but not the reason to eat the dish */
const QUIET = new Set(['Light', 'Treat', 'Sugar', 'A little', 'Salty', 'Rich', 'Energy', 'Easy energy']);
export const allGood = () => ({ ING, DISH });
export const goodDish = (id: string) => DISH[id] ?? '';
/** looks for the thing itself first, and only then for the food whose picture it borrows */
export const goodFood = (i: Ing): Good | null => { const f = ING[i.k] ? i.k : foodId(i); return ING[f] ? { k: foodId(i), name: i.name ?? food(foodId(i)).name, tag: ING[f][0], t: ING[f][1] } : null; };
/** how much of it there is on the plate, roughly, so that a pinch of cumin does not come before a kilo of carrots */
const weight = (i: Ing) => i.n * ({ g: 1, ml: 1, pc: 70, tbsp: 11, tsp: 3 } as Record<string, number>)[i.u] || i.n;
/** the best things in this recipe, most of it first */
export function goodIn(r: Recipe, v?: Version, max = 4): Good[] {
  const seen = new Set<string>(), tags = new Set<string>(), keep = r.ing.filter((i) => !i.made || v?.buy?.includes(i.k)).sort((a, b) => weight(b) - weight(a)), out: Good[] = [];
  for (const i of keep) { const g = goodFood(i); if (!g || seen.has(g.k) || QUIET.has(g.tag) || tags.has(g.tag)) continue; seen.add(g.k); tags.add(g.tag); out.push(g); if (out.length >= max) break; }
  return out;
}
/** where the facts come from */
export const GOOD_REFS: [string, string][] = [['WHO: Healthy diet', 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet'], ['NHS: Vitamins and minerals', 'https://www.nhs.uk/conditions/vitamins-and-minerals/'], ['NHS: More fibre', 'https://www.nhs.uk/live-well/eat-well/digestive-health/how-to-get-more-fibre-into-your-diet/'], ['Harvard Health: Colours on your plate', 'https://www.health.harvard.edu/blog/phytonutrients-paint-your-plate-with-the-colors-of-the-rainbow-2019042516501']];
