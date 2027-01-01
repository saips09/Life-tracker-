# Design

Lift Log borrows Hark's look: calm and neutral, ink on paper, with colour only where the
data needs it. Every value lives in [`src/theme.ts`](src/theme.ts); screens never hard-code
a colour, a shadow or a font size.

## Principles

1. **Answer first.** Each screen opens with the one number that matters (net calories,
   today's kcal, workouts this week) as a 34 pt title.
2. **One screen does one thing.** Tabs show; editing happens in a bottom sheet with a
   title, an optional search field, **X** to close and **✓** to confirm. The app behind
   a sheet scales to 94 % and rounds its corners, and springs back on dismiss.
3. **One direction per section.** A section is a vertical stack or a horizontal carousel
   (Quick add chips, Recent workouts), never both. No card inside a card; sections are
   grouped by whitespace (32 pt between sections) under a quiet uppercase label.
4. **Contextual actions.** The floating tab bar carries four tabs and a separate round
   **+** that means "log food" on Today and Meals and "start workout" on Workouts.
   During a workout the tab bar disappears and the only controls are the timer,
   **Add set** and **Finish**.
5. **Gestures with a visible fallback.** Swipe right from the edge to go back (the screen
   underneath shifts 35 % for parallax); swipe a sheet down to dismiss it; swipe a row
   left to reveal Delete; long-press a meal or workout to blur everything else, lift the
   row slightly and show Edit / Duplicate / Delete. Every gesture also has a button, and
   animations drop to instant when the OS asks for reduced motion.
6. **Empty states teach.** First run is a full-screen welcome with a popover that points
   at **+**. A search with no results says `No meals match "x"`, offers suggestions,
   **Create "x"** and **Clear search**.
7. **Thumb-friendly and readable.** Body text 17 pt, nothing under 14 pt, every tap
   target at least 44 × 44 pt (the Playwright audit in the screenshot script checks both).

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `ink` | `#1d1d1f` | `#f5f5f7` | text, the one data series, primary buttons |
| `good` (sage) | `#607868` | `#8fa898` | hit days, healthy foods, protein |
| `bad` | `#9c635e` | `#c48a84` | missed days, treats |
| `okay` | `#c98a3c` | `#dba45f` | middling foods |
| `accent` | `#ff4d00` | `#ff6a2b` | held back: *today* on a streak bar or a limit crossed, once per screen |
| `series` | Sky, Sage, Clay, Dusk, Gold, Teal, Rose | lighter set | macro ring, chart slices, in order |

## Depth

Depth comes from **shade** and **shadow**, not borders. Where two shades already
separate things, there is no border.

| Shade token | Light | Dark | Layer |
|---|---|---|---|
| `bg` | `#ececef` | `#000000` | page, darkest |
| `section` | `#f5f5f7` | `#111113` | wells: segmented controls, inputs, the tab bar, inactive exercise cards |
| `card` | `#ffffff` | `#1c1c1e` | cards, lightest |
| `raised` | `#ffffff` | `#2c2c2f` | a selected tab, segment or option, lifted out of its well |
| `recess` | `#e3e3e7` | `#0b0b0c` | inside progress bars, macro tracks, empty streak pills |

| Shadow token | What it is | Used on |
|---|---|---|
| `shadow.sm` | 1 px light top highlight (inset) + tight soft drop | chips, selected segments, rows, list items |
| `shadow.md` | highlight + wider, softer drop | primary cards (net calories, the active exercise) |
| `shadow.lg` | highlight + large drop | floating tab bar, **+**, sheets, quick-action menus |
| `shadow.inset` | inner shadow at the top + faint light edge at the bottom | progress tracks, inputs, segmented wells: the fill sits *on top* and reads as raised |

Shadows are CSS-style `boxShadow` strings, which React Native renders natively on the New
Architecture and react-native-web renders on the web preview. Dark mode uses the same
tokens with its own values; Settings → Appearance picks System, Light or Dark.

## Type

| Token | Size | Use |
|---|---|---|
| `title` | 34 / bold | screen answer |
| `heading` | 22 / bold | empty-state titles |
| `body`, `strong` | 17 | everything you read |
| `caption` | 15 | secondary lines |
| `small`, `section` | 14 | metadata, section labels (uppercase, tracked) |
| `number` | 24–44 monospace, tabular | numbers that should line up |

## Motion

All motion runs on the UI thread (Reanimated 4 worklets and layout animations), so it
stays at 60 fps while JavaScript is busy. Primitives live in `src/components/anim.tsx`.

| What | How |
|---|---|
| Tab bar | a raised pill springs under the selected tab; the icon pops; the new pane fades and slides in from its side |
| Sheets | spring up from the bottom while the app behind scales to 94 % and rounds its corners; ride above the keyboard; swipe down or Android back to dismiss |
| Lists | rows enter with a short staggered fade-down spring; deleted rows fade out and the rest spring up to close the gap |
| Numbers | kcal totals count up to their new value (`CountUp`) |
| Charts | macro ring arcs sweep in one after another, calorie bars grow from the baseline, streak pills pop in week by week, progress fills grow |
| Press | cards, buttons and chips scale down on press (`PressScale`) with a Material ripple on Android |
| Haptics | selection tick on tabs and choices, a firm tap on add, a warning buzz on delete, success on finish (`expo-haptics`) |
| Finish workout | a card springs in with a ring burst and confetti; gold with "New personal record!" when a set beats your best |
| Loading | skeleton blocks with a sweeping highlight until saved data is read |
| Lift Log AI | bouncing typing dots, then the breakdown card and its items spring in |

**Reduced motion** shortens instead of removing: durations drop to about a third, springs
become short eases, and stagger, overshoot and confetti are dropped.

## Components

- `Card`, `Section`, `PillButton`, `IconButton`, `Chip`, `Segmented`, `Field`, `Progress`, `Stat`, `Medallion` — `src/components/ui.tsx`
- `Sheet`, `SheetBackdrop`, `OverlayHost` + `Portal`, `QuickActionsHost` + `ActionRow`, `Stack`, `useBack` — `src/components/motion.tsx` (Reanimated + Gesture Handler + Keyboard Controller)
- `PressScale`, `CountUp`, `Skeleton`, `TypingDots`, `useMotion`, `useListMotion`, `haptic` — `src/components/anim.tsx`
- `Celebration` — finish-workout burst
- `MacroRing`, `CalorieBars`, `Legend` — `src/components/charts.tsx` (react-native-svg)
- `StreakBar` — one week row of day pills, shared by both streaks
- `EmptyState`, `Icon` (hand-drawn 24 pt line icons)
