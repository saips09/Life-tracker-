import { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { space, useTheme } from '../theme';
import { IconName } from './icons';
import { Medallion } from './ui';

/** Icon, one-line title, a sentence, then actions. Used for first-run and no-results states. */
export function EmptyState({ icon, title, body, children, compact }: { icon: IconName; title: string; body: string; children?: ReactNode; compact?: boolean }) {
  const { type } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: compact ? space.xl : space.xxxl, paddingHorizontal: space.lg, gap: space.md }}>
      <Medallion icon={icon} size={compact ? 64 : 96} />
      <Text style={[type.heading, { textAlign: 'center', marginTop: space.sm }]}>{title}</Text>
      <Text style={[type.caption, { textAlign: 'center', maxWidth: 320, lineHeight: 21 }]}>{body}</Text>
      {children ? <View style={{ alignSelf: 'stretch', gap: space.sm, marginTop: space.sm, alignItems: 'center' }}>{children}</View> : null}
    </View>
  );
}
