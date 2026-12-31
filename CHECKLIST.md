# Build checklist

Work top to bottom. Commit after each step.

## 1. Run the starter
- [ ] `npm install` then `npx expo start`, open in Expo Go on iPhone
- [ ] You should see the **Today** screen (Hark-inspired cards + a streak bar)
- [ ] Read `DESIGN.md` and `src/theme.ts`; tweak a token and watch it hot-reload

## 2. Tabs and screens
- [ ] `npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants`
- [ ] Set `"main": "expo-router/entry"` in package.json, move screens into `app/`
- [ ] Tabs: **Today**, **Workouts**, **Calories**, **Streaks**

## 3. Calories screen (local state first)
- [ ] Render `seedMeals` grouped by slot (Breakfast / Lunch / Dinner / Snack)
- [ ] Sum today's kcal and macros; show macro % of calories (P and C × 4, F × 9)
- [ ] "Add meal" form → push into `useState` list; swipe or button to delete

## 4. Pie chart
- [ ] `npx expo install react-native-svg`
- [ ] Draw a donut: one slice per meal, using SVG arcs; today's total in the center

## 5. Streak bars
- [ ] Write `weeksFor(start, end, counts)` in `src/lib/streaks.ts` (rows per week, a pill per day)
- [ ] Lifting: weekdays only, Jan 4 – Feb 3, 2027; a day is "hit" if any workout that day
- [ ] Logging: Mon–Sun from Jan 4, 2027; a day is "hit" if any meal that day
- [ ] One `<StreakBar>` component used by both, colors for hit / missed / today / upcoming
- [ ] Write a few unit tests for `currentStreak` (weekends must not break the lifting streak)

## 6. Workouts screen
- [ ] List `seedWorkouts` (title, date, duration, volume)
- [ ] Bar chart of daily volume for the last 30 days
- [ ] This week vs last week count

## 7. Supabase (persist meals)
- [ ] New Supabase project; table `meals` (id uuid, user_id, day date, name, slot, kcal, protein_g, carbs_g, fat_g, created_at)
- [ ] Row Level Security: users only see their own rows
- [ ] `npx expo install @supabase/supabase-js @react-native-async-storage/async-storage`
- [ ] Put the URL and anon key in `.env` as `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` (never commit `.env`)
- [ ] Email sign-in, then swap local state for Supabase reads/inserts/deletes

## 8. Hevy sync
- [ ] Get a Hevy API key (Hevy Pro → Settings → Developer)
- [ ] Supabase Edge Function `hevy-sync` that calls `GET https://api.hevyapp.com/v1/workouts` with the `api-key` header and upserts into a `workouts` table
- [ ] Store the key as a Supabase secret, not in the app
- [ ] Pull-to-refresh on Workouts calls the function

## 9. Polish
- [ ] Dark mode (tokens already in `theme.dark`), app icon, splash screen
- [ ] Local notification at 8 pm if no meal logged today
- [ ] Home-screen widget (stretch: needs a dev build, not Expo Go)

## 10. On your phone for real
- [ ] `npx eas build -p ios --profile development` (needs an Apple Developer account) or keep using Expo Go
