import * as Haptics from 'expo-haptics';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, PressableProps, StyleProp, StyleSheet, TextInput, TextStyle, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  ReduceMotion,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme';

/* ───────────────────────── Motion policy ───────────────────────── */

/**
 * Reduced motion shortens animations instead of removing them: durations drop to a
 * third, springs become short timings, stagger and overshoot go away.
 */
export function useMotion() {
  const reduce = useReducedMotion();
  return useMemo(
    () => ({
      reduce,
      d: (ms: number) => (reduce ? Math.round(ms * 0.35) : ms),
      spring: (to: number, cfg: { damping?: number; stiffness?: number; mass?: number } = {}) =>
        reduce ? withTiming(to, { duration: 120, easing: Easing.out(Easing.quad) }) : withSpring(to, { damping: 18, stiffness: 240, mass: 0.8, ...cfg }),
    }),
    [reduce],
  );
}

/** List item entering: a springy fade-down with a stagger, or a short fade under reduced motion. */
export function useListMotion() {
  const reduce = useReducedMotion();
  return useMemo(
    () => ({
      entering: (i: number) =>
        reduce
          ? FadeIn.duration(120).reduceMotion(ReduceMotion.Never)
          : FadeInDown.delay(Math.min(i, 10) * 35).springify().damping(18).stiffness(220).mass(0.7),
      exiting: reduce ? FadeOut.duration(100).reduceMotion(ReduceMotion.Never) : FadeOut.duration(180),
      layout: reduce ? LinearTransition.duration(120).reduceMotion(ReduceMotion.Never) : LinearTransition.springify().damping(20).stiffness(220),
    }),
    [reduce],
  );
}

/* ───────────────────────── Haptics ───────────────────────── */

const safe = (p: () => Promise<void>) => {
  if (Platform.OS === 'web') return;
  p().catch(() => undefined);
};
export const haptic = {
  tap: () => safe(() => Haptics.selectionAsync()),
  add: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  success: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warn: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  heavy: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
};

/* ───────────────────────── Press-scale ───────────────────────── */

const APressable = Animated.createAnimatedComponent(Pressable);

export type PressScaleProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Scale while pressed (default 0.97). */
  scaleTo?: number;
  /** Ripple colour on Android; false turns it off. */
  ripple?: string | false;
  /** Ripple drawn outside the bounds (round icon buttons). */
  borderless?: boolean;
  children?: ReactNode;
};

/**
 * Pressable that springs down while held and back on release, on the UI thread,
 * with a Material ripple on Android.
 */
export function PressScale({ style, scaleTo = 0.97, ripple, borderless, onPressIn, onPressOut, children, disabled, ...rest }: PressScaleProps) {
  const { c } = useTheme();
  const m = useMotion();
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <APressable
      {...rest}
      disabled={disabled}
      android_ripple={ripple === false || disabled ? undefined : { color: ripple ?? c.ink14, borderless: !!borderless, foreground: true }}
      onPressIn={(e) => {
        s.value = m.reduce ? withTiming(scaleTo + (1 - scaleTo) / 2, { duration: 60 }) : withSpring(scaleTo, { damping: 20, stiffness: 420, mass: 0.5 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.value = m.reduce ? withTiming(1, { duration: 80 }) : withSpring(1, { damping: 12, stiffness: 320, mass: 0.6 });
        onPressOut?.(e);
      }}
      style={[style, a]}
    >
      {children}
    </APressable>
  );
}

/* ───────────────────────── Count-up numbers ───────────────────────── */

const AText = Animated.createAnimatedComponent(TextInput);

/** Thousands separators without Intl, so it can run in a worklet. */
function group(n: number) {
  'worklet';
  const neg = n < 0;
  let s = String(Math.abs(Math.round(n)));
  let out = '';
  while (s.length > 3) {
    out = ',' + s.slice(-3) + out;
    s = s.slice(0, -3);
  }
  return (neg ? '-' : '') + s + out;
}

function render(n: number, sign: boolean, suffix: string) {
  'worklet';
  const r = Math.round(n);
  return (sign && r > 0 ? '+' : '') + group(r) + suffix;
}

/**
 * A number that counts from its last value to the new one on the UI thread
 * (a read-only TextInput whose text is an animated prop).
 */
export function CountUp({ value, style, sign = false, suffix = '', duration = 700, testID }: { value: number; style?: StyleProp<TextStyle>; sign?: boolean; suffix?: string; duration?: number; testID?: string }) {
  const m = useMotion();
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withTiming(value, { duration: m.d(duration), easing: Easing.out(Easing.cubic) });
  }, [value, v, m, duration]);
  const props = useAnimatedProps(() => ({ text: render(v.value, sign, suffix), defaultValue: render(v.value, sign, suffix) }) as Partial<React.ComponentProps<typeof TextInput>>);
  const flat = StyleSheet.flatten(style) ?? {};
  return (
    <AText
      testID={testID}
      editable={false}
      caretHidden
      contextMenuHidden
      pointerEvents="none"
      underlineColorAndroid="transparent"
      accessibilityLabel={render(value, sign, suffix)}
      defaultValue={render(value, sign, suffix)}
      animatedProps={props}
      style={[flat, styles.countText, { height: (flat.lineHeight as number | undefined) ?? Math.round(((flat.fontSize as number | undefined) ?? 17) * 1.22) }]}
    />
  );
}

/* ───────────────────────── Animated progress bar fill ───────────────────────── */

export function useGrow(target: number, delay = 0, duration = 650) {
  const m = useMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(m.reduce ? 0 : delay, withTiming(target, { duration: m.d(duration), easing: Easing.out(Easing.cubic) }));
  }, [target, delay, duration, m, p]);
  return p;
}

/* ───────────────────────── Skeleton shimmer ───────────────────────── */

/** A soft grey block with a highlight sweeping across it while data loads. */
export function Skeleton({ width, height, radius = 12, style }: { width?: number | `${number}%`; height: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const m = useMotion();
  const [w, setW] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withRepeat(withTiming(1, { duration: m.reduce ? 1800 : 1200, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [x, m.reduce]);
  const sweep = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(x.value, [0, 1], [-w * 0.6, w * 1.2]) }, { skewX: '-18deg' }] }));
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[{ width: width ?? '100%', height, borderRadius: radius, backgroundColor: c.recess, overflow: 'hidden' }, style]}>
      {w > 0 && <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, width: w * 0.35, backgroundColor: c.scheme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.6)' }, sweep]} />}
    </View>
  );
}

/* ───────────────────────── Typing dots ───────────────────────── */

function Dot({ i, color }: { i: number; color: string }) {
  const m = useMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(i * 140, withRepeat(withSequence(withTiming(1, { duration: m.d(300) }), withTiming(0, { duration: m.d(300) })), -1, false));
  }, [i, y, m]);
  const a = useAnimatedStyle(() => ({ opacity: 0.35 + y.value * 0.65, transform: [{ translateY: m.reduce ? 0 : -4 * y.value }] }));
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }, a]} />;
}

/** Three bouncing dots: the assistant is thinking. */
export function TypingDots({ color }: { color: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 5, paddingVertical: 6 }} accessibilityLabel="Lift Log AI is thinking" accessibilityLiveRegion="polite">
      {[0, 1, 2].map((i) => (
        <Dot key={i} i={i} color={color} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  countText: { padding: 0, margin: 0, includeFontPadding: false, textAlignVertical: 'center', backgroundColor: 'transparent' },
});
