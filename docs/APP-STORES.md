# From website to app stores

The game is one web app. The website and the phone app are made from the same code, so nothing has to be written twice. The tool that puts it inside a phone app is [Capacitor](https://capacitorjs.com).

The website comes first, see `WEBSITE.md`. It is the quickest way to let people try the game, and both stores ask for a web page with the privacy policy.

## What the phone app still needs

Most of the game runs unchanged. Android shows an app like this in a "web view", which lacks a few things a browser has:

| Part of the game | In the phone app |
| --- | --- |
| Kitchen timers when the phone is locked | Need `@capacitor/local-notifications`. This matters most, because people cook with the phone lying on the counter |
| Reading a step aloud | Needs `@capacitor-community/text-to-speech` |
| The phone's Back button | Works already: cooking, recipes and pages are all steps in the history. `@capacitor/app` passes the button on |
| Screen stays on while cooking, vibration, 3D, sounds, photos | Work as they are |
| Offline play | The whole game is inside the app, so it needs nothing. The website's offline part switches itself off there |
| Icon, start screen, space around the camera hole | Need to be set up once |

## Wrap it

You need [Node.js](https://nodejs.org) 24 or newer and [Android Studio](https://developer.android.com/studio).

```
npm install @capacitor/core @capacitor/android @capacitor/app @capacitor/local-notifications @capacitor-community/text-to-speech
npm install --save-dev @capacitor/cli
npx cap init "Apron Quest" com.yourname.apronquest --web-dir website
npm run build
npx cap add android
npx cap sync
npx cap open android
```

The last line opens Android Studio, where you run the app on your phone and make the file for Google Play. After every change, run `npm run build` and `npx cap sync` again.

**The app ID** (`com.yourname.apronquest`) can never change after the first release. Use your own name in it, also when the app goes out through a friend's account.

**The upload key** proves that an update comes from you. Make it yourself, keep it in two safe places, and never put it in the game folder.

Use `public/icons/icon-1024.png` as the store icon.

## Google Play

- **Android version.** Since 31 August 2026 new apps must be made for Android 16 (API level 36) or newer. Capacitor 9 already is. [Google's page about this](https://support.google.com/googleplay/android-developer/answer/11926878)
- **Closed test.** A personal account made after 13 November 2023 must first run a test with at least 12 people who stay in it for 14 days in a row. [Google's page about this](https://support.google.com/googleplay/android-developer/answer/14151465)
- **Using a friend's account.** Your friend invites you by email under **Users and permissions**. Never share a password. The store then shows your friend's developer name, and your friend answers for the app. [How inviting works](https://support.google.com/googleplay/android-developer/answer/9844686)
- **Moving the app to your own account later** is possible, with its players, ratings and reviews. [How a transfer works](https://support.google.com/googleplay/android-developer/answer/6230247)
- **Your own account** costs 25 US dollars, once, and Google checks your identity.

## Both stores ask for

- **A privacy policy** on a web page. That is the `/privacy` page of the website. It needs a contact email, see `WEBSITE.md`.
- **Delete my account,** inside the app and explained on a web page. The button is on the You screen, and the privacy page explains it.
- **An age group.** If you say the game is for children, extra rules apply to ads, tracking and sign-up. Decide this early.
- **The credits.** Keep the Credits list on the You screen. One of the licences asks for it, see `CREDITS.md`.

## Online accounts, when you want them

Accounts live on one device for now. For progress that follows a player from phone to laptop, use a hosted service such as Supabase or Firebase. Replace the log-in functions marked `CLOUD` in `src/core/store.ts`, then write `read`, `write` and `watch` for your database in `src/core/cloud.ts`. The syncing itself is already written. Let the service keep the passwords. Then update the privacy page, and make sure "Delete my account" also deletes the online copy.

## Apple App Store

- Apple charges 99 US dollars a year, and building the app needs a Mac or a cloud build service.
- Apple turns away apps that are only a website in a wrapper. Offline play, sound, touch controls, timers that ring when the phone is locked and saved progress all help here.

Rules and prices change, so check both stores again shortly before you submit. This was last checked in December 2026.
