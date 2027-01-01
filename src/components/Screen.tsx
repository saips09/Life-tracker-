import { ReactNode } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { makeStyles, space, useTheme } from '../theme';

/** Space the floating tab bar covers at the bottom of every tab. */
export const BAR_SPACE = 132;

/** Page scaffold: caption, big title (the answer), then a single vertical stack of sections. */
export function Screen({ caption, title, right, children, refreshing, onRefresh, bottom = BAR_SPACE }: { caption?: string; title: string; right?: ReactNode; children: ReactNode; refreshing?: boolean; onRefresh?: () => void; bottom?: number }) {
  const s = useStyles();
  const { type } = useTheme();
  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={[s.content, { paddingBottom: bottom }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
    >
      <View style={s.head}>
        <View style={{ flex: 1 }}>
          {caption ? <Text style={type.caption}>{caption}</Text> : null}
          <Text style={type.title} accessibilityRole="header">{title}</Text>
        </View>
        {right}
      </View>
      {children}
    </ScrollView>
  );
}

const useStyles = makeStyles(({ c }) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  content: { padding: space.lg, paddingTop: space.md, maxWidth: 640, width: '100%', alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: space.xl, gap: space.md },
}));
