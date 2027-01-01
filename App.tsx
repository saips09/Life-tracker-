import { BlurTargetView } from 'expo-blur';
import { StatusBar } from 'expo-status-bar';
import { ComponentRef, memo, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, LayoutChangeEvent, Text, useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import Animated, { Easing, FadeIn, FadeOut, ReduceMotion, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic, PressScale, Skeleton, useMotion } from './src/components/anim';
import { Celebration, CelebrationInfo } from './src/components/Celebration';
import { Icon, IconName } from './src/components/icons';
import { OverlayHost, QuickActionsHost, SheetBackdrop, Stack, useBack } from './src/components/motion';
import { demoData } from './src/data/seed';
import { FoodTemplate } from './src/data/foods';
import { localISO } from './src/lib/dates';
import { toUnit, volumeOf } from './src/lib/nutrition';
import { Meal, Workout, WorkoutExercise } from './src/lib/types';
import { MealsScreen } from './src/screens/MealsScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { SessionScreen } from './src/screens/SessionScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { WorkoutDetailScreen } from './src/screens/WorkoutDetailScreen';
import { WorkoutsScreen } from './src/screens/WorkoutsScreen';
import { AddFoodSheet } from './src/sheets/AddFoodSheet';
import { AssistantSheet } from './src/sheets/AssistantSheet';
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
const ORDER: Record<Tab, number> = { today: 0, meals: 1, workouts: 2, profile: 3 };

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

const BAR_PAD = 5;

function TabIcon({ icon, on, color }: { icon: IconName; on: boolean; color: string }) {
  const m = useMotion();
  const sc = useSharedValue(1);
  useEffect(() => {
    if (on) sc.value = m.reduce ? 1 : withSequence(withTiming(0.82, { duration: 90 }), withSpring(1, { damping: 7, stiffness: 300, mass: 0.5 }));
  }, [on, sc, m.reduce]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return (
    <Animated.View style={a}>
      <Icon name={icon} color={color} size={22} />
    </Animated.View>
  );
}

/** Floating tab bar: a raised pill springs to the selected tab; the main action is a round + beside it. */
function TabBar({ tab, onChange, onPlus, plusLabel, hint, bottom }: { tab: Tab; onChange: (t: Tab) => void; onPlus: () => void; plusLabel: string; hint?: string; bottom: number }) {
  const s = useStyles();
  const { c } = useTheme();
  const m = useMotion();
  const [w, setW] = useState(0);
  const x = useSharedValue(0);
  const tabW = w > 0 ? (w - BAR_PAD * 2) / TABS.length : 0;

  useEffect(() => {
    if (tabW) x.value = m.spring(ORDER[tab] * tabW, { damping: 17, stiffness: 210, mass: 0.7 });
  }, [tab, tabW, x, m]);

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View style={[s.barWrap, { bottom }]} pointerEvents="box-none">
      {hint ? (
        <Animated.View key={hint} entering={FadeIn.delay(400).duration(260)} exiting={FadeOut.duration(150)} style={s.hint} pointerEvents="none" accessibilityLiveRegion="polite">
          <Text style={s.hintText}>{hint}</Text>
          <View style={s.hintArrow} />
        </Animated.View>
      ) : null}
      <View style={s.bar} accessibilityRole="tablist" onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
        {tabW > 0 && <Animated.View pointerEvents="none" style={[s.indicator, { width: tabW }, indicator]} />}
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <PressScale
              key={t.id}
              testID={`tab-${t.id}`}
              nativeID={`tab-${t.id}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={t.label}
              scaleTo={0.92}
              ripple={false}
              onPress={() => {
                if (!on) haptic.tap();
                onChange(t.id);
              }}
              style={s.tab}
            >
              <TabIcon icon={t.icon} on={on} color={on ? c.ink : c.ink50} />
              <Text style={[s.tabLabel, { color: on ? c.ink : c.ink50, fontWeight: on ? '600' : '500' }]}>{t.label}</Text>
            </PressScale>
          );
        })}
      </View>
      <PressScale testID="plus" nativeID="plus" accessibilityRole="button" accessibilityLabel={plusLabel} onPress={onPlus} scaleTo={0.9} ripple="rgba(255,255,255,0.25)" borderless style={s.plus}>
        <Icon name="plus" color={c.onInk} size={28} />
      </PressScale>
    </View>
  );
}

/** Lift Log AI's floating sparkle, stacked above + so the two never overlap. */
function AIButton({ onPress, bottom }: { onPress: () => void; bottom: number }) {
  const s = useStyles();
  const { c } = useTheme();
  const m = useMotion();
  return (
    <Animated.View
      entering={m.reduce ? FadeIn.duration(100).reduceMotion(ReduceMotion.Never) : ZoomIn.springify().damping(12).stiffness(200)}
      exiting={m.reduce ? FadeOut.duration(80).reduceMotion(ReduceMotion.Never) : ZoomOut.duration(160)}
      style={[s.aiWrap, { bottom }]}
      pointerEvents="box-none"
    >
      <PressScale testID="ai-fab" accessibilityRole="button" accessibilityLabel="Lift Log AI: describe a meal" onPress={onPress} scaleTo={0.88} ripple={c.ink14} borderless style={s.ai}>
        <Icon name="sparkle" color={c.ink} size={24} />
      </PressScale>
    </Animated.View>
  );
}

/**
 * One tab's pane. Hidden tabs stay mounted (half-typed fields survive) but are
 * display:none; the pane that becomes active fades and slides in from its side.
 */
const Pane = memo(function Pane({ active, dir, children }: { active: boolean; dir: number; children: ReactNode }) {
  const m = useMotion();
  const o = useSharedValue(active ? 1 : 0);
  const tx = useSharedValue(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!active) return;
    o.value = 0;
    tx.value = m.reduce ? 0 : dir * 18;
    o.value = withTiming(1, { duration: m.d(220), easing: Easing.out(Easing.cubic) });
    tx.value = withTiming(0, { duration: m.d(280), easing: Easing.out(Easing.cubic) });
  }, [active, dir, m, o, tx]);
  const a = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateX: tx.value }] }));
  return <Animated.View style={[{ flex: 1 }, !active && { display: 'none' }, a]}>{children}</Animated.View>;
});

/** What the app shows while saved data is read from the device. */
function LoadingSkeleton() {
  return (
    <View style={{ flex: 1, padding: space.lg, paddingTop: space.md, gap: space.lg }} accessibilityLabel="Loading" testID="skeleton">
      <Skeleton width={140} height={16} radius={8} />
      <Skeleton width={180} height={36} radius={10} />
      <Skeleton height={190} radius={radius.card} />
      <Skeleton width={90} height={14} radius={7} />
      <Skeleton height={170} radius={radius.card} />
      <Skeleton height={120} radius={radius.card} />
    </View>
  );
}

/** Personal records: a set heavier than any earlier set of the same exercise. */
export function findPRs(exercises: WorkoutExercise[], history: Workout[]): string[] {
  const best = new Map<string, number>();
  for (const w of history) for (const e of w.exercises) for (const st of e.sets) best.set(e.name, Math.max(best.get(e.name) ?? 0, st.weightLb));
  return exercises.filter((e) => best.has(e.name) && e.sets.some((st) => st.weightLb > (best.get(e.name) ?? Infinity))).map((e) => e.name);
}

function Main() {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { data, dispatch, ready } = useStore();
  const today = useToday();
  const [tab, setTab] = useState<Tab>('today');
  const prevTab = useRef<Tab>('today');
  const [mealDay, setMealDay] = useState(today);
  const [route, setRoute] = useState<Route | null>(null);
  const [food, setFood] = useState<{ visible: boolean; edit?: Meal; template?: FoodTemplate; day: string }>({ visible: false, day: today });
  const [routines, setRoutines] = useState(false);
  const [assistant, setAssistant] = useState(false);
  const [party, setParty] = useState<CelebrationInfo | null>(null);

  useEffect(() => setMealDay(today), [today]);

  const changeTab = useCallback((t: Tab) => {
    setTab((cur) => {
      prevTab.current = cur;
      return t;
    });
  }, []);

  const settings = data.settings;
  const ui: UI = useMemo(
    () => ({
      addFood: (o) => setFood({ visible: true, edit: o?.edit, template: o?.template, day: o?.day ?? today }),
      pickRoutine: () => setRoutines(true),
      startSession: (draft) => setRoute({ kind: 'session', draft }),
      openWorkout: (id) => setRoute({ kind: 'workout', id }),
      loadDemo: () => {
        haptic.success();
        dispatch({ type: 'reset', data: { ...demoData(today), settings } });
      },
      openAssistant: () => setAssistant(true),
    }),
    [today, dispatch, settings],
  );

  // Android back: leave a non-Today tab before leaving the app.
  useBack(tab !== 'today' && !route, () => changeTab('today'));

  const onPlus = () => {
    haptic.tap();
    if (tab === 'workouts') ui.pickRoutine();
    else ui.addFood({ day: tab === 'meals' ? mealDay : today });
  };
  const firstRun = ready && data.meals.length === 0 && data.workouts.length === 0;
  const hint =
    !ready
      ? undefined
      : tab === 'today' && firstRun
        ? 'Tap + to log your first meal'
        : tab === 'meals' && !data.meals.some((m) => m.day === mealDay)
          ? 'Tap + to add food'
          : tab === 'workouts' && data.workouts.length === 0
            ? 'Tap + to start a workout'
            : undefined;

  const finish = (draft: SessionDraft, exercises: SessionDraft['exercises']) => {
    if (exercises.length) {
      const volumeLb = volumeOf(exercises.flatMap((e) => e.sets));
      const minutes = Math.max(1, Math.round((Date.now() - draft.startedAt) / 60000));
      const prs = findPRs(exercises, data.workouts);
      dispatch({
        type: 'addWorkout',
        workout: { id: newId('w'), day: today, title: draft.routine.name, durationMin: minutes, volumeLb, exercises, source: 'app' },
      });
      changeTab('workouts');
      setParty({
        title: draft.routine.name,
        sets: exercises.reduce((n, e) => n + e.sets.length, 0),
        volume: `${Math.round(toUnit(volumeLb, settings.units)).toLocaleString()} ${settings.units}`,
        minutes,
        prs,
      });
    }
    setRoute(null);
  };

  const barBottom = Math.max(insets.bottom, space.md) + space.xs;
  const showAI = !route && ready && (tab === 'today' || tab === 'meals');
  const dir = ORDER[tab] >= ORDER[prevTab.current] ? 1 : -1;

  const base = (
    <View style={[s.root, { paddingTop: insets.top }]}>
      {!ready ? (
        <LoadingSkeleton />
      ) : (
        <>
          <Pane active={tab === 'today'} dir={dir}><TodayScreen today={today} /></Pane>
          <Pane active={tab === 'meals'} dir={dir}><MealsScreen today={today} day={mealDay} setDay={setMealDay} /></Pane>
          <Pane active={tab === 'workouts'} dir={dir}><WorkoutsScreen today={today} /></Pane>
          <Pane active={tab === 'profile'} dir={dir}><ProfileScreen /></Pane>
        </>
      )}
      {showAI && <AIButton onPress={ui.openAssistant} bottom={barBottom + 64 + space.md} />}
      {!route && <TabBar tab={tab} onChange={changeTab} onPlus={onPlus} plusLabel={tab === 'workouts' ? 'Start workout' : 'Log food'} hint={hint} bottom={barBottom} />}
    </View>
  );

  const top = !route ? null : route.kind === 'workout' ? (
    <WorkoutDetailScreen id={route.id} onBack={() => setRoute(null)} />
  ) : (
    <SessionScreen draft={route.draft} onDiscard={() => setRoute(null)} onFinish={(ex) => finish(route.draft, ex)} />
  );

  return (
    <UICtx.Provider value={ui}>
      <Stack base={base} top={top} onPop={() => setRoute(null)} onBack={route?.kind === 'workout' ? () => setRoute(null) : undefined} gestureEnabled={route?.kind === 'workout'} />
      <AddFoodSheet visible={food.visible} day={food.day} edit={food.edit} template={food.template} onClose={() => setFood((f) => ({ ...f, visible: false }))} />
      <AssistantSheet visible={assistant} day={tab === 'meals' ? mealDay : today} onClose={() => setAssistant(false)} />
      <RoutineSheet
        visible={routines}
        onClose={() => setRoutines(false)}
        onStart={(r) => {
          setRoutines(false);
          haptic.add();
          ui.startSession({ routine: { id: r.id, name: r.name }, startedAt: Date.now(), exercises: r.exercises.map((name) => ({ name, sets: [] })) });
        }}
      />
      {party && <Celebration info={party} onDone={() => setParty(null)} />}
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
      <OverlayHost>
        <SheetBackdrop>
          <QuickActionsHost blurTarget={target}>
            <BlurTargetView ref={target} style={{ flex: 1, backgroundColor: theme.c.bg }}>
              <Main />
            </BlurTargetView>
          </QuickActionsHost>
        </SheetBackdrop>
      </OverlayHost>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </ThemeContext.Provider>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
        <SafeAreaProvider>
          <StoreProvider>
            <Themed />
          </StoreProvider>
        </SafeAreaProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const useStyles = makeStyles(({ c, shadow, type }) => ({
  root: { flex: 1, backgroundColor: c.bg },
  barWrap: { position: 'absolute', left: space.lg, right: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md },
  bar: { flex: 1, flexDirection: 'row', padding: BAR_PAD, borderRadius: radius.pill, backgroundColor: c.section, boxShadow: shadow.lg },
  indicator: { position: 'absolute', top: BAR_PAD, bottom: BAR_PAD, left: BAR_PAD, borderRadius: radius.pill, backgroundColor: c.raised, boxShadow: shadow.sm },
  tab: { flex: 1, minHeight: 54, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', gap: 1 },
  tabLabel: { fontSize: 14, lineHeight: 18, includeFontPadding: false },
  plus: { width: 64, height: 64, borderRadius: 32, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center', boxShadow: shadow.lg },
  aiWrap: { position: 'absolute', right: space.lg + 4 },
  ai: { width: 56, height: 56, borderRadius: 28, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center', boxShadow: shadow.lg },
  hint: { position: 'absolute', right: 64 + space.md, bottom: 64 + space.sm, backgroundColor: c.ink, borderRadius: radius.chip, paddingHorizontal: space.lg, paddingVertical: space.md, maxWidth: 230, boxShadow: shadow.lg },
  hintText: { ...type.body, color: c.onInk, fontSize: 16, lineHeight: 21, fontWeight: '600' },
  hintArrow: { position: 'absolute', bottom: -6, right: -6, width: 14, height: 14, backgroundColor: c.ink, transform: [{ rotate: '45deg' }] },
}));

