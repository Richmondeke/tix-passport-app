# Tix Passport app (iPhone and Android)

An Expo app that shows tixpassport.com, with the parts a web page cannot do: sharing and saving pictures, the door camera, and the last passport kept for when there is no signal. Changes to the site show in the app at once. Only changes in this folder need a new build.

- `App.js`: the app. `rules.mjs`: which links stay in the app. `npm test` checks the rules.
- `npx expo prebuild` makes the `ios` and `android` folders. They are not kept in git.
- First build: `npx eas-cli build -p ios --profile production --auto-submit`, signed in to Expo and Apple.

Never put an Apple, Google or Expo key in this folder.
