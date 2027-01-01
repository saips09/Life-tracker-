import { ReactNode } from 'react';
import { Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { haptic, PressScale, useGrow } from './anim';
import { makeStyles, radius, space, TAP, useTheme } from '../theme';
import { Icon, IconName } from './icons';

/**
 * Building blocks. Rules from DESIGN.md: one level of card (never a card in a card),
 * sections grouped by whitespace, depth from shade + two-part shadow, no borders
 * where a shade change already separates things.
 */

/** A white card on the page. `primary` gets the larger shadow. */
export function Card({ children, primary, style }: { children: ReactNode; primary?: boolean; style?: ViewStyle }) {
  const s = useStyles();
  return <View style={[s.card, primary && s.cardPrimary, style]}>{children}</View>;
}

/** Section = quiet label + content, separated from the next one by whitespace. */
export function Section({ label, right, children, style }: { label?: string; right?: ReactNode; children: ReactNode; style?: ViewStyle }) {
  const s = useStyles();
  const { type } = useTheme();
  return (
    <View style={[s.section, style]}>
      {label ? (
        <View style={s.sectionHead}>
          <Text style={type.section}>{label}</Text>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** Full-width pill: ink for the one primary action, quiet for secondary. */
export function PillButton({ label, onPress, disabled, tone = 'ink', icon, testID }: { label: string; onPress: () => void; disabled?: boolean; tone?: 'ink' | 'quiet' | 'danger'; icon?: IconName; testID?: string }) {
  const s = useStyles();
  const { c } = useTheme();
  const fg = tone === 'ink' ? c.onInk : tone === 'danger' ? c.bad : c.ink;
  return (
    <PressScale
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      ripple={tone === 'ink' ? 'rgba(255,255,255,0.22)' : undefined}
      style={[s.pill, tone !== 'ink' && s.pillQuiet, disabled && { opacity: 0.45 }]}
    >
      {icon ? <Icon name={icon} color={fg} size={20} /> : null}
      <Text style={[s.pillText, { color: fg }]}>{label}</Text>
    </PressScale>
  );
}

/** Round icon-only button, 44pt. */
export function IconButton({ icon, label, onPress, tone = 'plain', disabled, testID }: { icon: IconName; label: string; onPress: () => void; tone?: 'plain' | 'raised' | 'ink'; disabled?: boolean; testID?: string }) {
  const s = useStyles();
  const { c } = useTheme();
  return (
    <PressScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      scaleTo={0.9}
      borderless={tone === 'plain'}
      ripple={tone === 'ink' ? 'rgba(255,255,255,0.25)' : undefined}
      style={[s.iconBtn, tone === 'raised' && s.raised, tone === 'ink' && { backgroundColor: c.ink }, disabled && { opacity: 0.4 }]}
    >
      <Icon name={icon} color={tone === 'ink' ? c.onInk : c.ink} size={22} />
    </PressScale>
  );
}

/** Rounded choice on a recessed track; the selected one is raised and lighter. */
export function Chip({ label, selected, onPress, icon, style }: { label: string; selected?: boolean; onPress: () => void; icon?: IconName; style?: ViewStyle }) {
  const s = useStyles();
  const { c } = useTheme();
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      scaleTo={0.94}
      style={[s.chip, selected && s.raised, style]}
    >
      {icon ? <Icon name={icon} color={c.ink} size={18} /> : null}
      <Text style={[s.chipText, selected && { fontWeight: '600' }]} numberOfLines={1}>{label}</Text>
    </PressScale>
  );
}

/** Segmented control: a recessed well with the selected option raised out of it. */
export function Segmented<T extends string>({ options, value, onChange, icons, labels }: { options: readonly T[]; value: T; onChange: (v: T) => void; icons?: Partial<Record<T, IconName>>; labels?: Partial<Record<T, string>> }) {
  const s = useStyles();
  const { c } = useTheme();
  return (
    <View style={s.well} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o === value;
        const icon = icons?.[o];
        return (
          <PressScale
            key={o}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={labels?.[o] ?? o}
            onPress={() => {
              if (!on) haptic.tap();
              onChange(o);
            }}
            scaleTo={0.95}
            style={[s.segItem, icon ? s.segStack : null, on && s.raised]}
          >
            {icon ? <Icon name={icon} color={on ? c.ink : c.ink50} size={20} /> : null}
            <Text style={[s.segText, { color: on ? c.ink : c.ink50, fontWeight: on ? '600' : '500' }]} numberOfLines={1}>
              {labels?.[o] ?? o}
            </Text>
          </PressScale>
        );
      })}
    </View>
  );
}

export function Field({ label, suffix, style, ...rest }: TextInputProps & { label: string; suffix?: string }) {
  const s = useStyles();
  const { c, type } = useTheme();
  return (
    <View style={[s.field, style as ViewStyle]}>
      <Text style={type.small}>{label}</Text>
      <View style={s.inputRow}>
        <TextInput placeholderTextColor={c.ink30} style={s.input} accessibilityLabel={label} {...rest} />
        {suffix ? <Text style={type.small}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', gap: space.md }, style]}>{children}</View>;
}

/** Label over a monospace value. */
export function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  const { type } = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <Text style={type.small}>{label}</Text>
      <Text style={[type.number, { fontSize: 24, lineHeight: 30, color: tone ?? type.number.color }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </View>
  );
}

/** Recessed track with a raised fill that grows in. `over` tints the fill with the accent (a limit crossed). */
export function Progress({ value, max, color, over, delay = 0 }: { value: number; max: number; color?: string; over?: boolean; delay?: number }) {
  const s = useStyles();
  const { c } = useTheme();
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  const p = useGrow(pct > 0 ? Math.max(pct, 0.06) : 0, delay);
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <View style={s.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max, now: Math.round(value) }}>
      <Animated.View style={[s.fill, { backgroundColor: over ? c.accent : color ?? c.ink }, fill]} />
    </View>
  );
}

export function Hairline() {
  const { c } = useTheme();
  return <View style={{ height: 1, backgroundColor: c.ink07, marginVertical: space.xs }} />;
}

/** Icon in a soft raised disc, used by empty states. */
export function Medallion({ icon, size = 88 }: { icon: IconName; size?: number }) {
  const s = useStyles();
  const { c } = useTheme();
  return (
    <View style={[s.medallion, { width: size, height: size, borderRadius: size / 2 }]}>
      <Icon name={icon} color={c.ink} size={size * 0.42} />
    </View>
  );
}

const useStyles = makeStyles(({ c, shadow }) => ({
  card: { backgroundColor: c.card, borderRadius: radius.card, padding: space.lg, boxShadow: shadow.sm },
  cardPrimary: { boxShadow: shadow.md, padding: space.xl },
  section: { marginBottom: space.xxl },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md, marginHorizontal: space.xs, minHeight: 24 },
  pill: { minHeight: 52, borderRadius: radius.pill, overflow: 'hidden', backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: space.sm, paddingHorizontal: space.xl, boxShadow: shadow.sm },
  pillQuiet: { backgroundColor: c.section, boxShadow: shadow.inset },
  pillText: { fontSize: 17, lineHeight: 22, fontWeight: '600', includeFontPadding: false },
  iconBtn: { width: TAP, height: TAP, borderRadius: TAP / 2, alignItems: 'center', justifyContent: 'center' },
  raised: { backgroundColor: c.raised, boxShadow: shadow.sm },
  chip: { overflow: 'hidden', minHeight: TAP, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: c.card, boxShadow: shadow.sm, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: space.sm },
  chipText: { fontSize: 16, lineHeight: 21, color: c.ink, fontWeight: '500', includeFontPadding: false },
  well: { flexDirection: 'row', backgroundColor: c.section, borderRadius: radius.chip, padding: 4, gap: 4, boxShadow: shadow.inset },
  segItem: { overflow: 'hidden', flex: 1, minHeight: TAP, alignItems: 'center', justifyContent: 'center', borderRadius: radius.chip - 4, flexDirection: 'row', gap: 6, paddingHorizontal: 4 },
  segText: { fontSize: 15, lineHeight: 20, includeFontPadding: false },
  segStack: { flexDirection: 'column', gap: 2, minHeight: 60, paddingVertical: 6 },
  field: { flex: 1, marginBottom: space.lg },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, backgroundColor: c.section, borderRadius: radius.chip, paddingHorizontal: space.md, marginTop: 6, boxShadow: shadow.inset },
  input: { flex: 1, minWidth: 0, width: 0, minHeight: 48, fontSize: 17, color: c.ink, paddingVertical: space.sm, includeFontPadding: false },
  track: { height: 12, borderRadius: 6, backgroundColor: c.recess, boxShadow: shadow.inset, overflow: 'hidden', padding: 0 },
  fill: { height: 12, borderRadius: 6, boxShadow: 'inset 0px 1px 0px rgba(255,255,255,0.35), 0px 1px 2px rgba(0,0,0,0.18)' },
  medallion: { backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', boxShadow: shadow.md },
}));
