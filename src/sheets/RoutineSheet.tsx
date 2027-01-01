import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { haptic, PressScale, useListMotion } from '../components/anim';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/icons';
import { Sheet } from '../components/motion';
import { Chip, PillButton } from '../components/ui';
import { matchFoods } from '../data/foods';
import { Routine } from '../lib/types';
import { useStore } from '../state/store';
import { makeStyles, radius, space, useTheme } from '../theme';

/** Pick a routine to start. Search filters by routine or exercise name; check starts it. */
export function RoutineSheet({ visible, onClose, onStart }: { visible: boolean; onClose: () => void; onStart: (r: Routine) => void }) {
  const s = useStyles();
  const { c, type } = useTheme();
  const { data } = useStore();
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const lm = useListMotion();

  useEffect(() => {
    if (visible) {
      setQuery('');
      setPicked(null);
    }
  }, [visible]);

  const q = query.trim().toLowerCase();
  const hits = q
    ? data.routines.filter((r) => matchFoods([{ name: r.name + ' ' + r.exercises.join(' ') }], q).length > 0)
    : data.routines;
  const last = (r: Routine) => data.workouts.find((w) => w.title === r.name)?.day;
  const chosen = data.routines.find((r) => r.id === picked);

  return (
    <Sheet
      visible={visible}
      title="Start workout"
      onClose={onClose}
      onConfirm={() => chosen && onStart(chosen)}
      confirmDisabled={!chosen}
      search={{ value: query, onChange: setQuery, placeholder: 'Search routines or exercises' }}
    >
      <ScrollView style={{ paddingHorizontal: space.lg }} contentContainerStyle={{ paddingBottom: space.lg }} keyboardShouldPersistTaps="handled">
        {hits.length === 0 ? (
          <EmptyState icon="search" title={`No routines match “${query.trim()}”`} body="Search by a routine name or an exercise in it, like Squat." compact>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' }}>
              {['Legs', 'Bench', 'Curl'].map((x) => (
                <Chip key={x} label={x} onPress={() => setQuery(x)} />
              ))}
            </View>
            <PillButton label="Clear search" tone="quiet" onPress={() => setQuery('')} />
          </EmptyState>
        ) : (
          hits.map((r, i) => {
            const on = r.id === picked;
            const when = last(r);
            return (
              <Animated.View key={r.id} entering={lm.entering(i)} layout={lm.layout}>
              <PressScale
                testID={`routine-${r.id}`}
                accessibilityLabel={r.name}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => {
                  haptic.tap();
                  setPicked(r.id);
                }}
                onLongPress={() => onStart(r)}
                scaleTo={0.98}
                style={[s.item, on && s.itemOn]}
              >
                <View style={[s.badge, on && { backgroundColor: c.ink }]}>
                  <Icon name="workouts" color={on ? c.onInk : c.ink} size={22} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={type.strong}>{r.name}</Text>
                  <Text style={type.small} numberOfLines={1}>
                    {r.exercises.length} exercises{when ? ` · last ${when.slice(5).replace('-', '/')}` : ''}
                  </Text>
                </View>
                <View style={[s.radio, on && { backgroundColor: c.good, borderColor: c.good }]}>{on ? <Icon name="check" color="#fff" size={16} /> : null}</View>
              </PressScale>
              </Animated.View>
            );
          })
        )}
        {chosen ? (
          <Animated.View entering={lm.entering(0)} style={{ marginTop: space.md }}>
            <PillButton testID="start-routine" label={`Start ${chosen.name}`} onPress={() => onStart(chosen)} />
          </Animated.View>
        ) : null}
      </ScrollView>
    </Sheet>
  );
}

const useStyles = makeStyles(({ c, shadow }) => ({
  item: { overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 72, paddingHorizontal: space.md, borderRadius: radius.chip + 2, backgroundColor: c.card, marginBottom: space.sm, boxShadow: shadow.sm },
  itemOn: { boxShadow: shadow.md },
  badge: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.section, alignItems: 'center', justifyContent: 'center', boxShadow: shadow.inset },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: c.ink14, alignItems: 'center', justifyContent: 'center' },
}));
