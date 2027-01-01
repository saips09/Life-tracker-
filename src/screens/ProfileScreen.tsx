import { useEffect, useState } from 'react';
import { Alert, Platform, Text, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Card, Field, PillButton, Row, Section, Segmented } from '../components/ui';
import { fetchHevyWorkouts } from '../lib/hevy';
import { AIProvider, DEFAULT_MODEL, estimate } from '../lib/ai';
import { getAIKey, getHevyKey, setAIKey, setHevyKey } from '../lib/storage';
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
  return <Field label={label} suffix={suffix} value={text} onChangeText={setText} onEndEditing={commit} keyboardType="numeric" />;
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

  /* Lift Log AI: the user's own OpenAI or Gemini key, kept in secure storage. */
  const [aiChoice, setAiChoice] = useState<'off' | AIProvider>(s.aiProvider ?? 'off');
  const [aiHasKey, setAiHasKey] = useState(false);
  const [aiKeyText, setAiKeyText] = useState('');
  const [aiModel, setAiModel] = useState(s.aiModel ?? '');
  const [aiStatus, setAiStatus] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  useEffect(() => {
    getAIKey().then((k) => setAiHasKey(!!k));
  }, []);
  const providerName = (p: AIProvider) => (p === 'openai' ? 'OpenAI' : 'Google Gemini');
  const saveAI = async () => {
    if (aiChoice === 'off') return;
    const key = aiKeyText.trim();
    if (!key) return;
    setAiBusy(true);
    setAiStatus(`Checking the key with ${providerName(aiChoice)}…`);
    const r = await estimate('1 apple', { ai: { provider: aiChoice, key, model: aiModel } });
    setAiBusy(false);
    if (r.source !== aiChoice) return setAiStatus(r.note ?? 'That key did not work.');
    await setAIKey(key);
    setAiHasKey(true);
    setAiKeyText('');
    set({ aiProvider: aiChoice, aiModel: aiModel.trim() || undefined });
    setAiStatus(`Connected. Lift Log AI now asks ${providerName(aiChoice)} first.`);
  };
  const removeAI = async () => {
    await setAIKey(null);
    setAiHasKey(false);
    setAiChoice('off');
    set({ aiProvider: undefined, aiModel: undefined });
    setAiStatus('AI key removed. Lift Log AI works offline.');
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

      <Section label="Lift Log AI">
        <Card>
          <Text style={[type.caption, { marginBottom: space.lg }]}>
            {aiHasKey && s.aiProvider
              ? `Using your ${providerName(s.aiProvider)} key (${s.aiModel || DEFAULT_MODEL[s.aiProvider]}). If it fails or you are offline, the built-in estimate takes over.`
              : 'Works offline with a 300-food library. For smarter estimates, paste your own OpenAI or Google Gemini API key. It stays in this device’s secure storage and is only sent to that provider.'}
          </Text>
          {aiHasKey ? (
            <PillButton label="Remove AI key" tone="quiet" icon="trash" onPress={removeAI} />
          ) : (
            <>
              <Segmented<'off' | AIProvider> options={['off', 'openai', 'gemini']} value={aiChoice} onChange={setAiChoice} labels={{ off: 'Offline', openai: 'OpenAI', gemini: 'Gemini' }} />
              {aiChoice !== 'off' && (
                <View style={{ marginTop: space.lg }}>
                  <Field label={`${providerName(aiChoice)} API key`} value={aiKeyText} onChangeText={setAiKeyText} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder={aiChoice === 'openai' ? 'sk-…' : 'AIza…'} />
                  <Field label="Model (optional)" value={aiModel} onChangeText={setAiModel} autoCapitalize="none" autoCorrect={false} placeholder={DEFAULT_MODEL[aiChoice]} />
                  <PillButton label={aiBusy ? 'Checking…' : 'Save key'} icon="key" onPress={saveAI} disabled={aiBusy || !aiKeyText.trim()} />
                </View>
              )}
            </>
          )}
          {aiStatus ? <Text style={[type.caption, { marginTop: space.md, color: c.ink }]}>{aiStatus}</Text> : null}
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
