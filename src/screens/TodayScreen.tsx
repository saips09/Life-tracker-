import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { CalorieBars, Legend, MacroRing } from '../components/charts';
import { EmptyState } from '../components/EmptyState';
import { CountUp } from '../components/anim';
import { BAR_SPACE_AI, Rise, Screen } from '../components/Screen';
import { StreakBar } from '../components/StreakBar';
import { Card, PillButton, Progress, Section, Stat } from '../components/ui';
import { addDays, dayOfWeek, LETTERS, longDate, mondayOf } from '../lib/dates';
import { burned, totals } from '../lib/nutrition';
import { currentStreak, everyDay, weekdaysOnly, weeksFor } from '../lib/streaks';
import { useStore } from '../state/store';
import { useUI } from '../state/ui';
import { space, useTheme } from '../theme';

export function TodayScreen({ today }: { today: string }) {
  const { data } = useStore();
  const ui = useUI();
  const { c, type } = useTheme();
  const [chartW, setChartW] = useState(0);
  const { settings } = data;

  const todays = data.meals.filter((m) => m.day === today);
  const t = totals(todays);
  const burn = burned(today, data.workouts, settings);
  const net = t.kcal - burn.total;
  const left = settings.calorieTarget - t.kcal;

  const week = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const day = addDays(today, i - 6);
        return { day, label: LETTERS[dayOfWeek(day)], kcal: totals(data.meals.filter((m) => m.day === day)).kcal, isToday: day === today };
      }),
    [data.meals, today],
  );

  const liftDays = useMemo(() => new Set(data.workouts.map((w) => w.day)), [data.workouts]);
  const logDays = useMemo(() => new Set(data.meals.map((m) => m.day)), [data.meals]);
  const start = mondayOf(addDays(today, -21));
  const end = addDays(mondayOf(today), 6);
  const liftStreak = currentStreak(today, start, liftDays, weekdaysOnly);
  const logStreak = currentStreak(today, start, logDays, everyDay);

  if (data.meals.length === 0 && data.workouts.length === 0) {
    return (
      <Screen caption={longDate(today)} title="Today" bottom={BAR_SPACE_AI}>
        <EmptyState
          icon="sparkle"
          title="Your day starts here"
          body="Log what you eat and the sets you lift. Lift Log turns them into calories in and out, macros and two streaks."
        >
          <View style={{ alignSelf: 'stretch', marginTop: space.md }}>
            <PillButton testID="demo" label="Explore with demo data" tone="quiet" icon="bolt" onPress={ui.loadDemo} />
          </View>
        </EmptyState>
      </Screen>
    );
  }

  return (
    <Screen caption={longDate(today)} title="Today" bottom={BAR_SPACE_AI}>
      <Rise i={0}>
      <Section>
        <Card primary>
          <Text style={type.section}>Net calories</Text>
          <CountUp testID="net-kcal" value={net} sign style={[type.number, { fontSize: 44, lineHeight: 52, marginTop: space.xs, color: net <= 0 ? c.good : c.ink }]} />
          <View style={{ flexDirection: 'row', marginTop: space.lg, marginBottom: space.lg }}>
            <Stat label="Eaten" value={t.kcal.toLocaleString()} />
            <Stat label="Burned" value={burn.total.toLocaleString()} />
            <Stat label="Target" value={settings.calorieTarget.toLocaleString()} />
          </View>
          <Progress value={t.kcal} max={settings.calorieTarget} over={left < 0} delay={150} />
          <Text style={[type.caption, { marginTop: space.sm }]}>
            {left >= 0 ? `${left.toLocaleString()} kcal left` : `${(-left).toLocaleString()} kcal over target`}
            {burn.active ? ` · ${burn.active} burned lifting` : ''}
          </Text>
        </Card>
      </Section>
      </Rise>

      <Rise i={1}>
      <Section label="Macros">
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <MacroRing protein={t.protein} carbs={t.carbs} fat={t.fat} kcal={t.kcal} />
            <View style={{ flex: 1, gap: 2 }}>
              <Legend color={c.series[1]} label="Protein" value={`${Math.round(t.protein)} g`} />
              <Legend color={c.series[0]} label="Carbs" value={`${Math.round(t.carbs)} g`} />
              <Legend color={c.series[2]} label="Fat" value={`${Math.round(t.fat)} g`} />
            </View>
          </View>
          <View style={{ marginTop: space.lg }}>
            <Text style={[type.small, { marginBottom: 6 }]}>
              Protein {Math.round(t.protein)} of {settings.proteinTarget} g
            </Text>
            <Progress value={t.protein} max={settings.proteinTarget} color={c.good} delay={300} />
          </View>
        </Card>
      </Section>
      </Rise>

      <Rise i={2}>
      <Section label="Last 7 days">
        <Card>
          <View onLayout={(e) => setChartW(e.nativeEvent.layout.width)}>
            {chartW > 0 && <CalorieBars days={week} target={settings.calorieTarget} width={chartW} />}
          </View>
        </Card>
      </Section>
      </Rise>

      <Rise i={3}>
      <Section label="Lifting streak" right={<Text style={type.strong}>{liftStreak} {liftStreak === 1 ? 'weekday' : 'weekdays'}</Text>}>
        <Card>
          {weeksFor(start, end, weekdaysOnly, liftDays, today).map((w, i) => (
            <StreakBar key={w.title} title={w.title} days={w.days} slots={5} row={i} />
          ))}
        </Card>
      </Section>

      <Section label="Logging streak" right={<Text style={type.strong}>{logStreak} {logStreak === 1 ? 'day' : 'days'}</Text>}>
        <Card>
          {weeksFor(start, end, everyDay, logDays, today).map((w, i) => (
            <StreakBar key={w.title} title={w.title} days={w.days} row={i} />
          ))}
        </Card>
      </Section>
      </Rise>
    </Screen>
  );
}
