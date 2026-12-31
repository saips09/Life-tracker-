# Design: Hark-inspired

The look borrows from Hark's app: calm, neutral, ink on paper, with color only where the data needs it.

## Principles
- **Answer first.** Each screen opens with the one number that matters (today's kcal, current streak) in a big title.
- **Cards on a soft grey page.** White cards (`colors.card`) on `#f5f5f7`, 20pt corners, barely-there shadow.
- **Quiet labels.** Section labels are small uppercase in 50% ink; numbers are monospace so they line up.
- **Color means something.** Sage = hit, muted red = missed, everything else ink. The orange accent `#ff4d00` is held back: only "today" on a streak bar or a limit you crossed (e.g. over your cut target). Once per screen.
- **Charts** sit on the grey chart card `#e8e8ea`; one series in ink, pie slices in the series palette in order (Sky, Sage, Clay, Dusk, Gold, Teal, Rose), max ~5 slices then "Other".
- **Thumb-friendly.** Primary actions as full-width black pill buttons at the bottom; forms in sheets.
- **Light mode first**, dark tokens are in `theme.ts` for later.

## Tokens
All in `src/theme.ts`: `colors`, `space`, `radius`, `type`. Never hard-code a color in a screen.

## Components so far
- `Card` — white rounded card with optional section label
- `StreakBar` — one week row of day pills (hit / missed / today / upcoming); shared by lifting and logging streaks

## To build (see CHECKLIST)
- `Donut` (react-native-svg) for today's calories
- `VolumeBars` for daily lifting volume
- `PillButton`, `MealRow`, `AddMealSheet`
