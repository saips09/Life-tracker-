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

**Lift Log AI** <sub>new in 1.1</sub>
- Tap the **sparkle** on Today or Meals and type what you ate in plain words: *"2 eggs, a cup of rice and a Starbucks grande latte"*, *"8 nuggets"*, *"2 roti with paneer curry"*
- It splits the sentence into items, reads quantities and units (*a*, *two*, *half*, *1 1/2*, cup, tbsp, g, oz, slice, piece, Starbucks tall / grande / venti, small / medium / large) and estimates kcal, protein, carbs and fat for each
- An editable breakdown card (change a quantity and the numbers rescale, or tap an item to edit its macros), then **Add all to Lunch** in one tap; the slot is guessed from the time of day
- **Works offline**: a parser plus a ~300-food library (everyday foods, Indian dishes like dal, roti, paneer curry, biryani and chai, and fast food like McDonald's, Chick-fil-A, Chipotle and Starbucks) with typo-tolerant matching and your recent foods first
- **Optional smarter AI with your own key**: Profile → Lift Log AI accepts an OpenAI or Google Gemini API key. It is stored in the device keystore (`expo-secure-store`), sent only to that provider with a strict JSON schema, and any error or offline moment falls back to the built-in estimate. (It is Lift Log's own assistant; Hark's AI can't be embedded in a standalone app.)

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

**Motion** <sub>new in 1.1</sub> — a spring tab indicator and sliding tab panes, sheets that spring up while the app
behind scales down, staggered list entrances and swipe-delete collapse, counting kcal totals, macro
ring and calorie bars that draw in, press-scale and Material ripples, haptics on add, delete and
finish, a confetti burst (gold for a personal record) when you finish a workout, and loading
skeletons. All of it runs on the UI thread, and *reduced motion* shortens it rather than removing it.

## Screenshots

### On Android (1.1.0)

| Today | Meals | Lift Log AI breakdown |
|---|---|---|
| ![Today on Android](docs/screenshots/android/02-today.png) | ![Meals on Android](docs/screenshots/android/04-meals.png) | ![Lift Log AI breakdown](docs/screenshots/android/42-ai-breakdown.png) |
| **Lift Log AI added** | **Set entry above the keyboard** | **Personal record** |
| ![Lift Log AI added the meal](docs/screenshots/android/43-ai-added.png) | ![Live session with the number pad open](docs/screenshots/android/15-session-keyboard.png) | ![Finish-workout celebration](docs/screenshots/android/17-celebration.png) |

<sub>Captured from the release APK on an API 34 Pixel 6 emulator by the Maestro E2E flows in CI (`.github/workflows/android-e2e.yml`), using the built-in demo data.</sub>

### Web build (1.0)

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

## Changelog

### 1.1.0 — Android polish, motion and Lift Log AI
**Fixed on Android** (found by driving the release APK on an API 34 emulator in CI):
- The hardware back button / back gesture left the app from anywhere: with a long-press menu open, on a workout's detail screen, and in the middle of a workout (sets you had logged were one press from being lost). Back now closes the menu or sheet, pops the pushed screen, asks before discarding a workout, and returns to Today from other tabs before leaving the app.
- Numbers used Android's `monospace` font, which spaces commas like digits ("27 , 150"); they now use Roboto with tabular figures.
- Text clipping and off-centre labels from Android's extra font padding: every text style now has an explicit line height and `includeFontPadding: false`.
- Sheets were RN `Modal`s, which on Android are a separate window with their own gesture root and `KeyboardAvoidingView` guesswork under edge-to-edge (target SDK 36). Sheets now render in-app through a portal and follow the keyboard frame by frame with `react-native-keyboard-controller`; the workout's Add set / Finish bar sticks above the keyboard while you type a set.
- The first-run screen flashed before saved data loaded; a skeleton shows until it is read.
- Every change rewrote all data to storage at once (and twice for some settings); writes are now coalesced and flushed when the app goes to the background.
- The workout timer re-rendered the whole session every second; it ticks on its own now. Workout history renders in a virtualized, memoized list, so hundreds of imported Hevy workouts scroll smoothly (it previously stopped at 40).
- Android ripples on buttons, rows and chips; the long-press blur uses real blur on Android 12+ and a deeper dim below that.
- Tabular figures, safe-area padding for the gesture bar in sheets, and larger bottom padding so content clears the floating buttons.

**New:** Lift Log AI (above), the motion system (above), a finish-workout celebration with personal-record detection, and an Android emulator E2E workflow (`.github/workflows/android-e2e.yml`, Maestro flows in `e2e/`).

### 1.0.0
First native release: Today, Meals, Workouts and Profile, on-device storage, sheets and gestures, demo data, Hevy import, light and dark mode.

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
| Motion & gestures | react-native-reanimated 4 (UI-thread springs and layout animations), react-native-gesture-handler 3, react-native-keyboard-controller, expo-blur, expo-haptics |
| Graphics | react-native-svg (macro ring, bar chart, icons) |
| Storage | @react-native-async-storage/async-storage (data), expo-secure-store (Hevy and AI keys) |
| Tests | Jest (`jest-expo` preset) |
| CI/CD | GitHub Actions: typecheck + tests + web bundle on every push; Android emulator E2E (Maestro, API 34); signed release APK on every `v*` tag |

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
    foodParser.ts        Lift Log AI offline tier: split, quantities, units, sizes, fuzzy match
    ai.ts                Lift Log AI online tier (OpenAI / Gemini, strict JSON) with offline fallback
  screens/               Today, Meals, Workouts, Profile, Session, WorkoutDetail
  sheets/                AddFoodSheet, RoutineSheet, AssistantSheet (Lift Log AI)
  components/            ui, motion (Sheet, Portal, Stack, ActionRow, useBack), anim (PressScale,
                         CountUp, Skeleton, haptics), Celebration, charts, StreakBar, icons
  data/                  seed (demo data generator), foods (starter library), foodLibrary (~300 foods)
e2e/                     Maestro flows + run.sh for the Android emulator workflow
web-prototype/           archived first version (a Hark Page); not part of the app
```

- **Single source of truth:** one `AppData` object (`meals`, `workouts`, `routines`, `settings`) in a reducer; every change is saved to AsyncStorage.
- **Pure logic, tested:** streaks, nutrition, Hevy mapping, the reducer, the food search and the Lift Log AI parser and provider clients are plain TypeScript with Jest tests in `src/lib/__tests__/`.
- **Tested on Android:** `android-e2e.yml` builds the release APK for x86_64, boots an API 34 emulator and runs the Maestro flows in `e2e/flows` (first run, every tab, add food, long-press, swipe delete, a workout with sets and finish, Lift Log AI, dark mode, and the back button in every context), uploading logcat, screenshots and screen recordings.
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

Pushing a tag such as `v1.1.1` runs [`.github/workflows/android-release.yml`](.github/workflows/android-release.yml), which builds the APK and attaches it to a GitHub Release.

### Download for Android

Grab **[LiftLog.apk](https://github.com/saips09/Life-tracker-/releases/latest/download/LiftLog.apk)** from the [latest release](https://github.com/saips09/Life-tracker-/releases/latest), open it on your phone and allow the install. The APK is signed with a development key for sideloading, so Android may warn that it is from an unknown source.

## Roadmap

Health Connect / Apple Health energy, an evening "nothing logged" reminder, a routine editor,
barcode scanning, photo-based meal logging for Lift Log AI, a home-screen widget and JSON export. See [docs/ROADMAP.md](docs/ROADMAP.md).

## Author

**Sai Pasunooti** — [@saips09](https://github.com/saips09)

Released under the [MIT License](LICENSE).
