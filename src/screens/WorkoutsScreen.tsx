import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { EmptyState } from '../components/EmptyState';
import { ActionRow } from '../components/motion';
import { Screen } from '../components/Screen';
import { Card, Hairline, Section } from '../components/ui';
import { addDays, mondayOf, shortDate } from '../lib/dates';
import { fetchHevyWorkouts } from '../lib/hevy';
import { toUnit } from '../lib/nutrition';
import { getHevyKey } from '../lib/storage';
import { Workout } from '../lib/types';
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

export function WorkoutsScreen({ today }: { today: string }) {
  const s = useStyles();
  const { data, dispatch } = useStore();
  const ui = useUI();
  const { type } = useTheme();
  const units = data.settings.units;
  const [syncing, setSyncing] = useState(false);
  const [note, setNote] = useState('');

  const thisMon = mondayOf(today);
  const thisWeek = data.workouts.filter((w) => w.day >= thisMon && w.day <= today).length;
  const lastWeek = data.workouts.filter((w) => w.day >= addDays(thisMon, -7) && w.day < thisMon).length;
  const weekVolume = data.workouts.filter((w) => w.day >= thisMon && w.day <= today).reduce((v, w) => v + w.volumeLb, 0);

  const sync = async () => {
    const key = await getHevyKey();
    if (!key) return setNote('Add your Hevy API key in Profile to import workouts.');
    setSyncing(true);
    setNote('');
    try {
      const got = await fetchHevyWorkouts(key);
      dispatch({ type: 'importWorkouts', workouts: got });
      setNote(`Imported ${got.length} workouts from Hevy.`);
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Could not reach Hevy.');
    } finally {
      setSyncing(false);
    }
  };

  const when = (d: string) => (d === today ? 'Today' : d === addDays(today, -1) ? 'Yesterday' : shortDate(d));

  if (data.workouts.length === 0) {
    return (
      <Screen caption="Workouts" title="No lifts yet" refreshing={syncing} onRefresh={sync}>
        <EmptyState icon="workouts" title="Start your first workout" body="Tap + to pick a routine and log sets as you go. Already on Hevy? Add your API key in Profile and pull down here to import.">
          {note ? <Text style={type.caption}>{note}</Text> : null}
        </EmptyState>
      </Screen>
    );
  }

  return (
    <Screen caption={`${lastWeek} last week · ${fmt(toUnit(weekVolume, units))} ${units} this week`} title={`${thisWeek} this week`} refreshing={syncing} onRefresh={sync}>
      {note ? <Text style={[type.caption, { marginTop: -space.md, marginBottom: space.lg }]}>{note}</Text> : null}

      <Section label="Recent">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
          {data.workouts.slice(0, 6).map((w) => (
            <Pressable key={w.id} accessibilityRole="button" accessibilityLabel={`${w.title}, ${when(w.day)}`} onPress={() => ui.openWorkout(w.id)} style={({ pressed }) => [s.tile, pressed && { opacity: 0.8 }]}>
              <Text style={type.small}>{when(w.day)}</Text>
              <Text style={[type.strong, { marginTop: 2 }]} numberOfLines={2}>{w.title}</Text>
              <View style={{ flex: 1 }} />
              <Text style={[type.number, { fontSize: 20 }]}>{fmt(toUnit(w.volumeLb, units))}</Text>
              <Text style={type.small}>{units} · {w.durationMin} min</Text>
            </Pressable>
          ))}
        </ScrollView>
      </Section>

      <Section label="History">
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {data.workouts.slice(0, 40).map((w, i) => (
            <View key={w.id}>
              {i > 0 && <View style={{ marginHorizontal: space.lg }}><Hairline /></View>}
              <ActionRow
                label={`${w.title}, ${when(w.day)}`}
                onPress={() => ui.openWorkout(w.id)}
                onDelete={() => dispatch({ type: 'deleteWorkout', id: w.id })}
                actions={[
                  { label: 'Open', icon: 'edit', onPress: () => ui.openWorkout(w.id) },
                  { label: 'Repeat workout', icon: 'copy', onPress: () => ui.startSession(repeatDraft(w)) },
                  { label: 'Delete', icon: 'trash', destructive: true, onPress: () => dispatch({ type: 'deleteWorkout', id: w.id }) },
                ]}
                content={
                  <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
                    <View style={{ flex: 1 }}>
                      <Text style={type.strong} numberOfLines={1}>{w.title}</Text>
                      <Text style={type.small}>
                        {when(w.day)} · {w.durationMin} min · {w.exercises.length} exercises{w.source === 'hevy' ? ' · Hevy' : ''}
                      </Text>
                    </View>
                    <Text style={[type.body, { fontVariant: ['tabular-nums'] }]}>
                      {fmt(toUnit(w.volumeLb, units))} {units}
                    </Text>
                  </View>
                }
              />
            </View>
          ))}
        </Card>
      </Section>
      <Text style={[type.small, { textAlign: 'center' }]}>Pull down to import from Hevy · long-press a workout for more</Text>
    </Screen>
  );
}

const useStyles = makeStyles(({ c, shadow }) => ({
  tile: { width: 160, height: 150, padding: space.lg, borderRadius: radius.card, backgroundColor: c.card, boxShadow: shadow.sm },
}));
