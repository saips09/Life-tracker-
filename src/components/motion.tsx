import { BlurView } from 'expo-blur';
import { ComponentRef, createContext, ReactNode, RefObject, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { Easing, interpolate, SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { makeStyles, radius, space, TAP, useTheme } from '../theme';
import { Icon, IconName } from './icons';
import { IconButton } from './ui';

/* ───────────────────────── Background scale behind sheets ───────────────────────── */

const BackdropCtx = createContext<SharedValue<number> | null>(null);

/**
 * Wraps the app. While a sheet is up the app behind it scales to 94% and rounds its
 * corners, then springs back on dismiss (skipped when the OS asks for reduced motion).
 */
export function SheetBackdrop({ children }: { children: ReactNode }) {
  const progress = useSharedValue(0);
  const { c } = useTheme();
  const style = useAnimatedStyle(() => ({
    flex: 1,
    overflow: 'hidden',
    borderRadius: interpolate(progress.value, [0, 1], [0, 24]),
    transform: [{ scale: interpolate(progress.value, [0, 1], [1, 0.94]) }],
  }));
  return (
    <BackdropCtx.Provider value={progress}>
      <View style={{ flex: 1, backgroundColor: c.scheme === 'dark' ? '#000' : '#1d1d1f' }}>
        <Animated.View style={style}>{children}</Animated.View>
      </View>
    </BackdropCtx.Provider>
  );
}

const useDuration = () => {
  const reduce = useReducedMotion();
  return (ms: number) => (reduce ? 0 : ms);
};

/* ───────────────────────── Bottom sheet ───────────────────────── */

export interface SheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  /** Shows a check button; called on tap. The parent then sets visible to false. */
  onConfirm?: () => void;
  confirmDisabled?: boolean;
  search?: { value: string; onChange: (v: string) => void; placeholder: string };
  /** Header-left button; defaults to X (close). */
  leading?: { icon: IconName; label: string; onPress: () => void };
  children: ReactNode;
}

/** Bottom sheet: title, optional search, X to close, check to confirm, swipe down to dismiss. */
export function Sheet({ visible, title, onClose, onConfirm, confirmDisabled, search, leading, children }: SheetProps) {
  const s = useStyles();
  const { c, type } = useTheme();
  const { height } = useWindowDimensions();
  const backdrop = useContext(BackdropCtx);
  const d = useDuration();
  const [mounted, setMounted] = useState(visible);
  const y = useSharedValue(height);
  const closing = useRef(false);

  const finish = useCallback((after?: () => void) => {
    setMounted(false);
    closing.current = false;
    after?.();
  }, []);

  const animateOut = useCallback(
    (after?: () => void) => {
      if (closing.current) return;
      closing.current = true;
      if (d(1) === 0) {
        // Reduced motion: no slide, just close.
        if (backdrop) backdrop.value = 0;
        y.value = height;
        finish(after);
        return;
      }
      if (backdrop) backdrop.value = withTiming(0, { duration: 240 });
      y.value = withTiming(height, { duration: 240, easing: Easing.in(Easing.quad) }, (done) => {
        if (done) scheduleOnRN(finish, after);
      });
    },
    [backdrop, d, finish, height, y],
  );

  const dismiss = useCallback(() => animateOut(onClose), [animateOut, onClose]);

  useEffect(() => {
    if (visible) {
      closing.current = false;
      setMounted(true);
      y.value = height;
      y.value = d(1) === 0 ? 0 : withSpring(0, { damping: 26, stiffness: 260, mass: 0.9 });
      if (backdrop) backdrop.value = withTiming(1, { duration: d(280) });
    } else if (mounted) {
      animateOut();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => {
      y.value = Math.max(0, e.translationY);
      if (backdrop) backdrop.value = interpolate(y.value, [0, 400], [1, 0], 'clamp');
    })
    .onEnd((e) => {
      if (e.translationY > 120 || e.velocityY > 900) scheduleOnRN(dismiss);
      else {
        y.value = withSpring(0, { damping: 24, stiffness: 260 });
        if (backdrop) backdrop.value = withTiming(1, { duration: 160 });
      }
    });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, height * 0.6], [1, 0], 'clamp') }));

  if (!mounted) return null;
  return (
    <Modal transparent visible onRequestClose={dismiss} statusBarTranslucent navigationBarTranslucent animationType="none">
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View style={[s.scrim, scrimStyle]}>
          <Pressable style={{ flex: 1 }} accessibilityLabel="Close" onPress={dismiss} />
        </Animated.View>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.kav} pointerEvents="box-none">
          <Animated.View style={[s.sheet, { maxHeight: height * 0.9 }, sheetStyle]} accessibilityViewIsModal>
            <GestureDetector gesture={pan}>
              <View style={s.head}>
                <View style={s.grabber} />
                <View style={s.titleRow}>
                  {leading ? (
                    <IconButton icon={leading.icon} label={leading.label} onPress={leading.onPress} tone="raised" />
                  ) : (
                    <IconButton icon="close" label="Close" onPress={dismiss} tone="raised" />
                  )}
                  <Text style={[type.strong, { flex: 1, textAlign: 'center' }]} numberOfLines={1} accessibilityRole="header">
                    {title}
                  </Text>
                  {onConfirm ? (
                    <IconButton icon="check" label="Done" onPress={onConfirm} tone="ink" disabled={confirmDisabled} />
                  ) : (
                    <View style={{ width: TAP }} />
                  )}
                </View>
                {search ? (
                  <View style={s.search}>
                    <Icon name="search" color={c.ink50} size={20} />
                    <TextInput
                      value={search.value}
                      onChangeText={search.onChange}
                      placeholder={search.placeholder}
                      placeholderTextColor={c.ink30}
                      style={s.searchInput}
                      autoCorrect={false}
                      returnKeyType="search"
                      accessibilityLabel={search.placeholder}
                    />
                    {search.value ? <IconButton icon="close" label="Clear search" onPress={() => search.onChange('')} /> : null}
                  </View>
                ) : null}
              </View>
            </GestureDetector>
            {children}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

/* ───────────────────────── Long-press quick actions ───────────────────────── */

export interface QuickAction {
  label: string;
  icon: IconName;
  destructive?: boolean;
  onPress: () => void;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface MenuState {
  rect: Rect;
  content: ReactNode;
  actions: QuickAction[];
}

const MenuCtx = createContext<{ show: (m: MenuState) => void; blurTarget: RefObject<ComponentRef<typeof View> | null> | null }>({ show: () => undefined, blurTarget: null });

/** Root host: blurs everything, lifts the pressed element slightly and lists its actions. */
export function QuickActionsHost({ children, blurTarget }: { children: ReactNode; blurTarget: RefObject<ComponentRef<typeof View> | null> }) {
  const s = useStyles();
  const { c, type } = useTheme();
  const { height } = useWindowDimensions();
  const d = useDuration();
  const [menu, setMenu] = useState<MenuState | null>(null);
  const p = useSharedValue(0);

  const show = useCallback(
    (m: MenuState) => {
      setMenu(m);
      p.value = 0;
      p.value = withTiming(1, { duration: d(200), easing: Easing.out(Easing.cubic) });
    },
    [d, p],
  );
  const hide = useCallback(() => {
    if (d(1) === 0) {
      p.value = 0;
      setMenu(null);
      return;
    }
    p.value = withTiming(0, { duration: 150 }, (done) => {
      if (done) scheduleOnRN(setMenu, null);
    });
  }, [d, p]);

  const fade = useAnimatedStyle(() => ({ opacity: p.value }));
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(p.value, [0, 1], [1, 1.04]) }] }));

  const menuBelow = menu ? menu.rect.y + menu.rect.height + 56 * menu.actions.length + 40 < height : true;

  return (
    <MenuCtx.Provider value={{ show, blurTarget }}>
      {children}
      {menu && (
        <Animated.View style={[s.fill, fade]}>
          <BlurView
            intensity={Platform.OS === 'android' ? 60 : 30}
            tint={c.scheme === 'dark' ? 'dark' : 'light'}
            blurMethod="dimezisBlurViewSdk31Plus"
            blurTarget={Platform.OS === 'android' ? blurTarget : undefined}
            style={s.fill}
          />
          <Pressable style={[s.fill, { backgroundColor: c.scrim, opacity: 0.35 }]} onPress={hide} accessibilityLabel="Close menu" />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: menu.rect.x, top: menu.rect.y, width: menu.rect.width }, lift]}>
            <View style={s.liftCard}>{menu.content}</View>
          </Animated.View>
          <View
            style={[
              s.menu,
              { left: menu.rect.x + menu.rect.width - 240 < 16 ? 16 : menu.rect.x + menu.rect.width - 240 },
              menuBelow ? { top: menu.rect.y + menu.rect.height + 14 } : { bottom: height - menu.rect.y + 14 },
            ]}
            accessibilityRole="menu"
          >
            {menu.actions.map((a, i) => (
              <Pressable
                key={a.label}
                accessibilityRole="menuitem"
                onPress={() => {
                  hide();
                  a.onPress();
                }}
                style={({ pressed }) => [s.menuItem, i > 0 && { borderTopWidth: 1, borderTopColor: c.ink07 }, pressed && { backgroundColor: c.section }]}
              >
                <Text style={[type.body, a.destructive && { color: c.bad }]}>{a.label}</Text>
                <Icon name={a.icon} color={a.destructive ? c.bad : c.ink} size={20} />
              </Pressable>
            ))}
          </View>
        </Animated.View>
      )}
    </MenuCtx.Provider>
  );
}

/**
 * A row that opens quick actions on long-press and reveals Delete on swipe-left.
 * `content` is rendered both in place and, lifted, above the blur.
 */
export function ActionRow({ content, actions, onPress, onDelete, label }: { content: ReactNode; actions: QuickAction[]; onPress?: () => void; onDelete?: () => void; label: string }) {
  const s = useStyles();
  const { c, type } = useTheme();
  const { show } = useContext(MenuCtx);
  const ref = useRef<ComponentRef<typeof View>>(null);

  const longPress = () =>
    ref.current?.measureInWindow((x: number, y: number, width: number, height: number) => show({ rect: { x, y, width, height }, content, actions }));

  const row = (
    <Pressable
      ref={ref}
      onPress={onPress}
      onLongPress={longPress}
      delayLongPress={350}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      accessibilityHint="Long-press for edit, duplicate and delete"
      accessibilityActions={[{ name: 'longpress', label: 'Show actions' }, ...(onDelete ? [{ name: 'delete', label: 'Delete' }] : [])]}
      onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'delete' ? onDelete?.() : longPress())}
      style={({ pressed }) => [s.rowBase, pressed && { backgroundColor: c.section }]}
    >
      {content}
    </Pressable>
  );
  if (!onDelete) return row;
  return (
    <ReanimatedSwipeable
      friction={1.6}
      rightThreshold={48}
      overshootRight={false}
      renderRightActions={(_p, _t, methods) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Delete ${label}`}
          onPress={() => {
            methods.close();
            onDelete();
          }}
          style={s.swipeDelete}
        >
          <Icon name="trash" color="#fff" size={22} />
          <Text style={[type.small, { color: '#fff', fontWeight: '600' }]}>Delete</Text>
        </Pressable>
      )}
    >
      {row}
    </ReanimatedSwipeable>
  );
}

/* ───────────────────────── Push screen with swipe-back parallax ───────────────────────── */

/**
 * Renders `base`, and `top` pushed over it when present. The top screen slides in from
 * the right while the base shifts left 35%; an edge swipe to the right pops it.
 */
export function Stack({ base, top, onPop, gestureEnabled }: { base: ReactNode; top: ReactNode | null; onPop: () => void; gestureEnabled: boolean }) {
  const { width } = useWindowDimensions();
  const { c } = useTheme();
  const d = useDuration();
  const p = useSharedValue(0);
  const [shown, setShown] = useState<ReactNode | null>(top);

  useEffect(() => {
    if (top) {
      setShown(top);
      p.value = withTiming(1, { duration: d(320), easing: Easing.out(Easing.cubic) });
    } else if (shown) {
      if (d(1) === 0) {
        p.value = 0;
        setShown(null);
      } else {
        p.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) }, (done) => {
          if (done) scheduleOnRN(setShown, null);
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [top]);

  const pan = Gesture.Pan()
    .enabled(gestureEnabled)
    .activeOffsetX(12)
    .failOffsetY([-14, 14])
    .onUpdate((e) => {
      p.value = 1 - Math.min(1, Math.max(0, e.translationX) / width);
    })
    .onEnd((e) => {
      if (e.translationX > width * 0.33 || e.velocityX > 700) {
        p.value = withTiming(0, { duration: 200 }, (done) => {
          if (done) scheduleOnRN(onPop);
        });
      } else p.value = withSpring(1, { damping: 26, stiffness: 280 });
    });

  const baseStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -0.35 * width * p.value }] }));
  const dimStyle = useAnimatedStyle(() => ({ opacity: p.value * 0.12 }));
  const topStyle = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - p.value) * width }] }));

  return (
    <View style={{ flex: 1 }}>
      <Animated.View style={[{ flex: 1 }, baseStyle]}>{base}</Animated.View>
      {shown ? (
        <>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000' }, dimStyle]} />
          <GestureDetector gesture={pan}>
            <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.bg, boxShadow: '-8px 0px 24px rgba(0,0,0,0.12)' }, topStyle]}>
              {shown}
            </Animated.View>
          </GestureDetector>
        </>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ c, shadow }) => ({
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.scrim },
  kav: { flex: 1, justifyContent: 'flex-end' },
  sheet: { backgroundColor: c.bg, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, boxShadow: shadow.lg, paddingBottom: space.xl, overflow: 'hidden' },
  head: { paddingHorizontal: space.lg, paddingBottom: space.md, backgroundColor: c.bg },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.ink14, marginTop: space.sm, marginBottom: space.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: TAP },
  search: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: c.section, borderRadius: radius.chip, paddingLeft: space.md, marginTop: space.md, minHeight: 48, boxShadow: shadow.inset },
  searchInput: { flex: 1, fontSize: 17, color: c.ink, minHeight: 48, outlineWidth: 0 },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  liftCard: { backgroundColor: c.card, borderRadius: radius.chip, boxShadow: shadow.lg, overflow: 'hidden' },
  menu: { position: 'absolute', width: 240, backgroundColor: c.card, borderRadius: radius.chip + 2, boxShadow: shadow.lg, overflow: 'hidden' },
  menuItem: { minHeight: 52, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowBase: { backgroundColor: c.card },
  swipeDelete: { width: 96, backgroundColor: c.bad, alignItems: 'center', justifyContent: 'center', gap: 2 },
}));
