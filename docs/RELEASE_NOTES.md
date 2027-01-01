**Lift Log 1.1** — smoother on Android, full of motion, and a new calorie assistant.

### Install on Android
1. Download **LiftLog.apk** below on your phone (it replaces 1.0 and keeps your data).
2. Open it and allow installs from your browser when Android asks.
3. Launch Lift Log and tap **Explore with demo data**, or tap **+** or the ✦ sparkle to log a meal.

The APK is signed with a development key for sideloading (it is not on the Play Store), so
Android may show an "unknown app" warning. Built for arm64 and armv7 phones.

### New
- **Lift Log AI**: tap ✦ on Today or Meals and type what you ate ("2 eggs, a cup of rice and a grande latte", "8 nuggets"). You get an editable breakdown with kcal and macros per item and add it to a meal in one tap. Works offline with a ~300-food library; optionally paste your own OpenAI or Gemini key in Profile for smarter estimates (stored in Android's secure storage, sent only to that provider).
- **Motion everywhere**: spring tab bar, sheets that spring up over a scaled-down app, staggered lists and swipe-delete collapse, counting kcal totals, macro ring and chart draw-in, press-scale and ripples, haptics, loading skeletons, and a confetti burst (gold for a personal record) when you finish a workout. Reduced motion shortens it all.

### Fixed on Android
- Back button / gesture no longer exits the app from a long-press menu, a workout detail or a running workout; it closes what is on top, asks before discarding a workout, and goes back to Today before leaving.
- Sheets move above the keyboard; the workout bar stays above the keyboard while you type sets.
- Numbers no longer render as "27 , 150"; text is no longer clipped by font padding.
- No more flash of the welcome screen on launch; fewer storage writes; smooth scrolling through hundreds of imported workouts (the list used to stop at 40).
