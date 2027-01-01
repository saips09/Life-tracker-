import { BlurTargetView } from 'expo-blur';
import { StatusBar } from 'expo-status-bar';
import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, Text, useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from './src/components/icons';
import { QuickActionsHost, SheetBackdrop, Stack } from './src/components/motion';
import { demoData } from './src/data/seed';
import { FoodTemplate } from './src/data/foods';
import { localISO } from './src/lib/dates';
import { volumeOf } from './src/lib/nutrition';
import { Meal } from './src/lib/types';
import { MealsScreen } from './src/screens/MealsScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { SessionScreen } from './src/screens/SessionScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { WorkoutDetailScreen } from './src/screens/WorkoutDetailScreen';
import { WorkoutsScreen } from './src/screens/WorkoutsScreen';
import { AddFoodSheet } from './src/sheets/AddFoodSheet';
import { RoutineSheet } from './src/sheets/RoutineSheet';
import { newId, StoreProvider, useStore } from './src/state/store';
import { SessionDraft, UI, UICtx } from './src/state/ui';
import { makeStyles, makeTheme, radius, space, ThemeContext, useTheme } from './src/theme';

type Tab = 'today' | 'meals' | 'workouts' | 'profile';
const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'today' },
  { id: 'meals', label: 'Meals', icon: 'meals' },
  { id: 'workouts', label: 'Workouts', icon: 'workouts' },
  { id: 'profile', label: 'Profile', icon: 'profile' },
];

type Route = { kind: 'workout'; id: string } | { kind: 'session'; draft: SessionDraft };

/** Today's date, refreshed on resume and every minute so midnight rolls over. */
function useToday() {
  const [today, setToday] = useState(localISO());
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && setToday(localISO()));
    const t = setInterval(() => setToday(localISO()), 60_000);
    return () => {
      sub.remove();
      clearInterval(t);
    };
  }, []);
  return today;
}

/** Floating tab bar with the main action broken out as a round + beside it. */
function TabBar({ tab, onChange, onPlus, plusLabel, hint }: { tab: Tab; onChange: (t: Tab) => void; onPlus: () => void; plusLabel: string; hint?: string }) {
  const s = useStyles();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.barWrap, { bottom: Math.max(insets.bottom, space.md) + space.xs }]} pointerEvents="box-none">
      {hint ? (
        <View style={s.hint} pointerEvents="none" accessibilityLiveRegion="polite">
          <Text style={s.hintText}>{hint}</Text>
          <View style={s.hintArrow} />
        </View>
      ) : null}
      <View style={s.bar} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <Pressable
              key={t.id}
              testID={`tab-${t.id}`}
              nativeID={`tab-${t.id}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={t.label}
              onPress={() => onChange(t.id)}
              style={[s.tab, on && s.tabOn]}
            >
              <Icon name={t.icon} color={on ? c.ink : c.ink50} size={22} />
              <Text style={[s.tabLabel, { color: on ? c.ink : c.ink50, fontWeight: on ? '600' : '500' }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable testID="plus" nativeID="plus" accessibilityRole="button" accessibilityLabel={plusLabel} onPress={onPlus} style={({ pressed }) => [s.plus, pressed && { transform: [{ scale: 0.94 }] }]}>
        <Icon name="plus" color={c.onInk} size={28} />
      </Pressable>
    </View>
  );
}

function Main() {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { data, dispatch } = useStore();
  const today = useToday();
  const [tab, setTab] = useState<Tab>('today');
  const [mealDay, setMealDay] = useState(today);
  const [route, setRoute] = useState<Route | null>(null);
  const [food, setFood] = useState<{ visible: boolean; edit?: Meal; template?: FoodTemplate; day: string }>({ visible: false, day: today });
  const [routines, setRoutines] = useState(false);

  useEffect(() => setMealDay(today), [today]);

  const ui: UI = useMemo(
    () => ({
      addFood: (o) => setFood({ visible: true, edit: o?.edit, template: o?.template, day: o?.day ?? today }),
      pickRoutine: () => setRoutines(true),
      startSession: (draft) => setRoute({ kind: 'session', draft }),
      openWorkout: (id) => setRoute({ kind: 'workout', id }),
      loadDemo: () => dispatch({ type: 'reset', data: { ...demoData(today), settings: data.settings } }),
    }),
    [today, dispatch, data.settings],
  );

  const onPlus = () => (tab === 'workouts' ? ui.pickRoutine() : ui.addFood({ day: tab === 'meals' ? mealDay : today }));
  const firstRun = data.meals.length === 0 && data.workouts.length === 0;
  const hint =
    tab === 'today' && firstRun
      ? 'Tap + to log your first meal'
      : tab === 'meals' && !data.meals.some((m) => m.day === mealDay)
        ? 'Tap + to add food'
        : tab === 'workouts' && data.workouts.length === 0
          ? 'Tap + to start a workout'
          : undefined;

  const finish = (draft: SessionDraft, exercises: SessionDraft['exercises']) => {
    if (exercises.length) {
      dispatch({
        type: 'addWorkout',
        workout: {
          id: newId('w'),
          day: today,
          title: draft.routine.name,
          durationMin: Math.max(1, Math.round((Date.now() - draft.startedAt) / 60000)),
          volumeLb: volumeOf(exercises.flatMap((e) => e.sets)),
          exercises,
          source: 'app',
        },
      });
      setTab('workouts');
    }
    setRoute(null);
  };

  // Every tab stays mounted, so a half-typed field survives a tab switch.
  const pane = (id: Tab) => [s.pane, tab !== id && s.hidden];
  const base = (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <View style={pane('today')}><TodayScreen today={today} /></View>
      <View style={pane('meals')}><MealsScreen today={today} day={mealDay} setDay={setMealDay} /></View>
      <View style={pane('workouts')}><WorkoutsScreen today={today} /></View>
      <View style={pane('profile')}><ProfileScreen /></View>
      {!route && <TabBar tab={tab} onChange={setTab} onPlus={onPlus} plusLabel={tab === 'workouts' ? 'Start workout' : 'Log food'} hint={hint} />}
    </View>
  );

  const top = !route ? null : route.kind === 'workout' ? (
    <WorkoutDetailScreen id={route.id} onBack={() => setRoute(null)} />
  ) : (
    <SessionScreen draft={route.draft} onDiscard={() => setRoute(null)} onFinish={(ex) => finish(route.draft, ex)} />
  );

  return (
    <UICtx.Provider value={ui}>
      <Stack base={base} top={top} onPop={() => setRoute(null)} gestureEnabled={route?.kind === 'workout'} />
      <AddFoodSheet visible={food.visible} day={food.day} edit={food.edit} template={food.template} onClose={() => setFood((f) => ({ ...f, visible: false }))} />
      <RoutineSheet
        visible={routines}
        onClose={() => setRoutines(false)}
        onStart={(r) => {
          setRoutines(false);
          ui.startSession({ routine: { id: r.id, name: r.name }, startedAt: Date.now(), exercises: r.exercises.map((name) => ({ name, sets: [] })) });
        }}
      />
    </UICtx.Provider>
  );
}

function Themed() {
  const { data } = useStore();
  const system = useColorScheme();
  const scheme = data.settings.appearance === 'system' ? (system === 'dark' ? 'dark' : 'light') : data.settings.appearance;
  const theme = useMemo(() => makeTheme(scheme), [scheme]);
  const target = useRef<ComponentRef<typeof View>>(null);
  return (
    <ThemeContext.Provider value={theme}>
      <SheetBackdrop>
        <QuickActionsHost blurTarget={target}>
          <BlurTargetView ref={target} style={{ flex: 1, backgroundColor: theme.c.bg }}>
            <Main />
          </BlurTargetView>
        </QuickActionsHost>
      </SheetBackdrop>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </ThemeContext.Provider>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StoreProvider>
          <Themed />
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const useStyles = makeStyles(({ c, shadow, type }) => ({
  root: { flex: 1, backgroundColor: c.bg },
  pane: { flex: 1 },
  hidden: { display: 'none' },
  barWrap: { position: 'absolute', left: space.lg, right: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md },
  bar: { flex: 1, flexDirection: 'row', padding: 5, borderRadius: radius.pill, backgroundColor: c.section, boxShadow: shadow.lg },
  tab: { flex: 1, minHeight: 54, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', gap: 1 },
  tabOn: { backgroundColor: c.raised, boxShadow: shadow.sm },
  tabLabel: { fontSize: 14 },
  plus: { width: 64, height: 64, borderRadius: 32, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center', boxShadow: shadow.lg },
  hint: { position: 'absolute', right: 0, bottom: 64 + space.md, backgroundColor: c.ink, borderRadius: radius.chip, paddingHorizontal: space.lg, paddingVertical: space.md, maxWidth: 260, boxShadow: shadow.lg },
  hintText: { ...type.body, color: c.onInk, fontSize: 16, fontWeight: '600' },
  hintArrow: { position: 'absolute', bottom: -7, right: 25, width: 14, height: 14, backgroundColor: c.ink, transform: [{ rotate: '45deg' }] },
}));

