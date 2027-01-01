import { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, interpolate, SharedValue, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { radius, space, useTheme } from '../theme';
import { haptic, useMotion } from './anim';
import { useBack } from './motion';
import { Icon } from './icons';

export interface CelebrationInfo {
  title: string;
  sets: number;
  volume: string;
  minutes: number;
  /** Exercises where a set beat the best weight on record. */
  prs: string[];
}

const N = 28;

function Particle({ i, p, color, w, h }: { i: number; p: SharedValue<number>; color: string; w: number; h: number }) {
  // Deterministic spread so every burst looks balanced.
  const angle = (i / N) * Math.PI * 2 + (i % 3) * 0.21;
  const dist = Math.min(w, h) * (0.28 + ((i * 37) % 17) / 60);
  const spin = ((i * 53) % 360) - 180;
  const size = 7 + (i % 4) * 2;
  const round = i % 3 === 0;
  const a = useAnimatedStyle(() => {
    const t = p.value;
    return {
      opacity: interpolate(t, [0, 0.1, 0.75, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: Math.cos(angle) * dist * t },
        // a little gravity pulls the confetti down as it flies
        { translateY: Math.sin(angle) * dist * t + 140 * t * t },
        { rotate: `${spin * t}deg` },
        { scale: interpolate(t, [0, 0.2, 1], [0.3, 1, 0.8]) },
      ],
    };
  });
  return <Animated.View style={[{ position: 'absolute', width: size, height: round ? size : size * 1.8, borderRadius: round ? size / 2 : 2, backgroundColor: color }, a]} />;
}

/**
 * Finish-workout celebration: a card that springs in with a ring burst and confetti
 * (gold when the session set a personal record). Tap anywhere or press back to dismiss.
 */
export function Celebration({ info, onDone }: { info: CelebrationInfo; onDone: () => void }) {
  const { c, type, shadow } = useTheme();
  const { width, height } = useWindowDimensions();
  const m = useMotion();
  const card = useSharedValue(0);
  const burst = useSharedValue(0);
  const fade = useSharedValue(1);
  const medalV = useSharedValue(0);
  const palette = useMemo(() => (info.prs.length ? ['#d9b44a', '#f0d27a', c.accent, '#ffffff', c.series[4]] : c.series), [info.prs.length, c]);

  useEffect(() => {
    if (info.prs.length) haptic.heavy();
    haptic.success();
    card.value = m.spring(1, { damping: 11, stiffness: 180, mass: 0.8 });
    medalV.value = withDelay(m.reduce ? 0 : 140, m.spring(1, { damping: 8, stiffness: 200, mass: 0.7 }));
    burst.value = withTiming(1, { duration: m.d(1300), easing: Easing.out(Easing.quad) });
    // It doubles as the workout summary, so it stays until tapped (or Android back).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    fade.value = withTiming(0, { duration: m.d(220) }, (done) => {
      if (done) scheduleOnRN(onDone);
    });
  };

  useBack(true, close);

  const scrim = useAnimatedStyle(() => ({ opacity: fade.value * Math.min(1, card.value * 1.5) }));
  const cardStyle = useAnimatedStyle(() => ({ opacity: fade.value, transform: [{ scale: interpolate(card.value, [0, 1], [0.6, 1]) }] }));
  const ring = useAnimatedStyle(() => ({ opacity: interpolate(burst.value, [0, 0.15, 1], [0, 0.6, 0]), transform: [{ scale: interpolate(burst.value, [0, 1], [0.4, 2.6]) }] }));
  const medal = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(medalV.value, [0, 1], [0.3, 1]) }, { rotate: `${interpolate(medalV.value, [0, 1], [-30, 0])}deg` }] }));

  return (
    <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="alert" accessibilityLabel={`Workout saved. ${info.sets} sets.${info.prs.length ? ' New personal record.' : ''}`} testID="celebration">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }, scrim]} />
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
        <Animated.View style={[{ position: 'absolute', width: 180, height: 180, borderRadius: 90, borderWidth: 6, borderColor: palette[0] }, ring]} />
        {!m.reduce && Array.from({ length: N }, (_, i) => <Particle key={i} i={i} p={burst} color={palette[i % palette.length]} w={width} h={height} />)}
        <Animated.View style={[{ width: Math.min(320, width - space.xxl * 2), backgroundColor: c.card, borderRadius: radius.card + 4, padding: space.xl, alignItems: 'center', gap: space.sm, boxShadow: shadow.lg }, cardStyle]}>
          <Animated.View style={[{ width: 72, height: 72, borderRadius: 36, backgroundColor: info.prs.length ? '#d9b44a' : c.good, alignItems: 'center', justifyContent: 'center', boxShadow: shadow.md }, medal]}>
            <Icon name={info.prs.length ? 'sparkle' : 'check'} color="#fff" size={34} />
          </Animated.View>
          <Text style={[type.heading, { textAlign: 'center', marginTop: space.sm }]}>{info.prs.length ? 'New personal record!' : 'Workout saved'}</Text>
          <Text style={[type.caption, { textAlign: 'center' }]} numberOfLines={2}>
            {info.title} · {info.sets} {info.sets === 1 ? 'set' : 'sets'} · {info.volume} · {info.minutes} min
          </Text>
          {info.prs.length ? <Text style={[type.small, { textAlign: 'center', color: c.ink }]} numberOfLines={2}>{info.prs.join(', ')}</Text> : null}
          <Text style={[type.small, { textAlign: 'center', marginTop: space.sm }]}>Tap anywhere to continue</Text>
        </Animated.View>
      </View>
    </Pressable>
  );
}
