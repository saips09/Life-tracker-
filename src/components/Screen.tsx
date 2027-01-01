import { ReactNode } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { makeStyles, space, useTheme } from '../theme';
import { CountUp } from './anim';

/** Space the floating tab bar covers at the bottom of every tab. */
export const BAR_SPACE = 140;
/** Tabs that also show the Lift Log AI button above +. */
export const BAR_SPACE_AI = 212;

export interface HeadProps {
  caption?: string;
  title: string;
  /** Animate the title as a counting number (e.g. today's kcal). */
  count?: { value: number; suffix?: string };
  right?: ReactNode;
}

/** Caption + big title (the answer) + optional right-side controls. */
export function ScreenHead({ caption, title, count, right }: HeadProps) {
  const s = useStyles();
  const { type } = useTheme();
  return (
    <View style={s.head}>
      <View style={{ flex: 1 }}>
        {caption ? <Text style={type.caption}>{caption}</Text> : null}
        {count ? (
          <View accessible accessibilityRole="header" accessibilityLabel={title}>
            <CountUp value={count.value} suffix={count.suffix} style={[type.title, { alignSelf: 'stretch' }]} />
          </View>
        ) : (
          <Text style={type.title} accessibilityRole="header" numberOfLines={2}>
            {title}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}

/** Page scaffold: caption, big title (the answer), then a single vertical stack of sections. */
export function Screen({ caption, title, count, right, children, refreshing, onRefresh, bottom = BAR_SPACE }: HeadProps & { children: ReactNode; refreshing?: boolean; onRefresh?: () => void; bottom?: number }) {
  const s = useStyles();
  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={[s.content, { paddingBottom: bottom }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      overScrollMode="always"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
    >
      <ScreenHead caption={caption} title={title} count={count} right={right} />
      {children}
    </ScrollView>
  );
}

/** A section that rises in after the ones above it when the screen first appears. */
export function Rise({ i, children }: { i: number; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <Animated.View entering={reduce ? FadeIn.duration(120).reduceMotion(ReduceMotion.Never) : FadeInDown.delay(60 + i * 70).springify().damping(18).stiffness(180)}>
      {children}
    </Animated.View>
  );
}

const useStyles = makeStyles(({ c }) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  content: { padding: space.lg, paddingTop: space.md, maxWidth: 640, width: '100%', alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: space.xl, gap: space.md },
}));
