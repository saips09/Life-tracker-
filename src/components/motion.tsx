import { BlurView } from 'expo-blur';
import {
  ComponentRef,
  createContext,
  Fragment,
  ReactNode,
  RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { Easing, interpolate, SharedValue, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { makeStyles, radius, space, TAP, useTheme } from '../theme';
import { haptic, PressScale, useMotion } from './anim';
import { Icon, IconName } from './icons';
import { IconButton } from './ui';

/* ───────────────────────── Android back button ───────────────────────── */

/**
 * While `active`, the hardware back button (and the back gesture) calls `handler`
 * instead of leaving the app. The most recently activated handler wins, which matches
 * what is on top: a menu over a sheet over a pushed screen over the tabs.
 */
export function useBack(active: boolean, handler: () => void) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!active || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      ref.current();
      return true;
    });
    return () => sub.remove();
  }, [active]);
}

/* ───────────────────────── Overlay portal ───────────────────────── */

const OverlayCtx = createContext<{ set: (id: string, node: ReactNode | null) => void } | null>(null);

/**
 * Renders sheets and other overlays above the app, outside the view that scales down
 * behind a sheet. Sheets used to be RN Modals; on Android a Modal is a separate window,
 * which broke keyboard avoidance under edge-to-edge and needed its own gesture root.
 */
export function OverlayHost({ children }: { children: ReactNode }) {
  const [nodes, setNodes] = useState<[string, ReactNode][]>([]);
  const set = useCallback((id: string, node: ReactNode | null) => {
    setNodes((list) => {
      const i = list.findIndex(([k]) => k === id);
      if (node === null) return i < 0 ? list : list.filter(([k]) => k !== id);
      if (i < 0) return [...list, [id, node]];
      const next = list.slice();
      next[i] = [id, node];
      return next;
    });
  }, []);
  const ctx = useMemo(() => ({ set }), [set]);
  const covered = nodes.length > 0;
  return (
    <OverlayCtx.Provider value={ctx}>
      {/* While a sheet is up, screen readers (and UI tests) only see the sheet. */}
      <View style={{ flex: 1 }} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={covered}>
        {children}
      </View>
      {nodes.map(([k, n]) => (
        <Fragment key={k}>{n}</Fragment>
      ))}
    </OverlayCtx.Provider>
  );
}

/** Renders its children in the nearest OverlayHost. */
export function Portal({ children }: { children: ReactNode }) {
  const id = useId();
  const ctx = useContext(OverlayCtx);
  useLayoutEffect(() => {
    ctx?.set(id, children);
  });
  useEffect(() => () => ctx?.set(id, null), [ctx, id]);
  return ctx ? null : <>{children}</>;
}

/* ───────────────────────── Background scale behind sheets ───────────────────────── */

const BackdropCtx = createContext<SharedValue<number> | null>(null);

/**
 * Wraps the app. While a sheet is up the app behind it scales to 94 % and rounds its
 * corners, then springs back on dismiss. Only transform and opacity animate per frame;
 * the corner radius flips once, so Android does not re-clip the whole app every frame.
 */
export function SheetBackdrop({ children }: { children: ReactNode }) {
  const progress = useSharedValue(0);
  const { c } = useTheme();
  const style = useAnimatedStyle(() => ({
    borderRadius: progress.value > 0.02 ? 24 : 0,
    transform: [{ scale: interpolate(progress.value, [0, 1], [1, 0.94]) }, { translateY: interpolate(progress.value, [0, 1], [0, 10]) }],
  }));
  return (
    <BackdropCtx.Provider value={progress}>
      <View style={{ flex: 1, backgroundColor: c.scheme === 'dark' ? '#000' : '#1d1d1f' }}>
        <Animated.View style={[{ flex: 1, overflow: 'hidden' }, style]}>{children}</Animated.View>
      </View>
    </BackdropCtx.Provider>
  );
}

/* ───────────────────────── Bottom sheet ───────────────────────── */

export interface SheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  /** Shows a check button; called on tap. The parent then sets visible to false. */
  onConfirm?: () => void;
  confirmDisabled?: boolean;
  search?: { value: string; onChange: (v: string) => void; placeholder: string; testID?: string };
  /** Header-left button; defaults to X (close). */
  leading?: { icon: IconName; label: string; onPress: () => void };
  /** Pinned under the content and above the keyboard (e.g. a chat composer). */
  footer?: ReactNode;
  /** Sheet height as a share of the screen when it should not size to its content. */
  fixedHeight?: number;
  testID?: string;
  children: ReactNode;
}

/**
 * Bottom sheet: title, optional search, X to close, check to confirm. Springs up, swipe
 * the header down to dismiss, Android back closes it, and it rides above the keyboard.
 */
export function Sheet({ visible, title, onClose, onConfirm, confirmDisabled, search, leading, footer, fixedHeight, testID, children }: SheetProps) {
  const s = useStyles();
  const { c, type } = useTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const backdrop = useContext(BackdropCtx);
  const m = useMotion();
  const kb = useReanimatedKeyboardAnimation();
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
      const ms = m.d(230);
      if (backdrop) backdrop.value = withTiming(0, { duration: ms });
      y.value = withTiming(height, { duration: ms, easing: Easing.in(Easing.quad) }, (done) => {
        if (done) scheduleOnRN(finish, after);
      });
    },
    [backdrop, m, finish, height, y],
  );

  const dismiss = useCallback(() => animateOut(onClose), [animateOut, onClose]);

  useEffect(() => {
    if (visible) {
      closing.current = false;
      setMounted(true);
      y.value = height;
      y.value = m.spring(0, { damping: 24, stiffness: 240, mass: 0.9 });
      if (backdrop) backdrop.value = withTiming(1, { duration: m.d(300), easing: Easing.out(Easing.cubic) });
    } else if (mounted) {
      animateOut();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useBack(mounted && visible, dismiss);

  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => {
      // rubber-band upward, follow the finger downward
      y.value = e.translationY > 0 ? e.translationY : e.translationY / 6;
      if (backdrop) backdrop.value = interpolate(y.value, [0, 400], [1, 0], 'clamp');
    })
    .onEnd((e) => {
      if (e.translationY > 120 || e.velocityY > 900) scheduleOnRN(dismiss);
      else {
        y.value = withSpring(0, { damping: 22, stiffness: 260 });
        if (backdrop) backdrop.value = withTiming(1, { duration: 160 });
      }
    });

  const maxH = height - insets.top - space.md;
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value + kb.height.value }],
    maxHeight: maxH + kb.height.value,
    paddingBottom: interpolate(kb.progress.value, [0, 1], [Math.max(insets.bottom, space.md) + space.sm, space.sm]),
  }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, height * 0.6], [1, 0], 'clamp') }));

  if (!mounted) return null;
  return (
    <Portal>
      <View style={StyleSheet.absoluteFill} testID={testID}>
        <Animated.View style={[s.scrim, scrimStyle]}>
          <Pressable style={{ flex: 1 }} accessibilityLabel="Close" onPress={dismiss} />
        </Animated.View>
        <Animated.View style={[s.sheet, fixedHeight ? { height: Math.min(maxH, height * fixedHeight) } : null, sheetStyle]} accessibilityViewIsModal>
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
                {onConfirm ? <IconButton icon="check" label="Done" onPress={onConfirm} tone="ink" disabled={confirmDisabled} /> : <View style={{ width: TAP }} />}
              </View>
              {search ? (
                <View style={s.search}>
                  <Icon name="search" color={c.ink50} size={20} />
                  <TextInput
                    testID={search.testID}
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
          <View style={fixedHeight ? { flex: 1 } : { flexShrink: 1 }}>{children}</View>
          {footer}
        </Animated.View>
      </View>
    </Portal>
  );
}

/** ScrollView for sheet bodies: keeps taps on buttons while the keyboard is up. */
export function SheetScroll({ children, padded = true }: { children: ReactNode; padded?: boolean }) {
  return (
    <ScrollView style={padded ? { paddingHorizontal: space.lg } : undefined} contentContainerStyle={{ paddingBottom: space.lg }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      {children}
    </ScrollView>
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

/** Real blur needs RenderEffect (Android 12+); older Android gets a deeper dim instead. */
export const canBlur = Platform.OS !== 'android' || (typeof Platform.Version === 'number' && Platform.Version >= 31);

/** Root host: blurs everything, lifts the pressed element slightly and lists its actions. */
export function QuickActionsHost({ children, blurTarget }: { children: ReactNode; blurTarget: RefObject<ComponentRef<typeof View> | null> }) {
  const s = useStyles();
  const { c, type } = useTheme();
  const { height } = useWindowDimensions();
  const m = useMotion();
  const [menu, setMenu] = useState<MenuState | null>(null);
  const p = useSharedValue(0);

  const show = useCallback(
    (next: MenuState) => {
      haptic.heavy();
      setMenu(next);
      p.value = 0;
      p.value = m.spring(1, { damping: 16, stiffness: 260, mass: 0.7 });
    },
    [m, p],
  );
  const hide = useCallback(() => {
    p.value = withTiming(0, { duration: m.d(150) }, (done) => {
      if (done) scheduleOnRN(setMenu, null);
    });
  }, [m, p]);

  useBack(!!menu, hide);

  const fade = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value) }));
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(p.value, [0, 1], [1, 1.04]) }] }));
  const pop = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value), transform: [{ scale: interpolate(p.value, [0, 1], [0.85, 1]) }, { translateY: interpolate(p.value, [0, 1], [-8, 0]) }] }));

  const menuBelow = menu ? menu.rect.y + menu.rect.height + 56 * menu.actions.length + 40 < height : true;

  return (
    <MenuCtx.Provider value={{ show, blurTarget }}>
      {children}
      {menu && (
        <Animated.View style={[s.fill, fade]}>
          {canBlur ? (
            <BlurView
              intensity={Platform.OS === 'android' ? 60 : 30}
              tint={c.scheme === 'dark' ? 'dark' : 'light'}
              blurMethod="dimezisBlurViewSdk31Plus"
              blurTarget={Platform.OS === 'android' ? blurTarget : undefined}
              style={s.fill}
            />
          ) : null}
          <Pressable style={[s.fill, { backgroundColor: c.scrim, opacity: canBlur ? 0.35 : 1 }]} onPress={hide} accessibilityLabel="Close menu" />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: menu.rect.x, top: menu.rect.y, width: menu.rect.width }, lift]}>
            <View style={s.liftCard}>{menu.content}</View>
          </Animated.View>
          <Animated.View
            style={[
              s.menu,
              { left: menu.rect.x + menu.rect.width - 240 < 16 ? 16 : menu.rect.x + menu.rect.width - 240 },
              menuBelow ? { top: menu.rect.y + menu.rect.height + 14, transformOrigin: 'top right' } : { bottom: height - menu.rect.y + 14, transformOrigin: 'bottom right' },
              pop,
            ]}
            accessibilityRole="menu"
          >
            {menu.actions.map((a, i) => (
              <Pressable
                key={a.label}
                accessibilityRole="menuitem"
                android_ripple={{ color: c.ink14 }}
                onPress={() => {
                  hide();
                  a.onPress();
                }}
                style={({ pressed }) => [s.menuItem, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.ink14 }, pressed && Platform.OS === 'ios' && { backgroundColor: c.section }]}
              >
                <Text style={[type.body, a.destructive && { color: c.bad }]}>{a.label}</Text>
                <Icon name={a.icon} color={a.destructive ? c.bad : c.ink} size={20} />
              </Pressable>
            ))}
          </Animated.View>
        </Animated.View>
      )}
    </MenuCtx.Provider>
  );
}

/**
 * A row that opens quick actions on long-press and reveals Delete on swipe-left.
 * `content` is rendered both in place and, lifted, above the blur.
 */
export function ActionRow({ content, actions, onPress, onDelete, label, testID }: { content: ReactNode; actions: QuickAction[]; onPress?: () => void; onDelete?: () => void; label: string; testID?: string }) {
  const s = useStyles();
  const { c, type } = useTheme();
  const { show } = useContext(MenuCtx);
  const ref = useRef<ComponentRef<typeof View>>(null);

  const longPress = () =>
    ref.current?.measureInWindow((x: number, y: number, width: number, height: number) => show({ rect: { x, y, width, height }, content, actions }));

  const row = (
    <Pressable
      ref={ref}
      testID={testID}
      onPress={onPress}
      onLongPress={longPress}
      delayLongPress={350}
      android_ripple={{ color: c.ink07 }}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      accessibilityHint="Long-press for edit, duplicate and delete"
      accessibilityActions={[{ name: 'longpress', label: 'Show actions' }, ...(onDelete ? [{ name: 'delete', label: 'Delete' }] : [])]}
      onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'delete' ? onDelete?.() : longPress())}
      style={({ pressed }) => [s.rowBase, pressed && Platform.OS === 'ios' && { backgroundColor: c.section }]}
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
      renderRightActions={(progress, _t, methods) => (
        <SwipeAction progress={progress}>
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={`Delete ${label}`}
          ripple="rgba(255,255,255,0.3)"
          onPress={() => {
            haptic.warn();
            methods.close();
            onDelete();
          }}
          style={s.swipeDelete}
        >
          <Icon name="trash" color="#fff" size={22} />
          <Text style={[type.small, { color: '#fff', fontWeight: '600' }]}>Delete</Text>
        </PressScale>
        </SwipeAction>
      )}
    >
      {row}
    </ReanimatedSwipeable>
  );
}

/**
 * The red Delete action sits behind the row. Keep it invisible until the row is actually
 * swiped, so it never shows through while a row fades in or out.
 */
function SwipeAction({ progress, children }: { progress: SharedValue<number>; children: ReactNode }) {
  const a = useAnimatedStyle(() => ({ opacity: progress.value > 0.01 ? 1 : 0 }));
  return <Animated.View style={[{ flexDirection: 'row' }, a]}>{children}</Animated.View>;
}

/* ───────────────────────── Push screen with swipe-back parallax ───────────────────────── */

/**
 * Renders `base`, and `top` pushed over it when present. The top screen slides in from
 * the right while the base shifts left 35 %; an edge swipe to the right pops it, and so
 * does Android back when `onBack` is given (the session screen handles back itself).
 */
export function Stack({ base, top, onPop, onBack, gestureEnabled }: { base: ReactNode; top: ReactNode | null; onPop: () => void; onBack?: () => void; gestureEnabled: boolean }) {
  const { width } = useWindowDimensions();
  const { c } = useTheme();
  const m = useMotion();
  const p = useSharedValue(0);
  const [shown, setShown] = useState<ReactNode | null>(top);

  useEffect(() => {
    if (top) {
      setShown(top);
      p.value = withTiming(1, { duration: m.d(340), easing: Easing.out(Easing.exp) });
    } else if (shown) {
      p.value = withTiming(0, { duration: m.d(260), easing: Easing.out(Easing.cubic) }, (done) => {
        if (done) scheduleOnRN(setShown, null);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [top]);

  useBack(!!top && !!onBack, () => onBack?.());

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
      <Animated.View style={[{ flex: 1 }, baseStyle]} pointerEvents={shown ? 'none' : 'auto'}>
        {base}
      </Animated.View>
      {shown ? (
        <>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, dimStyle]} />
          <GestureDetector gesture={pan}>
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg, boxShadow: '-8px 0px 24px rgba(0,0,0,0.12)' }, topStyle]}>{shown}</Animated.View>
          </GestureDetector>
        </>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ c, shadow }) => ({
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.scrim },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.bg, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, boxShadow: shadow.lg, overflow: 'hidden' },
  head: { paddingHorizontal: space.lg, paddingBottom: space.md, backgroundColor: c.bg },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.ink14, marginTop: space.sm, marginBottom: space.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: TAP },
  search: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: c.section, borderRadius: radius.chip, paddingLeft: space.md, marginTop: space.md, minHeight: 48, boxShadow: shadow.inset },
  searchInput: { flex: 1, fontSize: 17, color: c.ink, minHeight: 48, paddingVertical: 0, includeFontPadding: false },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  liftCard: { backgroundColor: c.card, borderRadius: radius.chip, boxShadow: shadow.lg, overflow: 'hidden' },
  menu: { position: 'absolute', width: 240, backgroundColor: c.card, borderRadius: radius.chip + 2, boxShadow: shadow.lg, overflow: 'hidden' },
  menuItem: { minHeight: 52, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowBase: { backgroundColor: c.card },
  swipeDelete: { width: 96, backgroundColor: c.bad, alignItems: 'center', justifyContent: 'center', gap: 2 },
}));
