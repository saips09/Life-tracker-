import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '../components/Screen';
import { Card, Hairline, IconButton, PillButton, Section, Stat } from '../components/ui';
import { longDate } from '../lib/dates';
import { toUnit, volumeOf, workoutKcal } from '../lib/nutrition';
import { useStore } from '../state/store';
import { useUI } from '../state/ui';
import { space, useTheme } from '../theme';
import { repeatDraft } from './WorkoutsScreen';

const fmt = (n: number) => Math.round(n).toLocaleString();

/** Pushed screen for one workout. Swipe right from the edge (or tap back) to return. */
export function WorkoutDetailScreen({ id, onBack }: { id: string; onBack: () => void }) {
  const { data, dispatch } = useStore();
  const ui = useUI();
  const { type } = useTheme();
  const insets = useSafeAreaInsets();
  const w = data.workouts.find((x) => x.id === id);
  const units = data.settings.units;

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <View style={{ paddingHorizontal: space.md, paddingTop: space.sm }}>
        <IconButton icon="back" label="Back" tone="raised" onPress={onBack} />
      </View>
      {!w ? (
        <Screen title="Workout deleted">{null}</Screen>
      ) : (
        <Screen caption={`${longDate(w.day)}${w.source === 'hevy' ? ' · from Hevy' : ''}`} title={w.title} bottom={insets.bottom + space.xxl}>
          <Section>
            <Card primary>
              <View style={{ flexDirection: 'row' }}>
                <Stat label="Volume" value={`${fmt(toUnit(w.volumeLb, units))}`} />
                <Stat label="Minutes" value={String(w.durationMin)} />
                <Stat label="Est. kcal" value={String(workoutKcal(w))} />
              </View>
            </Card>
          </Section>
          {w.exercises.map((e) => (
            <Section key={e.name} label={e.name} right={<Text style={type.small}>{fmt(toUnit(volumeOf(e.sets), units))} {units}</Text>}>
              <Card>
                {e.sets.map((st, i) => (
                  <View key={i}>
                    {i > 0 && <Hairline />}
                    <View style={{ flexDirection: 'row', minHeight: 40, alignItems: 'center' }}>
                      <Text style={[type.small, { width: 64 }]}>Set {i + 1}</Text>
                      <Text style={[type.body, { flex: 1, fontVariant: ['tabular-nums'] }]}>
                        {fmt(toUnit(st.weightLb, units))} {units} × {st.reps}
                      </Text>
                    </View>
                  </View>
                ))}
              </Card>
            </Section>
          ))}
          <View style={{ gap: space.sm }}>
            <PillButton label="Repeat this workout" icon="copy" onPress={() => ui.startSession(repeatDraft(w))} />
            <PillButton
              label="Delete workout"
              tone="danger"
              icon="trash"
              onPress={() => {
                onBack();
                dispatch({ type: 'deleteWorkout', id: w.id });
              }}
            />
          </View>
        </Screen>
      )}
    </View>
  );
}
