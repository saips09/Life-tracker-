import { memo, ReactNode, useCallback, useMemo, useState } from 'react';
import { Platform, RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { haptic, PressScale, useListMotion } from '../components/anim';
import { EmptyState } from '../components/EmptyState';
import { ActionRow } from '../components/motion';
import { BAR_SPACE, Screen, ScreenHead } from '../components/Screen';
import { Hairline, Section } from '../components/ui';
import { addDays, mondayOf, shortDate } from '../lib/dates';
import { fetchHevyWorkouts } from '../lib/hevy';
import { toUnit } from '../lib/nutrition';
import { getHevyKey } from '../lib/storage';
import { Units, Workout } from '../lib/types';
import { useStore } from '../state/store';
import { useUI } from '../state/ui';
import { makeStyles, radius, space, useTheme } from '../theme';

const fmt = (n: number) => Math.round(n).toLocaleString();

/** Start a new session with the same exercises and sets as a past workout. */
export const repeatDraft = (w: Workout) => ({
  routine: { id: 'repeat', name: w.title },
  startedAt: Date.now(),
  exercises: w.exercises.map((e) => ({ name: e.name, sets: [] as { weightLb: number; reps: number }[] })),
});

interface RowProps {
  w: Workout;
  when: string;
  units: Units;
  first: boolean;
  last: boolean;
  index: number;
  onOpen: (id: string) => void;
  onRepeat: (w: Workout) => void;
  onDelete: (id: string) => void;
}

/** One history row. Memoized: 300 imported workouts re-render only the rows that changed. */
const HistoryRow = memo(function HistoryRow({ w, when, units, first, last, index, onOpen, onRepeat, onDelete }: RowProps) {
  const s = useStyles();
  const { type } = useTheme();
  const lm = useListMotion();
  return (
    <Animated.View entering={index < 10 ? lm.entering(index) : undefined} exiting={lm.exiting} style={[s.row, first && s.rowFirst, last && s.rowLast]}>
      {!first && (
        <View style={{ marginHorizontal: space.lg }}>
          <Hairline />
        </View>
      )}
      <ActionRow
        testID={`workout-${index}`}
        label={`${w.title}, ${when}`}
        onPress={() => onOpen(w.id)}
        onDelete={() => onDelete(w.id)}
        actions={[
          { label: 'Open', icon: 'edit', onPress: () => onOpen(w.id) },
          { label: 'Repeat workout', icon: 'copy', onPress: () => onRepeat(w) },
          { label: 'Delete', icon: 'trash', destructive: true, onPress: () => onDelete(w.id) },
        ]}
        content={
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
            <View style={{ flex: 1 }}>
              <Text style={type.strong} numberOfLines={1}>{w.title}</Text>
              <Text style={type.small} numberOfLines={1}>
                {when} · {w.durationMin} min · {w.exercises.length} exercises{w.source === 'hevy' ? ' · Hevy' : ''}
              </Text>
            </View>
            <Text style={[type.body, { fontVariant: ['tabular-nums'] }]}>
              {fmt(toUnit(w.volumeLb, units))} {units}
            </Text>
          </View>
        }
      />
    </Animated.View>
  );
});

export function WorkoutsScreen({ today }: { today: string }) {
  const s = useStyles();
  const { data, dispatch } = useStore();
  const ui = useUI();
  const { type } = useTheme();
  const lm = useListMotion();
  const units = data.settings.units;
  const [syncing, setSyncing] = useState(false);
  const [note, setNote] = useState('');

  const { thisWeek, lastWeek, weekVolume } = useMemo(() => {
    const thisMon = mondayOf(today);
    const prevMon = addDays(thisMon, -7);
    let tw = 0;
    let lw = 0;
    let vol = 0;
    for (const w of data.workouts) {
      if (w.day >= thisMon && w.day <= today) {
        tw++;
        vol += w.volumeLb;
      } else if (w.day >= prevMon && w.day < thisMon) lw++;
    }
    return { thisWeek: tw, lastWeek: lw, weekVolume: vol };
  }, [data.workouts, today]);

  const sync = async () => {
    const key = await getHevyKey();
    if (!key) return setNote('Add your Hevy API key in Profile to import workouts.');
    setSyncing(true);
    setNote('');
    try {
      const got = await fetchHevyWorkouts(key);
      dispatch({ type: 'importWorkouts', workouts: got });
      haptic.success();
      setNote(`Imported ${got.length} workouts from Hevy.`);
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Could not reach Hevy.');
    } finally {
      setSyncing(false);
    }
  };

  const when = useCallback((d: string) => (d === today ? 'Today' : d === addDays(today, -1) ? 'Yesterday' : shortDate(d)), [today]);
  const onOpen = useCallback((id: string) => ui.openWorkout(id), [ui]);
  const onRepeat = useCallback((w: Workout) => ui.startSession(repeatDraft(w)), [ui]);
  const onDelete = useCallback(
    (id: string) => {
      haptic.warn();
      dispatch({ type: 'deleteWorkout', id });
    },
    [dispatch],
  );

  if (data.workouts.length === 0) {
    return (
      <Screen caption="Workouts" title="No lifts yet" refreshing={syncing} onRefresh={sync}>
        <EmptyState icon="workouts" title="Start your first workout" body="Tap + to pick a routine and log sets as you go. Already on Hevy? Add your API key in Profile and pull down here to import.">
          {note ? <Text style={type.caption}>{note}</Text> : null}
        </EmptyState>
      </Screen>
    );
  }

  const header: ReactNode = (
    <View>
      <ScreenHead caption={`${lastWeek} last week · ${fmt(toUnit(weekVolume, units))} ${units} this week`} title={`${thisWeek} this week`} />
      {note ? <Text style={[type.caption, { marginTop: -space.md, marginBottom: space.lg }]}>{note}</Text> : null}
      <Section label="Recent">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
          {data.workouts.slice(0, 6).map((w, i) => (
            <Animated.View key={w.id} entering={lm.entering(i)}>
              <PressScale accessibilityRole="button" accessibilityLabel={`${w.title}, ${when(w.day)}`} onPress={() => ui.openWorkout(w.id)} scaleTo={0.95} style={s.tile}>
                <Text style={type.small}>{when(w.day)}</Text>
                <Text style={[type.strong, { marginTop: 2 }]} numberOfLines={2}>{w.title}</Text>
                <View style={{ flex: 1 }} />
                <Text style={[type.number, { fontSize: 20, lineHeight: 26 }]}>{fmt(toUnit(w.volumeLb, units))}</Text>
                <Text style={type.small}>{units} · {w.durationMin} min</Text>
              </PressScale>
            </Animated.View>
          ))}
        </ScrollView>
      </Section>
      <Text style={[type.section, { marginBottom: space.md, marginHorizontal: space.xs }]}>History · {data.workouts.length}</Text>
    </View>
  );

  const n = data.workouts.length;
  return (
    <Animated.FlatList
      style={s.screen}
      contentContainerStyle={[s.content, { paddingBottom: BAR_SPACE }]}
      data={data.workouts}
      keyExtractor={(w) => w.id}
      ListHeaderComponent={header}
      renderItem={({ item, index }) => (
        <HistoryRow w={item} when={when(item.day)} units={units} first={index === 0} last={index === n - 1} index={index} onOpen={onOpen} onRepeat={onRepeat} onDelete={onDelete} />
      )}
      ListFooterComponent={<Text style={[type.small, { textAlign: 'center', marginTop: space.lg }]}>Pull down to import from Hevy · long-press a workout for more</Text>}
      itemLayoutAnimation={lm.layout}
      initialNumToRender={12}
      maxToRenderPerBatch={10}
      windowSize={9}
      removeClippedSubviews={Platform.OS === 'android'}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={syncing} onRefresh={sync} />}
    />
  );
}

const useStyles = makeStyles(({ c, shadow }) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  content: { padding: space.lg, paddingTop: space.md, maxWidth: 640, width: '100%', alignSelf: 'center' },
  tile: { width: 160, height: 150, padding: space.lg, borderRadius: radius.card, backgroundColor: c.card, boxShadow: shadow.sm, overflow: 'hidden' },
  row: { backgroundColor: c.card, overflow: 'hidden' },
  rowFirst: { borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  rowLast: { borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card, marginBottom: space.lg },
}));
