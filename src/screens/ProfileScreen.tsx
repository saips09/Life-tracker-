import { useEffect, useState } from 'react';
import { Alert, Platform, Text, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Card, Field, PillButton, Row, Section, Segmented } from '../components/ui';
import { fetchHevyWorkouts } from '../lib/hevy';
import { getHevyKey, setHevyKey } from '../lib/storage';
import { Appearance, Settings, Units } from '../lib/types';
import { emptyData } from '../data/seed';
import { useStore } from '../state/store';
import { useUI } from '../state/ui';
import { space, useTheme } from '../theme';
import { APP_VERSION } from '../version';

function NumberSetting({ label, suffix, value, onSave, min, max }: { label: string; suffix: string; value: number; onSave: (n: number) => void; min: number; max: number }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = () => {
    const n = Math.round(Number(text));
    if (Number.isFinite(n) && n >= min && n <= max) onSave(n);
    else setText(String(value));
  };
  return <Field label={label} suffix={suffix} value={text} onChangeText={setText} onEndEditing={commit} onBlur={commit} keyboardType="numeric" />;
}

const confirm = (title: string, body: string, yes: () => void) => {
  if (Platform.OS === 'web') return yes();
  Alert.alert(title, body, [{ text: 'Cancel', style: 'cancel' }, { text: 'OK', style: 'destructive', onPress: yes }]);
};

export function ProfileScreen() {
  const { data, dispatch } = useStore();
  const ui = useUI();
  const { c, type } = useTheme();
  const s = data.settings;
  const set = (patch: Partial<Settings>) => dispatch({ type: 'settings', patch });

  const [hasKey, setHasKey] = useState(false);
  const [keyText, setKeyText] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getHevyKey().then((k) => setHasKey(!!k));
  }, []);

  const saveKey = async () => {
    const k = keyText.trim();
    if (!k) return;
    setBusy(true);
    setStatus('Checking the key with Hevy…');
    try {
      const got = await fetchHevyWorkouts(k, 1);
      await setHevyKey(k);
      setHasKey(true);
      setKeyText('');
      dispatch({ type: 'importWorkouts', workouts: got });
      setStatus(`Key saved. Imported ${got.length} recent workouts.`);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Could not reach Hevy.');
    } finally {
      setBusy(false);
    }
  };

  const removeKey = async () => {
    await setHevyKey(null);
    setHasKey(false);
    setStatus('Hevy key removed from this device.');
  };

  const demoCount = data.meals.filter((m) => m.id.startsWith('demo-')).length + data.workouts.filter((w) => w.source === 'demo').length;

  return (
    <Screen caption="Profile" title="Settings">
      <Section label="Appearance">
        <Segmented<Appearance> options={['system', 'light', 'dark']} value={s.appearance} onChange={(appearance) => set({ appearance })} icons={{ system: 'system', light: 'sun', dark: 'moon' }} labels={{ system: 'System', light: 'Light', dark: 'Dark' }} />
      </Section>

      <Section label="Units">
        <Segmented<Units> options={['lb', 'kg']} value={s.units} onChange={(units) => set({ units })} icons={{ lb: 'scale', kg: 'scale' }} labels={{ lb: 'Pounds', kg: 'Kilograms' }} />
      </Section>

      <Section label="Daily targets">
        <Card>
          <Row>
            <NumberSetting label="Calories" suffix="kcal" value={s.calorieTarget} min={800} max={6000} onSave={(calorieTarget) => set({ calorieTarget })} />
            <NumberSetting label="Protein" suffix="g" value={s.proteinTarget} min={0} max={400} onSave={(proteinTarget) => set({ proteinTarget })} />
          </Row>
          <NumberSetting label="Resting burn" suffix="kcal" value={s.restingKcal} min={800} max={5000} onSave={(restingKcal) => set({ restingKcal })} />
          <Text style={type.small}>Burned = resting burn + about 5 kcal per minute of lifting.</Text>
        </Card>
      </Section>

      <Section label="Hevy import">
        <Card>
          <Text style={[type.caption, { marginBottom: space.lg, lineHeight: 21 }]}>
            {hasKey
              ? 'Connected. Pull down on Workouts to import your latest sessions.'
              : 'Optional. Paste your own key from Hevy (Pro → Settings → Developer). It stays in this device’s secure storage and is only sent to api.hevyapp.com.'}
          </Text>
          {!hasKey && (
            <Field label="API key" value={keyText} onChangeText={setKeyText} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder="xxxxxxxx-xxxx-xxxx-xxxx" />
          )}
          {status ? <Text style={[type.caption, { marginBottom: space.md, color: c.ink }]}>{status}</Text> : null}
          {hasKey ? (
            <PillButton label="Remove key" tone="quiet" icon="trash" onPress={removeKey} />
          ) : (
            <PillButton label={busy ? 'Checking…' : 'Save key'} icon="key" onPress={saveKey} disabled={busy || !keyText.trim()} />
          )}
        </Card>
      </Section>

      <Section label="Data">
        <Text style={[type.caption, { marginBottom: space.md, marginHorizontal: space.xs }]}>
          Everything is stored on this device. {demoCount > 0 ? `${demoCount} demo entries are showing.` : ''}
        </Text>
        <View style={{ gap: space.sm }}>
          {demoCount > 0 ? (
            <PillButton label="Clear demo data" onPress={() => confirm('Clear demo data?', 'Your own entries stay.', () => dispatch({ type: 'clearDemo' }))} />
          ) : (
            <PillButton label="Load demo data" icon="bolt" onPress={ui.loadDemo} />
          )}
          <PillButton label="Erase everything" tone="danger" icon="trash" onPress={() => confirm('Erase everything?', 'All meals and workouts on this device are deleted.', () => dispatch({ type: 'reset', data: { ...emptyData(), settings: s } }))} />
        </View>
      </Section>

      <Text style={[type.small, { textAlign: 'center' }]}>Lift Log {APP_VERSION} · by Sai Pasunooti</Text>
    </Screen>
  );
}
