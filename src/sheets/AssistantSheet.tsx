import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, FadeOut, LinearTransition, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { CountUp, haptic, PressScale, TypingDots, useListMotion } from '../components/anim';
import { Icon } from '../components/icons';
import { Sheet } from '../components/motion';
import { Chip, IconButton, PillButton, Segmented } from '../components/ui';
import { AIConfig, estimate, recentFoods } from '../lib/ai';
import { ParsedItem, rescale, slotForHour } from '../lib/foodParser';
import { getAIKey } from '../lib/storage';
import { Slot, SLOTS } from '../lib/types';
import { newId, useStore } from '../state/store';
import { makeStyles, radius, space, useTheme } from '../theme';
import { slotIcon } from './AddFoodSheet';

const EXAMPLES = ['2 eggs, a cup of rice and a grande latte', '8 nuggets and medium fries', '2 roti with paneer curry'];

type Turn =
  | { id: string; kind: 'user'; text: string }
  | { id: string; kind: 'thinking' }
  | { id: string; kind: 'result'; items: ParsedItem[]; source: string; note?: string; added?: Slot }
  | { id: string; kind: 'info'; text: string };

const num = (s: string) => {
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};

/** One editable line of the breakdown. */
function ItemRow({ item, onChange, onRemove, index, locked }: { item: ParsedItem; onChange: (i: ParsedItem) => void; onRemove: () => void; index: number; locked: boolean }) {
  const s = useStyles();
  const { c, type } = useTheme();
  const [open, setOpen] = useState(!item.matched);
  const [qty, setQty] = useState(String(item.qty));
  const lm = useListMotion();
  useEffect(() => setQty(String(item.qty)), [item.qty]);
  const field = (label: string, value: number, key: 'kcal' | 'protein' | 'carbs' | 'fat') => (
    <View style={s.miniField}>
      <Text style={type.small}>{label}</Text>
      <TextInput
        testID={`ai-item-${index}-${key}`}
        editable={!locked}
        defaultValue={String(value)}
        keyboardType="numeric"
        style={s.miniInput}
        accessibilityLabel={`${item.name} ${label}`}
        onEndEditing={(e) => {
          const n = num(e.nativeEvent.text);
          if (!Number.isNaN(n)) onChange({ ...item, [key]: key === 'kcal' ? Math.round(n) : Math.round(n * 10) / 10, matched: true, confidence: Math.max(item.confidence, 0.5) });
        }}
      />
    </View>
  );
  return (
    <Animated.View entering={lm.entering(index)} exiting={lm.exiting} layout={lm.layout} style={s.item}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={[s.conf, { backgroundColor: !item.matched ? c.bad : item.confidence >= 0.8 ? c.good : c.okay }]} />
        <PressScale style={{ flex: 1 }} scaleTo={0.98} ripple={false} disabled={locked} onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel={`${item.name}, ${item.kcal} kcal. ${open ? 'Hide' : 'Edit'} values`}>
          <Text style={type.strong} numberOfLines={1}>{item.name}</Text>
          <Text style={type.small} numberOfLines={1}>
            {item.matched ? `P ${item.protein} · C ${item.carbs} · F ${item.fat} g` : 'Not in the library · tap to enter values'}
          </Text>
        </PressScale>
        <View style={s.qtyBox}>
          <TextInput
            testID={`ai-item-${index}-qty`}
            editable={!locked}
            value={qty}
            onChangeText={setQty}
            keyboardType="numeric"
            style={s.qtyInput}
            accessibilityLabel={`${item.name} quantity`}
            onEndEditing={() => {
              const n = num(qty);
              if (n > 0 && n <= 100) onChange(rescale(item, n));
              else setQty(String(item.qty));
            }}
          />
          <Text style={type.small} numberOfLines={1}>{item.unit}</Text>
        </View>
        <Text style={[type.strong, { minWidth: 48, textAlign: 'right', fontVariant: ['tabular-nums'] }]}>{item.kcal}</Text>
        {!locked && <IconButton icon="close" label={`Remove ${item.name}`} onPress={onRemove} />}
      </View>
      {open && !locked && (
        <Animated.View entering={FadeInDown.duration(180)} style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
          {field('kcal', item.kcal, 'kcal')}
          {field('P g', item.protein, 'protein')}
          {field('C g', item.carbs, 'carbs')}
          {field('F g', item.fat, 'fat')}
        </Animated.View>
      )}
    </Animated.View>
  );
}

/**
 * Lift Log AI: type what you ate in plain words, get an editable breakdown, add it to a
 * meal slot in one tap. Offline parser by default; the user's own OpenAI or Gemini key
 * when they saved one in Profile.
 */
export function AssistantSheet({ visible, onClose, day }: { visible: boolean; onClose: () => void; day: string }) {
  const s = useStyles();
  const { c, type } = useTheme();
  const { data, dispatch } = useStore();
  const reduce = useReducedMotion();
  const [text, setText] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [slot, setSlot] = useState<Slot>(slotForHour(new Date().getHours()));
  const [busy, setBusy] = useState(false);
  const [ai, setAi] = useState<AIConfig | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (!visible) return;
    setSlot(slotForHour(new Date().getHours()));
    const provider = data.settings.aiProvider;
    if (!provider) return setAi(null);
    getAIKey()
      .then((key) => setAi(key ? { provider, key, model: data.settings.aiModel } : null))
      .catch(() => setAi(null));
  }, [visible, data.settings.aiProvider, data.settings.aiModel]);

  const recents = useMemo(() => recentFoods(data.meals), [data.meals]);
  const last = [...turns].reverse().find((t) => t.kind === 'result' && !t.added) as Extract<Turn, { kind: 'result' }> | undefined;

  const send = async (input = text) => {
    const q = input.trim();
    if (!q || busy) return;
    haptic.tap();
    setText('');
    // Drop the keyboard so the breakdown has the room to appear.
    Keyboard.dismiss();
    const thinking: Turn = { id: newId('t'), kind: 'thinking' };
    setTurns((t) => [...t, { id: newId('u'), kind: 'user', text: q }, thinking]);
    setBusy(true);
    const started = Date.now();
    const r = await estimate(q, { ai, extra: recents, recents: recents.map((f) => f.name) });
    // Keep the typing dots up long enough to read as "thinking", even offline.
    const wait = Math.max(0, (reduce ? 150 : 650) - (Date.now() - started));
    setTimeout(() => {
      setTurns((t) => t.map((x) => (x.id === thinking.id ? { id: newId('r'), kind: 'result', items: r.items, source: r.source, note: r.note } : x)));
      setBusy(false);
      haptic.tap();
    }, wait);
  };

  const update = (id: string, items: ParsedItem[]) => setTurns((t) => t.map((x) => (x.id === id && x.kind === 'result' ? { ...x, items } : x)));

  const add = (turn: Extract<Turn, { kind: 'result' }>) => {
    const items = turn.items.filter((i) => i.matched || i.kcal > 0);
    if (!items.length) return;
    const now = new Date().toISOString();
    items.forEach((i) =>
      dispatch({
        type: 'addMeal',
        meal: {
          id: newId('meal'),
          day,
          loggedAt: now,
          name: i.qty !== 1 || !['serving', 'piece', 'cup', 'grande', 'medium'].includes(i.unit) ? `${i.name} (${i.qty} ${i.unit})` : i.name,
          slot,
          kcal: Math.round(i.kcal),
          proteinGrams: i.protein,
          carbsGrams: i.carbs,
          fatGrams: i.fat,
        },
      }),
    );
    haptic.success();
    setTurns((t) => [...t.map((x) => (x.id === turn.id ? { ...turn, items, added: slot } : x)), { id: newId('i'), kind: 'info', text: `Added ${items.length} ${items.length === 1 ? 'item' : 'items'} to ${slot}. Anything else?` }]);
  };

  const composer = (
    <View style={s.composer}>
      <TextInput
        testID="ai-input"
        value={text}
        onChangeText={setText}
        placeholder="What did you eat?"
        placeholderTextColor={c.ink30}
        style={s.input}
        multiline
        maxLength={400}
        returnKeyType="send"
        submitBehavior="submit"
        onSubmitEditing={() => send()}
        accessibilityLabel="What did you eat?"
      />
      <PressScale testID="ai-send" accessibilityRole="button" accessibilityLabel="Estimate" onPress={() => send()} disabled={!text.trim() || busy} scaleTo={0.88} ripple="rgba(255,255,255,0.25)" style={[s.send, (!text.trim() || busy) && { opacity: 0.35 }]}>
        <Icon name="sparkle" color={c.onInk} size={20} />
      </PressScale>
    </View>
  );

  return (
    <Sheet visible={visible} title="Lift Log AI" onClose={onClose} footer={composer} fixedHeight={0.86} testID="ai-sheet">
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: space.lg, paddingTop: space.xs, gap: space.md }} keyboardShouldPersistTaps="handled" onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: !reduce })}>
        <Animated.View entering={FadeInUp.duration(260)} style={s.botBubble}>
          <Text style={type.body}>Tell me what you ate in plain words and I’ll estimate calories and macros for each item.</Text>
          <Text style={[type.small, { marginTop: space.xs }]}>
            {ai ? `Using your ${ai.provider === 'openai' ? 'OpenAI' : 'Gemini'} key, with the offline estimate as a fallback.` : 'Offline estimate from a 300-food library. Add your own AI key in Profile for smarter answers.'}
          </Text>
        </Animated.View>
        {turns.length === 0 && (
          <Animated.View entering={FadeIn.delay(120)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {EXAMPLES.map((e) => (
              <Chip key={e} label={e} onPress={() => send(e)} />
            ))}
          </Animated.View>
        )}
        {turns.map((t) => {
          if (t.kind === 'user')
            return (
              <Animated.View key={t.id} entering={FadeInDown.springify().damping(18).reduceMotion(ReduceMotion.System)} style={s.userBubble}>
                <Text style={[type.body, { color: c.onInk }]}>{t.text}</Text>
              </Animated.View>
            );
          if (t.kind === 'thinking')
            return (
              <Animated.View key={t.id} entering={FadeIn.duration(150)} exiting={FadeOut.duration(120)} style={[s.botBubble, { alignSelf: 'flex-start', paddingVertical: space.sm }]}>
                <TypingDots color={c.ink50} />
              </Animated.View>
            );
          if (t.kind === 'info')
            return (
              <Animated.View key={t.id} entering={FadeInDown.duration(220)} style={s.botBubble}>
                <Text style={type.body}>{t.text}</Text>
              </Animated.View>
            );
          const total = t.items.reduce((a, i) => ({ kcal: a.kcal + i.kcal, p: a.p + i.protein, c: a.c + i.carbs, f: a.f + i.fat }), { kcal: 0, p: 0, c: 0, f: 0 });
          const locked = !!t.added;
          return (
            <Animated.View key={t.id} entering={FadeInDown.springify().damping(18).stiffness(200).reduceMotion(ReduceMotion.System)} layout={LinearTransition} style={s.card} testID="ai-result">
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <Text style={type.section}>{locked ? `Added to ${t.added}` : 'Breakdown'}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                  <CountUp value={total.kcal} style={[type.number, { fontSize: 24, lineHeight: 30, minWidth: 70, textAlign: 'right' }]} testID="ai-total" />
                  <Text style={type.small}>kcal</Text>
                </View>
              </View>
              <Text style={[type.small, { marginBottom: space.sm }]}>
                P {Math.round(total.p)} · C {Math.round(total.c)} · F {Math.round(total.f)} g · {t.source === 'offline' ? 'Lift Log AI (offline)' : `Lift Log AI via ${t.source === 'openai' ? 'OpenAI' : 'Gemini'}`}
              </Text>
              {t.items.map((i, k) => (
                <ItemRow
                  key={`${t.id}-${k}-${i.name}`}
                  index={k}
                  item={i}
                  locked={locked}
                  onChange={(n) => update(t.id, t.items.map((x, j) => (j === k ? n : x)))}
                  onRemove={() => update(t.id, t.items.filter((_, j) => j !== k))}
                />
              ))}
              {t.note ? <Text style={[type.small, { marginTop: space.xs }]}>{t.note}</Text> : null}
              {!locked && t === last && t.items.length > 0 && (
                <View style={{ marginTop: space.md, gap: space.md }}>
                  <Segmented options={SLOTS} value={slot} onChange={setSlot} icons={slotIcon} />
                  <PillButton testID="ai-add" icon="plus" label={`Add ${t.items.length === 1 ? 'it' : `all ${t.items.length}`} to ${slot}`} onPress={() => add(t)} />
                </View>
              )}
              {!locked && t.items.length === 0 && <Text style={type.caption}>Nothing left to add. Type another meal below.</Text>}
            </Animated.View>
          );
        })}
      </ScrollView>
    </Sheet>
  );
}

const useStyles = makeStyles(({ c, shadow }) => ({
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.sm, backgroundColor: c.bg },
  input: { flex: 1, minHeight: 48, maxHeight: 120, backgroundColor: c.section, borderRadius: 24, paddingHorizontal: space.lg, paddingVertical: 12, fontSize: 17, lineHeight: 22, color: c.ink, boxShadow: shadow.inset, includeFontPadding: false, textAlignVertical: 'center' },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: shadow.sm },
  botBubble: { backgroundColor: c.card, borderRadius: 20, borderTopLeftRadius: 6, padding: space.md, maxWidth: '88%', alignSelf: 'flex-start', boxShadow: shadow.sm },
  userBubble: { backgroundColor: c.ink, borderRadius: 20, borderTopRightRadius: 6, paddingHorizontal: space.md, paddingVertical: space.sm + 2, maxWidth: '85%', alignSelf: 'flex-end' },
  card: { backgroundColor: c.card, borderRadius: radius.card, padding: space.lg, boxShadow: shadow.md },
  item: { paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: c.ink07 },
  conf: { width: 10, height: 10, borderRadius: 5 },
  qtyBox: { alignItems: 'center', minWidth: 52 },
  qtyInput: { minWidth: 44, height: 34, paddingVertical: 0, paddingHorizontal: 6, textAlign: 'center', backgroundColor: c.section, borderRadius: 10, fontSize: 16, color: c.ink, includeFontPadding: false, boxShadow: shadow.inset },
  miniField: { flex: 1 },
  miniInput: { height: 38, marginTop: 4, paddingVertical: 0, paddingHorizontal: 8, backgroundColor: c.section, borderRadius: 10, fontSize: 16, color: c.ink, includeFontPadding: false, boxShadow: shadow.inset },
}));
