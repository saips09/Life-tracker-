import { Text, View } from 'react-native';
import { StreakDay } from '../lib/streaks';
import { DayState } from '../lib/types';
import { makeStyles, Palette, radius, space, useTheme } from '../theme';

export type { StreakDay } from '../lib/streaks';

const fillOf = (c: Palette): Record<DayState, string> => ({ hit: c.good, missed: c.bad, today: c.accent, upcoming: c.recess });

const spoken: Record<DayState, string> = { hit: 'done', missed: 'missed', today: 'today', upcoming: 'upcoming' };

/** One week row: title on the left, a pill per day. Used for both lifting and logging streaks. */
export function StreakBar({ title, days, slots = 7 }: { title: string; days: StreakDay[]; slots?: number }) {
  const pad = Math.max(0, slots - days.length);
  const { c: colors, type } = useTheme();
  const styles = useStyles();
  const fill = fillOf(colors);
  return (
    <View style={styles.row} accessibilityLabel={`${title}: ${days.map((d) => `${d.letter} ${spoken[d.state]}`).join(', ')}`}>
      <Text style={[type.small, styles.title]} numberOfLines={1}>{title}</Text>
      <View style={styles.pills}>
        {days.map((d) => (
          <View key={d.day} style={[styles.pill, d.state === 'upcoming' ? styles.recessed : styles.lifted, { backgroundColor: fill[d.state] }]}>
            <Text style={[styles.letter, { color: d.state === 'upcoming' ? colors.ink50 : '#fff' }]}>{d.letter}</Text>
          </View>
        ))}
        {Array.from({ length: pad }, (_, i) => <View key={'pad' + i} style={styles.spacer} />)}
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ shadow }) => ({
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: space.sm },
  title: { width: 104 },
  pills: { flexDirection: 'row', gap: 6, flex: 1 },
  pill: { flex: 1, height: 30, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  spacer: { flex: 1 },
  letter: { fontSize: 14, fontWeight: '600' },
  recessed: { boxShadow: shadow.inset },
  lifted: { boxShadow: 'inset 0px 1px 0px rgba(255,255,255,0.3), 0px 1px 2px rgba(0,0,0,0.15)' },
}));
