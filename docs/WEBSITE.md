# Put Apron Quest online

The finished website is the `website` folder. Putting it online is free: you make an account with Cloudflare, drag the folder into the page, and you get an address you can send to anyone.

## 1. Choose the address first

A player's progress belongs to the web address. If the address changes later, everyone starts from zero, unless they carry their kitchen code over by hand. So choose before you share the link widely.

- **Free address:** `apron-quest.pages.dev`. The `website` folder is already set up for it. Nothing was running there on 24 December 2026.
- **Your own name:** an address you buy costs a small fee every year. It stays yours if you change hosts later, and it looks better in an app store.

If you end up with any other address than `apron-quest.pages.dev`, do step 5 as well. Otherwise the picture will be missing when people share the link.

## 2. Upload it

Dragging the folder is the quickest way, and you drag it again for every new version. If you would rather have new versions go online by themselves, read "Updates without dragging" at the end first.

1. Make a free account at [dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up). Use an email address you will still have in a few years.
2. In the menu, open **Workers & Pages** and choose **Create application**.
3. Choose **Get started**, then **Drag and drop your files**. If it asks, you want Pages, not Workers.
4. Type `apron-quest` as the project name. That becomes the address.
5. Drag the whole `website` folder into the box and choose **Deploy site**.
6. Open the address it shows you.

Cloudflare moves its buttons around now and then. If something looks different, follow [their own guide](https://developers.cloudflare.com/pages/get-started/direct-upload/).

## 3. Try it before you share it

- Open the address on your phone and cook one short dish with the sound on.
- Open it once more in flight mode. It should still work after about a minute online the first time.
- Send the link to yourself in a chat app. You should see the picture of the cat cook.

## 4. Put a newer version up

1. In Cloudflare, open **Workers & Pages** and then your `apron-quest` project.
2. Choose **Create a new deployment**, pick **Production**, and drag in the new `website` folder.

Players keep their progress. They get the new version the next time they open the game.

## 5. Change the address, your name or the contact email

These three live in `site.json`, in the main folder:

| Line | What it is for |
| --- | --- |
| `address` | The full web address, with `https://` in front and `/` at the end |
| `maker` | Your name or studio name, shown on the privacy page. Leave it empty if you do not want one there |
| `contact` | An email address for questions, shown on the privacy page. A new one just for the game is a good idea |

Then make the folder again and upload it as in step 4:

```
npm install
npm run build
```

This needs [Node.js](https://nodejs.org) 22 or newer on your computer.

## Good to know

- **What is stored:** everything a player does stays on their own device. The website collects nothing, and the privacy page says so. If you ever turn on visitor statistics, ads or online accounts, change `site/privacy.html` first.
- **Updates without dragging:** Cloudflare can also take the game from a GitHub project and put every change online by itself. In step 3 of the upload, choose the Git option instead of dragging. The build command is `npm run build` and the output folder is `website`. Decide this before the first upload, because a project started by dragging cannot be connected to GitHub later. Only with an address of your own can you still switch without players noticing.
- **Other hosts:** the same folder works on Netlify and on any other host for plain files.
