import { memo, useEffect, useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, Text, View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic, PressScale, useListMotion } from '../components/anim';
import { Icon } from '../components/icons';
import { useBack } from '../components/motion';
import { Field, IconButton, Row } from '../components/ui';
import { fromUnit, toUnit } from '../lib/nutrition';
import { WorkoutExercise, WorkoutSet } from '../lib/types';
import { useStore } from '../state/store';
import { SessionDraft } from '../state/ui';
import { makeStyles, radius, space, TAP, useTheme } from '../theme';

const clock = (ms: number) => {
  const sec = Math.floor(ms / 1000);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : String(m)) + ':' + String(s).padStart(2, '0');
};

/** The running clock ticks on its own, so the rest of the session does not re-render every second. */
const Timer = memo(function Timer({ startedAt }: { startedAt: number }) {
  const s = useStyles();
  const { c, type } = useTheme();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <View style={s.timer} accessibilityLabel={`Elapsed ${clock(now - startedAt)}`}>
      <Icon name="timer" color={c.ink} size={20} />
      <Text style={[type.strong, { fontVariant: ['tabular-nums'], minWidth: 44 }]}>{clock(now - startedAt)}</Text>
    </View>
  );
});

/**
 * Active workout. Full screen with the tab bar hidden; the only actions are the ones a
 * workout needs: a running timer, Add set for the selected exercise, and Finish.
 */
export function SessionScreen({ draft, onFinish, onDiscard }: { draft: SessionDraft; onFinish: (ex: WorkoutExercise[]) => void; onDiscard: () => void }) {
  const s = useStyles();
  const { c, type } = useTheme();
  const insets = useSafeAreaInsets();
  const { data } = useStore();
  const units = data.settings.units;
  const [exercises, setExercises] = useState<WorkoutExercise[]>(draft.exercises);
  const [sel, setSel] = useState(0);
  const [inputs, setInputs] = useState<Record<string, { w: string; r: string }>>({});
  const lm = useListMotion();

  /** Last logged sets per exercise, for "last time" hints and one-tap repeat. */
  const previous = useMemo(() => {
    const out: Record<string, WorkoutSet[]> = {};
    for (const w of data.workouts) for (const e of w.exercises) if (!out[e.name] && e.sets.length) out[e.name] = e.sets;
    return out;
  }, [data.workouts]);

  const current = exercises[sel];
  const sets = exercises.reduce((n, e) => n + e.sets.length, 0);

  const addSet = () => {
    if (!current) return;
    const v = inputs[current.name] ?? { w: '', r: '' };
    const fallback = current.sets[current.sets.length - 1] ?? previous[current.name]?.[current.sets.length] ?? previous[current.name]?.[0];
    const weightLb = v.w !== '' ? fromUnit(Number(v.w), units) : fallback?.weightLb ?? 0;
    const reps = v.r !== '' ? Math.round(Number(v.r)) : fallback?.reps ?? 0;
    if (!Number.isFinite(weightLb) || weightLb < 0 || !(reps > 0 && reps <= 100)) return haptic.warn();
    haptic.add();
    setExercises(exercises.map((e, i) => (i === sel ? { ...e, sets: [...e.sets, { weightLb: Math.round(weightLb * 10) / 10, reps }] } : e)));
  };

  const removeSet = (ei: number, si: number) => setExercises(exercises.map((e, i) => (i === ei ? { ...e, sets: e.sets.filter((_, j) => j !== si) } : e)));

  const discard = () => {
    if (sets === 0 || Platform.OS === 'web') return onDiscard();
    haptic.warn();
    Alert.alert('Discard workout?', `${sets} logged sets will be lost.`, [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: onDiscard },
    ]);
  };

  // Android back asks before throwing a workout away, instead of leaving the app.
  useBack(true, discard);

  const fmt = (lb: number) => String(Math.round(toUnit(lb, units) * 10) / 10);

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <IconButton icon="close" label="Discard workout" tone="raised" onPress={discard} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={type.strong} numberOfLines={1}>{draft.routine.name}</Text>
          <Text style={type.small}>{sets} {sets === 1 ? 'set' : 'sets'}</Text>
        </View>
        <View style={{ width: TAP }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 180 }} keyboardShouldPersistTaps="handled">
        {exercises.map((e, i) => {
          const on = i === sel;
          const v = inputs[e.name] ?? { w: '', r: '' };
          const last = previous[e.name];
          return (
            <PressScale key={e.name} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { if (!on) haptic.tap(); setSel(i); }} scaleTo={on ? 1 : 0.98} ripple={false} style={[s.ex, on && s.exOn]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View style={[s.num, e.sets.length > 0 && { backgroundColor: c.good }]}>
                  {e.sets.length > 0 ? <Icon name="check" color="#fff" size={16} /> : <Text style={[type.small, { color: c.ink }]}>{i + 1}</Text>}
                </View>
                <Text style={[type.strong, { flex: 1 }]}>{e.name}</Text>
                <Text style={type.small}>{e.sets.length} sets</Text>
              </View>
              {e.sets.map((st, j) => (
                <Animated.View key={j} entering={lm.entering(0)} exiting={lm.exiting} layout={lm.layout} style={s.setRow}>
                  <Text style={[type.small, { width: 56 }]}>Set {j + 1}</Text>
                  <Text style={[type.body, { flex: 1, fontVariant: ['tabular-nums'] }]}>
                    {fmt(st.weightLb)} {units} × {st.reps}
                  </Text>
                  {on && <IconButton icon="close" label={`Remove set ${j + 1}`} onPress={() => removeSet(i, j)} />}
                </Animated.View>
              ))}
              {on && (
                <View style={{ marginTop: space.md }}>
                  {last ? (
                    <Text style={[type.small, { marginBottom: space.sm }]}>
                      Last time: {last.map((x) => `${fmt(x.weightLb)}×${x.reps}`).join(', ')}
                    </Text>
                  ) : null}
                  <Row>
                    <Field testID="set-weight" label="Weight" suffix={units} keyboardType="numeric" value={v.w} placeholder={last ? fmt(last[0].weightLb) : '0'} onChangeText={(w) => setInputs({ ...inputs, [e.name]: { ...v, w } })} style={{ marginBottom: 0 }} />
                    <Field testID="set-reps" label="Reps" keyboardType="numeric" value={v.r} placeholder={last ? String(last[0].reps) : '8'} onChangeText={(r) => setInputs({ ...inputs, [e.name]: { ...v, r } })} style={{ marginBottom: 0 }} />
                  </Row>
                </View>
              )}
            </PressScale>
          );
        })}
      </ScrollView>

      <KeyboardStickyView offset={{ closed: 0, opened: Math.max(insets.bottom, space.md) }} style={[s.barHost, { bottom: Math.max(insets.bottom, space.md) + space.sm }]}>
        <View style={s.bar}>
          <Timer startedAt={draft.startedAt} />
          <PressScale testID="add-set" accessibilityRole="button" accessibilityLabel={current ? `Add set to ${current.name}` : 'Add set'} onPress={addSet} scaleTo={0.95} style={s.addSet}>
            <Icon name="plus" color={c.ink} size={20} />
            <Text style={type.strong}>Add set</Text>
          </PressScale>
          <PressScale
            testID="finish"
            accessibilityRole="button"
            onPress={() => onFinish(exercises.filter((e) => e.sets.length))}
            scaleTo={0.94}
            ripple="rgba(255,255,255,0.25)"
            style={s.finish}
          >
            <Text style={[type.strong, { color: c.onInk }]}>Finish</Text>
          </PressScale>
        </View>
      </KeyboardStickyView>
    </View>
  );
}

const useStyles = makeStyles(({ c, shadow }) => ({
  root: { flex: 1, backgroundColor: c.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, paddingVertical: space.sm, gap: space.sm },
  ex: { backgroundColor: c.section, borderRadius: radius.card, padding: space.lg, marginBottom: space.md },
  exOn: { backgroundColor: c.card, boxShadow: shadow.md },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: c.recess, alignItems: 'center', justifyContent: 'center', boxShadow: shadow.inset },
  setRow: { flexDirection: 'row', alignItems: 'center', minHeight: TAP, marginLeft: 40 },
  barHost: { position: 'absolute', left: space.lg, right: space.lg },
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, borderRadius: radius.pill, backgroundColor: c.card, boxShadow: shadow.lg },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.md, minHeight: 52 },
  addSet: { flex: 1, overflow: 'hidden', minHeight: 52, borderRadius: radius.pill, backgroundColor: c.section, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, boxShadow: shadow.inset },
  finish: { overflow: 'hidden', minHeight: 52, paddingHorizontal: space.xl, borderRadius: radius.pill, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center', boxShadow: shadow.sm },
}));
