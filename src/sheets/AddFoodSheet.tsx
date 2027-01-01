import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { haptic, PressScale, useListMotion } from '../components/anim';
import { EmptyState } from '../components/EmptyState';
import { Icon, IconName } from '../components/icons';
import { Sheet } from '../components/motion';
import { Chip, Field, PillButton, Row, Segmented } from '../components/ui';
import { LIBRARY } from '../data/foodLibrary';
import { FoodTemplate, FOODS, matchFoods, SEARCH_SUGGESTIONS } from '../data/foods';
import { healthOf } from '../lib/nutrition';
import { Meal, Slot, SLOTS } from '../lib/types';
import { newId, useStore } from '../state/store';
import { makeStyles, radius, space, TAP, useTheme } from '../theme';
import { healthColor } from './health';

export const slotIcon: Record<Slot, IconName> = { Breakfast: 'breakfast', Lunch: 'lunch', Dinner: 'dinner', Snack: 'snack' };

/** The curated starter foods first, then the rest of Lift Log AI's library (about 300). */
const ALL_FOODS: FoodTemplate[] = [
  ...FOODS,
  ...LIBRARY.filter((f) => !FOODS.some((x) => x.name.toLowerCase() === f.name.toLowerCase())).map((f) => ({
    name: f.amount === 1 && (f.unit === 'piece' || f.unit === 'serving') ? f.name : `${f.name} (${f.amount} ${f.unit})`,
    kcal: f.kcal,
    protein: f.protein,
    carbs: f.carbs,
    fat: f.fat,
    slot: f.slot,
  })),
];

export const slotForNow = (): Slot => {
  const h = new Date().getHours();
  return h < 11 ? 'Breakfast' : h < 15 ? 'Lunch' : h < 18 ? 'Snack' : 'Dinner';
};

const num = (s: string) => {
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : NaN;
};

interface Props {
  visible: boolean;
  onClose: () => void;
  day: string;
  edit?: Meal;
  template?: FoodTemplate;
}

/**
 * Add food in two steps inside one sheet: search the library (recent foods first),
 * then confirm the serving and slot. Editing a logged meal opens straight on step two.
 */
export function AddFoodSheet({ visible, onClose, day, edit, template }: Props) {
  const s = useStyles();
  const { c, type } = useTheme();
  const { data, dispatch } = useStore();
  const [query, setQuery] = useState('');
  const [step, setStep] = useState<'pick' | 'edit'>('pick');
  const [picked, setPicked] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slot, setSlot] = useState<Slot>(slotForNow());
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [error, setError] = useState('');
  const lm = useListMotion();

  const fill = (f: FoodTemplate) => {
    setName(f.name);
    setKcal(String(f.kcal));
    setProtein(String(f.protein));
    setCarbs(String(f.carbs));
    setFat(String(f.fat));
    if (f.slot && !edit) setSlot(f.slot);
    setError('');
  };

  useEffect(() => {
    if (!visible) return;
    setQuery('');
    setPicked(null);
    setError('');
    if (edit) {
      fill({ name: edit.name, kcal: edit.kcal, protein: edit.proteinGrams, carbs: edit.carbsGrams, fat: edit.fatGrams });
      setSlot(edit.slot);
      setStep('edit');
    } else if (template) {
      fill(template);
      setSlot(slotForNow());
      setStep('edit');
    } else {
      setSlot(slotForNow());
      setStep('pick');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const recent = useMemo(() => {
    const seen = new Set<string>();
    const out: FoodTemplate[] = [];
    [...data.meals]
      .sort((a, b) => (a.loggedAt < b.loggedAt ? 1 : -1))
      .forEach((m) => {
        const k = m.name.toLowerCase();
        if (seen.has(k) || out.length >= 6) return;
        seen.add(k);
        out.push({ name: m.name, kcal: m.kcal, protein: m.proteinGrams, carbs: m.carbsGrams, fat: m.fatGrams, slot: m.slot });
      });
    return out;
  }, [data.meals]);

  const recentHits = matchFoods(recent, query);
  const libHits = useMemo(() => {
    const pool = (query.trim() ? ALL_FOODS : FOODS).filter((f) => !recent.some((r) => r.name.toLowerCase() === f.name.toLowerCase()));
    return matchFoods(pool, query).slice(0, 40);
  }, [query, recent]);
  const noResults = query.trim() !== '' && recentHits.length + libHits.length === 0;

  const choose = (f: FoodTemplate) => {
    haptic.tap();
    setPicked(f.name);
    fill(f);
    setStep('edit');
  };

  const custom = () => {
    fill({ name: query.trim(), kcal: 0, protein: 0, carbs: 0, fat: 0 });
    setKcal('');
    setProtein('');
    setCarbs('');
    setFat('');
    setStep('edit');
  };

  const save = () => {
    const k = num(kcal);
    const [p, cb, f] = [protein, carbs, fat].map((v) => num(v || '0'));
    if (!name.trim()) return setError('Add a name for the food.');
    if (!(k >= 0 && k <= 5000)) return setError('Calories should be between 0 and 5,000.');
    if ([p, cb, f].some((v) => !(v >= 0 && v <= 500))) return setError('Macros should be between 0 and 500 g.');
    const meal: Meal = {
      id: edit?.id ?? newId('meal'),
      day: edit?.day ?? day,
      loggedAt: edit?.loggedAt ?? new Date().toISOString(),
      name: name.trim(),
      slot,
      kcal: Math.round(k),
      proteinGrams: p,
      carbsGrams: cb,
      fatGrams: f,
    };
    haptic.add();
    dispatch(edit ? { type: 'updateMeal', meal } : { type: 'addMeal', meal });
    onClose();
  };

  const row = (f: FoodTemplate, i: number) => {
    const on = picked === f.name;
    const h = healthOf({ name: f.name, kcal: f.kcal, proteinGrams: f.protein, carbsGrams: f.carbs, fatGrams: f.fat });
    return (
      <Animated.View key={f.name} entering={lm.entering(i)} layout={lm.layout}>
      <PressScale accessibilityRole="button" accessibilityLabel={`${f.name}, ${f.kcal} kcal`} accessibilityState={{ selected: on }} onPress={() => choose(f)} scaleTo={0.98} style={[s.item, on && s.itemOn]}>
        <View style={[s.dot, { backgroundColor: healthColor(c)[h] }]} />
        <View style={{ flex: 1 }}>
          <Text style={type.body} numberOfLines={1}>{f.name}</Text>
          <Text style={type.small}>
            {f.kcal} kcal · P {f.protein} · C {f.carbs} · F {f.fat}
          </Text>
        </View>
        {on ? <Icon name="check" color={c.good} size={22} /> : <Icon name="plus" color={c.ink50} size={20} />}
      </PressScale>
      </Animated.View>
    );
  };

  const isEdit = step === 'edit';
  return (
    <Sheet
      visible={visible}
      title={edit ? 'Edit food' : 'Add food'}
      onClose={onClose}
      onConfirm={isEdit ? save : undefined}
      confirmDisabled={isEdit && !kcal}
      leading={isEdit && !edit && !template ? { icon: 'back', label: 'Back to search', onPress: () => setStep('pick') } : undefined}
      search={isEdit ? undefined : { value: query, onChange: setQuery, placeholder: 'Search foods', testID: 'food-search' }}
      testID="add-food-sheet"
    >
      {!isEdit ? (
        <ScrollView style={s.body} contentContainerStyle={{ paddingBottom: space.lg }} keyboardShouldPersistTaps="handled">
          {noResults ? (
            <EmptyState icon="search" title={`No meals match “${query.trim()}”`} body="Try a shorter word, pick a suggestion, or add it as your own food." compact>
              <View style={s.suggestions}>
                {SEARCH_SUGGESTIONS.map((x) => (
                  <Chip key={x} label={x} onPress={() => setQuery(x)} />
                ))}
              </View>
              <View style={{ alignSelf: 'stretch' }}>
                <PillButton label={`Create “${query.trim()}”`} icon="plus" onPress={custom} />
              </View>
              <PillButton label="Clear search" tone="quiet" onPress={() => setQuery('')} />
            </EmptyState>
          ) : (
            <>
              {query.trim() !== '' && (
                <PressScale accessibilityRole="button" onPress={custom} scaleTo={0.98} style={s.item}>
                  <Icon name="edit" color={c.ink} size={20} />
                  <Text style={[type.body, { flex: 1 }]}>Create “{query.trim()}”</Text>
                </PressScale>
              )}
              {recentHits.length > 0 && <Text style={[type.section, s.group]}>Recent</Text>}
              {recentHits.map((f, i) => row(f, i))}
              {libHits.length > 0 && <Text style={[type.section, s.group]}>Foods</Text>}
              {libHits.map((f, i) => row(f, recentHits.length + i))}
            </>
          )}
        </ScrollView>
      ) : (
        <ScrollView style={s.body} contentContainerStyle={{ paddingBottom: space.lg }} keyboardShouldPersistTaps="handled">
          <Field label="Food" value={name} onChangeText={setName} placeholder="e.g. Chicken rice bowl" />
          <Text style={[type.small, { marginBottom: 6 }]}>Meal</Text>
          <Segmented options={SLOTS} value={slot} onChange={setSlot} icons={slotIcon} />
          <Row style={{ marginTop: space.lg }}>
            <Field label="Calories" suffix="kcal" value={kcal} onChangeText={setKcal} keyboardType="numeric" placeholder="0" />
            <Field label="Protein" suffix="g" value={protein} onChangeText={setProtein} keyboardType="numeric" placeholder="0" />
          </Row>
          <Row>
            <Field label="Carbs" suffix="g" value={carbs} onChangeText={setCarbs} keyboardType="numeric" placeholder="0" />
            <Field label="Fat" suffix="g" value={fat} onChangeText={setFat} keyboardType="numeric" placeholder="0" />
          </Row>
          {error ? <Text style={[type.caption, { color: c.bad, marginBottom: space.md }]}>{error}</Text> : null}
          <PillButton testID="food-save" label={edit ? 'Save changes' : `Add to ${slot}`} onPress={save} disabled={!kcal} />
        </ScrollView>
      )}
    </Sheet>
  );
}

const useStyles = makeStyles(({ c, shadow }) => ({
  body: { paddingHorizontal: space.lg },
  group: { marginTop: space.lg, marginBottom: space.sm, marginLeft: space.xs },
  item: { overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, paddingHorizontal: space.md, borderRadius: radius.chip, backgroundColor: c.card, marginBottom: space.sm, boxShadow: shadow.sm },
  itemOn: { boxShadow: shadow.md },
  dot: { width: 12, height: 12, borderRadius: 6 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center', marginBottom: space.sm },
  tap: { minHeight: TAP },
}));
