import { createContext, useContext, useMemo } from 'react';
import { Platform, StyleSheet, TextStyle } from 'react-native';

/**
 * Hark-inspired design tokens. Calm, neutral, ink on paper; colour only where data needs it.
 *
 * Depth comes from shade, not borders (see DESIGN.md → Depth):
 *   bg (darkest) → section → card (lightest) → raised (selected chips, the floating bar)
 * and from a two-part shadow: a light top highlight plus a soft drop shadow below.
 */
export interface Palette {
  scheme: 'light' | 'dark';
  bg: string; // page background, darkest shade
  section: string; // grouped areas sitting on the page (tracks, segmented controls, sheets)
  card: string; // cards, lightest
  raised: string; // a selected chip or segment, lifted off its track
  recess: string; // the inside of progress bars and macro tracks
  ink: string; // main text + the one data series
  ink50: string; // secondary text, axis labels
  ink30: string; // muted context, placeholders
  ink14: string; // hairlines, dashed reference lines
  ink07: string; // gridlines, empty pills
  onInk: string; // text on an ink button
  good: string; // hit day / on track / healthy
  bad: string; // missed day / treat
  okay: string; // middling food
  accent: string; // held back: "today" or a limit crossed, once per screen
  scrim: string; // behind sheets
  series: string[]; // Sky, Sage, Clay, Dusk, Gold, Teal, Rose
}

export const light: Palette = {
  scheme: 'light',
  bg: '#ececef',
  section: '#f5f5f7',
  card: '#ffffff',
  raised: '#ffffff',
  recess: '#e3e3e7',
  ink: '#1d1d1f',
  ink50: 'rgba(29,29,31,0.68)',
  ink30: 'rgba(29,29,31,0.36)',
  ink14: 'rgba(29,29,31,0.14)',
  ink07: 'rgba(29,29,31,0.07)',
  onInk: '#ffffff',
  good: '#607868',
  bad: '#9c635e',
  okay: '#c98a3c',
  accent: '#ff4d00',
  scrim: 'rgba(0,0,0,0.28)',
  series: ['#b1bcd2', '#607868', '#dbb691', '#a79fb8', '#d9c489', '#7e9c9b', '#c9a3a8'],
};

export const dark: Palette = {
  scheme: 'dark',
  bg: '#000000',
  section: '#111113',
  card: '#1c1c1e',
  raised: '#2c2c2f',
  recess: '#0b0b0c',
  ink: '#f5f5f7',
  ink50: 'rgba(245,245,247,0.66)',
  ink30: 'rgba(245,245,247,0.36)',
  ink14: 'rgba(245,245,247,0.16)',
  ink07: 'rgba(245,245,247,0.08)',
  onInk: '#1d1d1f',
  good: '#8fa898',
  bad: '#c48a84',
  okay: '#dba45f',
  accent: '#ff6a2b',
  scrim: 'rgba(0,0,0,0.55)',
  series: ['#c3ccdd', '#8fa898', '#e2c39f', '#b9b2c9', '#e2d09e', '#96b3b2', '#d6b5b9'],
};

/** CSS-style box shadows (React Native ≥ 0.76 New Architecture, and web). */
export interface Shadows {
  /** Small two-part lift: top highlight + tight soft drop. Chips, selected segments, rows. */
  sm: string;
  /** Primary cards: highlight + a wider, softer drop. */
  md: string;
  /** Floating elements: tab bar, + button, sheets, context menus. */
  lg: string;
  /** Recessed tracks: progress bars, macro tracks, segmented-control wells. */
  inset: string;
}

export const lightShadows: Shadows = {
  sm: 'inset 0px 1px 0px rgba(255,255,255,0.9), 0px 1px 2px rgba(0,0,0,0.08), 0px 2px 6px rgba(0,0,0,0.05)',
  md: 'inset 0px 1px 0px rgba(255,255,255,1), 0px 1px 3px rgba(0,0,0,0.05), 0px 8px 24px rgba(0,0,0,0.07)',
  lg: 'inset 0px 1px 0px rgba(255,255,255,0.9), 0px 4px 10px rgba(0,0,0,0.08), 0px 16px 40px rgba(0,0,0,0.16)',
  inset: 'inset 0px 1px 3px rgba(0,0,0,0.14), inset 0px -1px 0px rgba(255,255,255,0.7)',
};

export const darkShadows: Shadows = {
  sm: 'inset 0px 1px 0px rgba(255,255,255,0.08), 0px 1px 2px rgba(0,0,0,0.6)',
  md: 'inset 0px 1px 0px rgba(255,255,255,0.07), 0px 8px 24px rgba(0,0,0,0.5)',
  lg: 'inset 0px 1px 0px rgba(255,255,255,0.1), 0px 16px 40px rgba(0,0,0,0.7)',
  inset: 'inset 0px 1px 3px rgba(0,0,0,0.8), inset 0px -1px 0px rgba(255,255,255,0.05)',
};

/** Minimum tap target, per DESIGN.md. */
export const TAP = 44;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };
export const radius = { pill: 999, card: 22, sheet: 28, chip: 14 };

// Android's 'monospace' (Droid Sans Mono) spaces commas like digits ("27 , 150"); Roboto with
// tabular figures keeps columns aligned without that.
const mono = Platform.select({ ios: 'Menlo', android: undefined, default: 'ui-monospace, Menlo, monospace' });

/**
 * iOS-size type. Body is 17; nothing smaller than 14. Every style carries an explicit
 * lineHeight and turns off Android's extra font padding, so text is not clipped or
 * pushed off-centre on Android.
 */
const text = (t: TextStyle): TextStyle => ({ includeFontPadding: false, ...t });
export function makeType(c: Palette) {
  return {
    title: text({ fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: -0.5, color: c.ink }),
    heading: text({ fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3, color: c.ink }),
    section: text({ fontSize: 14, lineHeight: 18, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase', color: c.ink50 }),
    body: text({ fontSize: 17, lineHeight: 22, color: c.ink }),
    strong: text({ fontSize: 17, lineHeight: 22, fontWeight: '600', color: c.ink }),
    caption: text({ fontSize: 15, lineHeight: 20, color: c.ink50 }),
    small: text({ fontSize: 14, lineHeight: 19, color: c.ink50 }),
    number: text({ fontSize: 28, lineHeight: 34, fontWeight: '600', fontFamily: mono, fontVariant: ['tabular-nums'], color: c.ink }),
  } satisfies Record<string, TextStyle>;
}

export interface Theme {
  c: Palette;
  shadow: Shadows;
  type: ReturnType<typeof makeType>;
}

export const makeTheme = (scheme: 'light' | 'dark'): Theme => {
  const c = scheme === 'dark' ? dark : light;
  return { c, shadow: scheme === 'dark' ? darkShadows : lightShadows, type: makeType(c) };
};

export const ThemeContext = createContext<Theme>(makeTheme('light'));
export const useTheme = () => useContext(ThemeContext);

/** Theme-aware StyleSheet: `const useStyles = makeStyles((t) => ({ … }))`. */
type Styles = Parameters<typeof StyleSheet.create>[0];

export function makeStyles<T extends Styles>(fn: (t: Theme) => T & Styles) {
  return () => {
    const t = useTheme();
    return useMemo(() => StyleSheet.create(fn(t)), [t]);
  };
}
