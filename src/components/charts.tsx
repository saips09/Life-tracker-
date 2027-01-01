import { Text, View } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { space, useTheme } from '../theme';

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
              const gap = len > 4 ? 2 : 0;
              const el = (
                <Circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={p.color}
                  strokeWidth={stroke}
                  fill="none"
                  strokeDasharray={`${Math.max(0, len - gap)} ${circ}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })}
        </G>
      </Svg>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={[type.number, { fontSize: 26 }]}>{kcal.toLocaleString()}</Text>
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
            <Rect x={x} y={top + chartH - h} width={barW} height={h} rx={6} fill={d.isToday ? colors.ink : colors.ink30} />
            <SvgText x={x + barW / 2} y={height - 6} fontSize={14} fill={d.isToday ? colors.ink : colors.ink50} textAnchor="middle" fontWeight={d.isToday ? '600' : '400'}>
              {d.label}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

/** Legend dot + label + value, for the macro ring. */
export function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  const { type } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 28 }}>
      <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color }} />
      <Text style={[type.body, { flex: 1, fontSize: 16 }]}>{label}</Text>
      <Text style={[type.body, { fontSize: 16, fontVariant: ['tabular-nums'] }]}>{value}</Text>
    </View>
  );
}
