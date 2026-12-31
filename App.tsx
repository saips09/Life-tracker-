import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card } from './src/components/Card';
import { StreakBar } from './src/components/StreakBar';
import { seedMeals, seedWorkouts } from './src/data/seed';
import { colors, space, type } from './src/theme';

// Today screen: a starting point in the Hark-inspired style. Replace seed data as you work the checklist.
const TODAY = '2026-12-30';

export default function App() {
  const meals = seedMeals.filter((m) => m.day === TODAY);
  const kcal = meals.reduce((s, m) => s + m.kcal, 0);
  const lastLift = seedWorkouts[0];

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={type.caption}>Wednesday, Dec 30</Text>
        <Text style={[type.title, { marginBottom: space.xl }]}>Today</Text>

        <Card label="Calories">
          <Text style={type.number}>{kcal.toLocaleString()} kcal</Text>
          <Text style={type.caption}>{meals.length} foods logged</Text>
        </Card>

        <Card label="Last lift">
          <Text style={type.body}>{lastLift.title}</Text>
          <Text style={type.caption}>
            {lastLift.volumeLb.toLocaleString()} lb · {lastLift.durationMin} min
          </Text>
        </Card>

        <Card label="Lifting streak · warm-up week">
          <StreakBar
            title="Dec 28 – Jan 1"
            days={[
              { day: '2026-12-28', letter: 'M', state: 'hit' },
              { day: '2026-12-29', letter: 'T', state: 'hit' },
              { day: '2026-12-30', letter: 'W', state: 'today' },
              { day: '2026-12-31', letter: 'T', state: 'upcoming' },
              { day: '2027-01-01', letter: 'F', state: 'upcoming' },
            ]}
          />
        </Card>
        <View style={{ height: space.xxl }} />
      </ScrollView>
      <StatusBar style="dark" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg },
});
