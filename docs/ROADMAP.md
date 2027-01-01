# Roadmap

Lift Log 1.0 is feature-complete for daily use: meals, workouts, streaks, Hevy import,
light and dark mode, all on-device. These are the next things worth building.

## Next
- **Health Connect / Apple Health** for real active and resting energy instead of the
  resting-burn estimate.
- **Evening nudge**: a local notification at 8 pm when nothing is logged today.
- **Routine editor**: create, rename and reorder routines and their exercises in-app.
- **Barcode scan** for packaged foods (Open Food Facts).

## Later
- Home-screen widget with today's net calories and streak.
- Export and import of all data as JSON.
- Optional sync (Supabase) for using the same log on two devices.
- Rest timer with haptics between sets.

## Done in 1.0
- Today: eaten / burned / net, macro ring, 7-day chart, weekday lifting and every-day logging streaks
- Meals: food library + recents, search with no-results state, slots, health levels, edit / duplicate / delete
- Workouts: four starter routines, live session with timer, last-time hints, history and detail screens
- Hevy import with the user's own API key, kept in secure storage
- Floating tab bar, bottom sheets, swipe-back, long-press quick actions, swipe to delete
- Shade and shadow tokens with a working dark mode
- Strict TypeScript, Jest tests for streak and nutrition logic, CI, signed release APK
