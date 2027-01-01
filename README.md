<p align="center">
  <img src="docs/icon.png" width="96" alt="Lift Log icon" />
</p>

<h1 align="center">Lift Log</h1>

<p align="center"><b>Calories in, calories out, and the lifts that make them count — one calm app for your meals, workouts and streaks.</b></p>

<p align="center">
  <a href="https://github.com/saips09/Life-tracker-/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/saips09/Life-tracker-/actions/workflows/ci.yml/badge.svg" /></a>
  <a href="https://github.com/saips09/Life-tracker-/actions/workflows/android-release.yml"><img alt="Android build" src="https://github.com/saips09/Life-tracker-/actions/workflows/android-release.yml/badge.svg" /></a>
  <a href="https://github.com/saips09/Life-tracker-/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/saips09/Life-tracker-?label=release&color=1d1d1f" /></a>
  <img alt="Platform" src="https://img.shields.io/badge/platform-Android%20%7C%20iOS-607868" />
  <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo" />
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white" />
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-lightgrey" /></a>
</p>

<p align="center">
  <a href="https://github.com/saips09/Life-tracker-/releases/latest/download/LiftLog.apk"><b>⬇ Download for Android (APK)</b></a>
  &nbsp;·&nbsp; <a href="https://github.com/saips09/Life-tracker-/releases/latest">All releases</a>
</p>

<p align="center">
  <img src="docs/screenshots/02-today.png" width="230" alt="Today" />
  <img src="docs/screenshots/04-meals.png" width="230" alt="Meals" />
  <img src="docs/screenshots/11-active-workout.png" width="230" alt="Active workout" />
</p>

## Features

**Today**
- Eaten, burned and **net calories** at a glance, with a recessed progress bar against your target
- **Macro ring** (protein / carbs / fat by calories) and a protein goal bar
- **Last 7 days** calorie chart with a dashed target line
- **Lifting streak** (weekdays only — weekends never break it) and **logging streak** (every day), drawn as week rows of day pills

**Meals**
- **Add food** sheet: search a starter food library plus your recent foods, then confirm serving, macros and slot (Breakfast / Lunch / Dinner / Snack)
- **Quick add** carousel of recent foods for one-tap logging
- Automatic **health level** per food: green (healthy), orange (okay), red (treat)
- Browse any past day; swipe to delete, long-press to edit, duplicate or delete

**Workouts**
- Four starter routines: *Upper*, *Back Shoulder n Biceps*, *Chest n Triceps*, *Legs*
- **Live session**: full-screen, tab bar hidden, running timer, **Add set** and **Finish**; each exercise shows what you lifted last time and one tap repeats it
- History with volume and duration, a horizontal **Recent** carousel and a detail screen (swipe right to go back)
- Optional **Hevy import**: paste your own API key; it is stored in the OS keychain / keystore (`expo-secure-store`) and sent only to `api.hevyapp.com`

**Profile**
- Units (lb / kg), calorie, protein and resting-burn targets, appearance (System / Light / Dark)
- Load or clear demo data, erase everything

Everything is stored **on the device** (AsyncStorage). No account, no server, no tracking.

## Screenshots

| First run | Today | Streaks | Meals |
|---|---|---|---|
| ![First run](docs/screenshots/01-first-run.png) | ![Today](docs/screenshots/02-today.png) | ![Streaks](docs/screenshots/03-today-streaks.png) | ![Meals](docs/screenshots/04-meals.png) |
| **Long-press actions** | **Add food sheet** | **No results** | **Confirm food** |
| ![Quick actions](docs/screenshots/05-quick-actions.png) | ![Add food](docs/screenshots/06-add-food-sheet.png) | ![No results](docs/screenshots/07-no-results.png) | ![Edit food](docs/screenshots/08-add-food-edit.png) |
| **Workouts** | **Pick a routine** | **Live session** | **Workout detail** |
| ![Workouts](docs/screenshots/09-workouts.png) | ![Routine sheet](docs/screenshots/10-routine-sheet.png) | ![Session](docs/screenshots/11-active-workout.png) | ![Detail](docs/screenshots/12-workout-detail.png) |
| **Settings** | **Dark mode** | **Dark meals** | |
| ![Profile](docs/screenshots/13-profile.png) | ![Dark](docs/screenshots/14-today-dark.png) | ![Dark meals](docs/screenshots/15-meals-dark.png) | |

<sub>Rendered from the real app (web build via react-native-web) at 390 pt wide with headless Chromium, using the built-in demo data.</sub>

## Design

Lift Log follows a Hark-inspired system — ink on `#f5f5f7`, white cards, sage for hits,
orange held back for *today* — refined with a few mobile UX rules:

- **Navigation:** a floating tab bar with four tabs and the main action broken out as a round **+**. Actions are contextual, and the tab bar hides during an active workout.
- **One screen, one job:** choices and editors live in bottom sheets with a title, search, **X** and **✓**; the app behind scales down slightly while a sheet is up.
- **One scroll direction per section**, no nested cards, grouping by whitespace, 17 pt body text and nothing under 14 pt, tap targets ≥ 44 pt.
- **Gestures:** edge swipe back with 35 % parallax, swipe down to dismiss sheets, swipe left to delete, long-press to blur the rest and show quick actions — all respecting *reduced motion*.
- **Empty states** that point at **+** on first run, and no-results states with suggestions and a clear next action.
- **Depth without borders:** 4–5 shades of the base grey (page → well → card → raised), a two-part shadow (top highlight + soft drop) for raised elements, a larger one for primary cards, and inset tracks so progress fills read as raised. Dark mode uses the same tokens.

Full tokens and rules: [DESIGN.md](DESIGN.md).

## Tech stack

| | |
|---|---|
| App | [Expo](https://expo.dev) SDK 58, React Native 0.88 (New Architecture), React 19 |
| Language | TypeScript, `strict` + `noUnusedLocals` |
| Motion & gestures | react-native-reanimated 4, react-native-gesture-handler 3, expo-blur |
| Graphics | react-native-svg (macro ring, bar chart, icons) |
| Storage | @react-native-async-storage/async-storage (data), expo-secure-store (Hevy key) |
| Tests | Jest (`jest-expo` preset) |
| CI/CD | GitHub Actions: typecheck + tests + web bundle on every push; signed release APK on every `v*` tag |

## Architecture

```
App.tsx                  providers, floating tab bar, sheet + push-screen host
src/
  theme.ts               palettes (light/dark), shade + shadow tokens, type scale, makeStyles()
  state/
    reducer.ts           pure reducer: add/edit/delete meals and workouts, Hevy upsert, settings
    store.tsx            StoreProvider: useReducer + AsyncStorage persistence
    ui.tsx               app-level actions (open a sheet, push a screen) for any screen
  lib/
    dates.ts             local YYYY-MM-DD helpers (DST-safe)
    streaks.ts           currentStreak, bestStreak, weeksFor — the streak engine
    nutrition.ts         totals, macro split, burn estimate, health level, unit conversion
    hevy.ts              Hevy API client + mapping to the app's model
    storage.ts           AsyncStorage + SecureStore wrappers
  screens/               Today, Meals, Workouts, Profile, Session, WorkoutDetail
  sheets/                AddFoodSheet, RoutineSheet
  components/            ui, motion (Sheet, Stack, ActionRow), charts, StreakBar, icons
  data/                  seed (demo data generator), foods (starter library)
web-prototype/           archived first version (a Hark Page); not part of the app
```

- **Single source of truth:** one `AppData` object (`meals`, `workouts`, `routines`, `settings`) in a reducer; every change is saved to AsyncStorage.
- **Pure logic, tested:** streaks, nutrition, Hevy mapping, the reducer and the food search are plain TypeScript with Jest tests in `src/lib/__tests__/`.
- **Dates are strings** (`YYYY-MM-DD` in the device's calendar) so streaks never drift across time zones or daylight-saving changes.
- **Theme via context:** `useTheme()` and `makeStyles()` give every component the active palette, so dark mode is a token swap, not a second stylesheet.
- **Native projects are generated** by `expo prebuild` (Continuous Native Generation); `android/` and `ios/` are not committed.

## Getting started

```bash
git clone https://github.com/saips09/Life-tracker-.git
cd Life-tracker-
npm install
npx expo start            # press a for Android emulator, i for iOS simulator, w for web
```

```bash
npm run typecheck         # tsc --noEmit (strict)
npm test                  # jest
npx expo run:android      # local native build (needs Android Studio / SDK)
```

### Build the APK yourself

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
# → android/app/build/outputs/apk/release/app-release.apk
```

Pushing a tag such as `v1.0.1` runs [`.github/workflows/android-release.yml`](.github/workflows/android-release.yml), which builds the APK and attaches it to a GitHub Release.

### Download for Android

Grab **[LiftLog.apk](https://github.com/saips09/Life-tracker-/releases/latest/download/LiftLog.apk)** from the [latest release](https://github.com/saips09/Life-tracker-/releases/latest), open it on your phone and allow the install. The APK is signed with a development key for sideloading, so Android may warn that it is from an unknown source.

## Roadmap

Health Connect / Apple Health energy, an evening "nothing logged" reminder, a routine editor,
barcode scanning, a home-screen widget and JSON export. See [docs/ROADMAP.md](docs/ROADMAP.md).

## Author

**Sai Pasunooti** — [@saips09](https://github.com/saips09)

Released under the [MIT License](LICENSE).
