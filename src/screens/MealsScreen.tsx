import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { haptic, useListMotion } from '../components/anim';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/icons';
import { ActionRow } from '../components/motion';
import { BAR_SPACE_AI, Screen } from '../components/Screen';
import { Card, Chip, Hairline, IconButton, Progress, Section } from '../components/ui';
import { FoodTemplate } from '../data/foods';
import { addDays, longDate } from '../lib/dates';
import { healthOf, totals } from '../lib/nutrition';
import { Meal, SLOTS } from '../lib/types';
import { slotIcon } from '../sheets/AddFoodSheet';
import { healthColor, healthLabel } from '../sheets/health';
import { newId, useStore } from '../state/store';
import { useUI } from '../state/ui';
import { space, useTheme } from '../theme';

export function MealsScreen({ today, day, setDay }: { today: string; day: string; setDay: (d: string) => void }) {
  const { data, dispatch } = useStore();
  const ui = useUI();
  const { c, type } = useTheme();
  const lm = useListMotion();

  const meals = data.meals.filter((m) => m.day === day);
  const t = totals(meals);

  const recent = useMemo(() => {
    const seen = new Set<string>();
    const out: FoodTemplate[] = [];
    [...data.meals]
      .sort((a, b) => (a.loggedAt < b.loggedAt ? 1 : -1))
      .forEach((m) => {
        const k = m.name.toLowerCase();
        if (seen.has(k) || out.length >= 8) return;
        seen.add(k);
        out.push({ name: m.name, kcal: m.kcal, protein: m.proteinGrams, carbs: m.carbsGrams, fat: m.fatGrams });
      });
    return out;
  }, [data.meals]);

  const duplicate = (m: Meal) => {
    haptic.add();
    dispatch({ type: 'addMeal', meal: { ...m, id: newId('meal'), day: today, loggedAt: new Date().toISOString() } });
  };

  const remove = (m: Meal) => {
    haptic.warn();
    dispatch({ type: 'deleteMeal', id: m.id });
  };

  const caption = day === today ? 'Today' : day === addDays(today, -1) ? 'Yesterday' : longDate(day);

  return (
    <Screen
      caption={caption}
      title={`${t.kcal.toLocaleString()} kcal`}
      count={{ value: t.kcal, suffix: ' kcal' }}
      bottom={BAR_SPACE_AI}
      right={
        <View style={{ flexDirection: 'row', gap: space.sm, paddingBottom: 4 }}>
          <IconButton icon="back" label="Previous day" tone="raised" onPress={() => { haptic.tap(); setDay(addDays(day, -1)); }} />
          <IconButton icon="chevron" label="Next day" tone="raised" disabled={day >= today} onPress={() => { haptic.tap(); setDay(addDays(day, 1)); }} />
        </View>
      }
    >
      <Section>
        <Progress key={day} value={t.kcal} max={data.settings.calorieTarget} over={t.kcal > data.settings.calorieTarget} />
        <Text style={[type.caption, { marginTop: space.sm }]}>
          {Math.max(0, data.settings.calorieTarget - t.kcal).toLocaleString()} left · P {Math.round(t.protein)} · C {Math.round(t.carbs)} · F {Math.round(t.fat)} g
        </Text>
      </Section>

      {recent.length > 0 && (
        <Section label="Quick add">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg, paddingVertical: 6 }}>
            {recent.map((f) => (
              <Chip key={f.name} label={`${f.name} · ${f.kcal}`} icon="plus" onPress={() => { haptic.tap(); ui.addFood({ template: f, day }); }} />
            ))}
          </ScrollView>
        </Section>
      )}

      {meals.length === 0 ? (
        <EmptyState
          icon="meals"
          title={day === today ? 'Nothing logged yet today' : 'Nothing logged this day'}
          body="Tap + to search the food library or add your own. Your recent foods show up here for one-tap logging."
        />
      ) : (
        SLOTS.map((slot, si) => {
          const list = meals.filter((m) => m.slot === slot);
          if (!list.length) return null;
          return (
            <Animated.View key={`${day}-${slot}`} entering={lm.entering(si)} layout={lm.layout}>
            <Section
              key={slot}
              label={slot}
              right={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Icon name={slotIcon[slot]} color={c.ink50} size={18} />
                  <Text style={type.small}>{totals(list).kcal.toLocaleString()} kcal</Text>
                </View>
              }
            >
              <Card style={{ padding: 0, overflow: 'hidden' }}>
                {list.map((m, i) => {
                  const h = healthOf(m);
                  const content = (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
                      <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: healthColor(c)[h] }} />
                      <View style={{ flex: 1 }}>
                        <Text style={type.body} numberOfLines={1}>{m.name}</Text>
                        <Text style={type.small}>
                          {healthLabel[h]} · P {m.proteinGrams} · C {m.carbsGrams} · F {m.fatGrams} g
                        </Text>
                      </View>
                      <Text style={[type.strong, { fontVariant: ['tabular-nums'] }]}>{m.kcal}</Text>
                    </View>
                  );
                  return (
                    <Animated.View key={m.id} entering={lm.entering(si + i)} exiting={lm.exiting} layout={lm.layout}>
                      {i > 0 && <View style={{ marginHorizontal: space.lg }}><Hairline /></View>}
                      <ActionRow
                        testID={`meal-${m.id}`}
                        label={`${m.name}, ${m.kcal} kcal`}
                        content={content}
                        onPress={() => ui.addFood({ edit: m })}
                        onDelete={() => remove(m)}
                        actions={[
                          { label: 'Edit', icon: 'edit', onPress: () => ui.addFood({ edit: m }) },
                          { label: day === today ? 'Duplicate' : 'Log again today', icon: 'copy', onPress: () => duplicate(m) },
                          { label: 'Delete', icon: 'trash', destructive: true, onPress: () => remove(m) },
                        ]}
                      />
                    </Animated.View>
                  );
                })}
              </Card>
            </Section>
            </Animated.View>
          );
        })
      )}
      {meals.length > 0 && <Text style={[type.small, { textAlign: 'center' }]}>Swipe a food left to delete · long-press for more</Text>}
    </Screen>
  );
}
