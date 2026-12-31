import { StyleSheet, Text, View } from 'react-native';
import { DayState } from '../lib/types';
import { colors, radius, space, type } from '../theme';

export interface StreakDay { day: string; letter: string; state: DayState }

const fill: Record<DayState, string> = {
  hit: colors.good,
  missed: colors.bad,
  today: colors.accent,
  upcoming: colors.ink07,
};

/** One week row: title on the left, a pill per day. Used for both lifting and logging streaks. */
export function StreakBar({ title, days }: { title: string; days: StreakDay[] }) {
  return (
    <View style={styles.row}>
      <Text style={[type.caption, styles.title]}>{title}</Text>
      <View style={styles.pills}>
        {days.map((d) => (
          <View key={d.day} style={[styles.pill, { backgroundColor: fill[d.state] }]}>
            <Text style={[styles.letter, { color: d.state === 'upcoming' || d.state === 'today' ? colors.ink : '#fff' }]}>{d.letter}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: space.sm },
  title: { width: 96 },
  pills: { flexDirection: 'row', gap: 6, flex: 1 },
  pill: { flex: 1, height: 28, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  letter: { fontSize: 14, fontWeight: '600' },
});
