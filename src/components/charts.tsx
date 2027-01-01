import { Text, View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { space, useTheme } from '../theme';
import { CountUp, useGrow } from './anim';

const ACircle = Animated.createAnimatedComponent(Circle);
const ARect = Animated.createAnimatedComponent(Rect);

/** One macro arc that sweeps in from 12 o'clock. */
function Arc({ size, r, stroke, color, len, start, circ, delay }: { size: number; r: number; stroke: number; color: string; len: number; start: number; circ: number; delay: number }) {
  const p = useGrow(1, delay, 800);
  const gap = len > 4 ? 2 : 0;
  const props = useAnimatedProps(() => ({
    strokeDasharray: [Math.max(0, (len - gap) * p.value), circ],
    strokeDashoffset: -start * p.value,
  }));
  return <ACircle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="butt" animatedProps={props} />;
}

const arc = (r: number) => 2 * Math.PI * r;

/**
 * Donut of today's macros by calories (protein, carbs, fat), today's kcal in the centre.
 * An empty day draws a quiet grey ring.
 */
export function MacroRing({ protein, carbs, fat, kcal, size = 148 }: { protein: number; carbs: number; fat: number; kcal: number; size?: number }) {
  const { c: colors, type, shadow } = useTheme();
  const stroke = 16;
  const r = (size - stroke) / 2;
  const circ = arc(r);
  const parts = [
    { v: protein * 4, color: colors.series[1] },
    { v: carbs * 4, color: colors.series[0] },
    { v: fat * 9, color: colors.series[2] },
  ];
  const sum = parts.reduce((s, p) => s + p.v, 0);
  let offset = 0;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityLabel={`${kcal} kcal eaten today`}>
      {/* recessed track: an inset shadow on a ring-shaped well behind the svg */}
      <View style={{ position: 'absolute', inset: 0, borderRadius: size / 2, boxShadow: shadow.inset }} />
      <View style={{ position: 'absolute', top: stroke, left: stroke, right: stroke, bottom: stroke, borderRadius: size / 2, backgroundColor: colors.card, boxShadow: shadow.sm }} />
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.recess} strokeWidth={stroke} fill="none" />
          {sum > 0 &&
            parts.map((p, i) => {
              const len = (p.v / sum) * circ;
              const el = <Arc key={`${i}-${Math.round(len)}`} size={size} r={r} stroke={stroke} color={p.color} len={len} start={offset} circ={circ} delay={i * 90} />;
              offset += len;
              return el;
            })}
        </G>
      </Svg>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <CountUp value={kcal} style={[type.number, { fontSize: 26, lineHeight: 32, textAlign: 'center', minWidth: size - stroke * 2 - 8 }]} />
        <Text style={type.small}>kcal</Text>
      </View>
    </View>
  );
}

/** Bars of kcal eaten per day with a dashed target line. Today's bar is ink, the rest muted. */
export function CalorieBars({
  days,
  target,
  width,
  height = 150,
}: {
  days: { day: string; label: string; kcal: number; isToday: boolean }[];
  target: number;
  width: number;
  height?: number;
}) {
  const { c: colors } = useTheme();
  const top = 18;
  const bottom = 24;
  const chartH = height - top - bottom;
  const max = Math.max(target * 1.15, ...days.map((d) => d.kcal), 1);
  const slot = width / Math.max(days.length, 1);
  const barW = Math.min(28, slot * 0.56);
  const y = (v: number) => top + chartH - (v / max) * chartH;
  return (
    <Svg width={width} height={height}>
      <Line x1={0} x2={width} y1={y(target)} y2={y(target)} stroke={colors.ink30} strokeDasharray="4 4" strokeWidth={1} />
      <SvgText x={width} y={y(target) - 5} fontSize={14} fill={colors.ink50} textAnchor="end">
        {`target ${target.toLocaleString()}`}
      </SvgText>
      {days.map((d, i) => {
        const x = i * slot + (slot - barW) / 2;
        const h = Math.max(d.kcal > 0 ? 3 : 0, top + chartH - y(d.kcal));
        return (
          <G key={d.day}>
            <Bar x={x} base={top + chartH} h={h} w={barW} color={d.isToday ? colors.ink : colors.ink30} delay={i * 60} />
            <SvgText x={x + barW / 2} y={height - 6} fontSize={14} fill={d.isToday ? colors.ink : colors.ink50} textAnchor="middle" fontWeight={d.isToday ? '600' : '400'}>
              {d.label}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

/** A bar that grows up from the baseline. */
function Bar({ x, base, h, w, color, delay }: { x: number; base: number; h: number; w: number; color: string; delay: number }) {
  const p = useGrow(1, delay, 600);
  const props = useAnimatedProps(() => ({ y: base - h * p.value, height: h * p.value }));
  return <ARect x={x} width={w} rx={6} fill={color} animatedProps={props} />;
}

/** Legend dot + label + value, for the macro ring. */
export function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  const { type } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 28 }}>
      <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color }} />
      <Text style={[type.body, { flex: 1, fontSize: 16, lineHeight: 21 }]}>{label}</Text>
      <Text style={[type.body, { fontSize: 16, lineHeight: 21, fontVariant: ['tabular-nums'] }]}>{value}</Text>
    </View>
  );
}
