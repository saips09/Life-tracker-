// Hark-inspired design tokens. Calm, neutral, ink-on-paper; color only where data needs it.
export const colors = {
  bg: '#f5f5f7',        // app background
  card: '#ffffff',      // cards sit on the background
  cardMuted: '#e8e8ea', // grey card for charts
  ink: '#1d1d1f',       // main text + the one data series
  ink50: 'rgba(29,29,31,0.68)', // secondary text, axis labels
  ink30: 'rgba(29,29,31,0.3)', // muted context
  ink14: 'rgba(29,29,31,0.14)', // hairlines, dashed reference lines
  ink07: 'rgba(29,29,31,0.07)', // gridlines, empty pills
  good: '#607868',      // hit day / on track
  bad: '#9c635e',       // missed day
  accent: '#ff4d00',    // held back: only for "today" or a limit crossed, once per screen
  // Series palette, in order (pie slices, macros): Sky, Sage, Clay, Dusk, Gold, Teal, Rose
  series: ['#b1bcd2', '#607868', '#dbb691', '#a79fb8', '#d9c489', '#7e9c9b', '#c9a3a8'],
};

export const dark = {
  bg: '#000000', card: '#1c1c1e', cardMuted: '#2a2a2d', ink: '#f5f5f7',
  good: '#8fa898', bad: '#b97f7a',
  series: ['#c3ccdd', '#8fa898', '#e2c39f', '#b9b2c9', '#e2d09e', '#96b3b2', '#d6b5b9'],
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { pill: 999, card: 20, chip: 12 };

export const type = {
  // Big, quiet headline; numbers in a monospace so they line up.
  title: { fontSize: 34, fontWeight: '700' as const, letterSpacing: -0.5, color: colors.ink },
  section: { fontSize: 14, fontWeight: '600' as const, letterSpacing: 0.6, textTransform: 'uppercase' as const, color: colors.ink50 },
  body: { fontSize: 17, color: colors.ink },
  caption: { fontSize: 15, color: colors.ink50 },
  number: { fontSize: 28, fontWeight: '600' as const, fontFamily: 'Menlo', color: colors.ink },
};
