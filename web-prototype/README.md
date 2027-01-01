# Web prototype (archived)

This folder is the first version of Lift Log, built as a web page that runs inside the
Hark app (it loads `hark.js` for storage and sign-in, so it does not run on its own).
It was the design playground for the screens, colours and streak bars that the native
app now ships.

The real app is the Expo / React Native project at the repository root. Nothing in the
native app imports from this folder, and TypeScript and Jest ignore it. No personal
workout history is included.
