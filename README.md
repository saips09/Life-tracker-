# Life Tracker

My iPhone app for tracking lifting and calories, built with Expo (React Native + TypeScript).

## What it does
- **Workouts** — pulls my workouts from Hevy, shows recent sessions and a daily volume chart.
- **Lifting streak** — goal: lift every weekday (Mon–Fri) from Jan 4 to Feb 3, 2027 (23 weekdays). Streak bars, one row per week.
- **Calories** — log meals (name, slot, kcal, protein/carbs/fat), a pie chart of today's calories, macros, 30-day history.
- **Logging streak** — log at least one meal every day (Mon–Sun) from Jan 4, 2027, same streak-bar style.
- **Plan phase** — finding maintenance Jan 4–17, 2027, then a cut from Jan 18, 2027.

## Run it
```bash
npm install
npx expo start
```
Scan the QR code with the Camera app on my iPhone (needs **Expo Go** from the App Store).

## Project layout
```
App.tsx              entry screen (replace with navigation, see CHECKLIST step 2)
src/lib/types.ts     Meal, Workout, DayState types
src/lib/streaks.ts   streak math (dates in Pacific, YYYY-MM-DD strings)
src/data/seed.ts     sample data so screens render before the backend is wired
src/theme.ts         Hark-inspired design tokens (see DESIGN.md)
src/components/      Card, StreakBar
```

## Stack
- Expo SDK 58, TypeScript
- Navigation: expo-router (tabs)
- Charts: react-native-svg (+ victory-native or hand-drawn SVG)
- Backend: Supabase (meals table + auth)
- Hevy: Hevy public API (needs Hevy Pro API key) called from a Supabase Edge Function so the key never ships in the app

See **CHECKLIST.md** for the step-by-step build plan.
