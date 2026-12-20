import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo, Animated, BackHandler, Easing, PanResponder, Platform, Pressable, StyleSheet, useWindowDimensions, View,
  type NativeScrollEvent, type NativeSyntheticEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useI18n } from '@/i18n';
import { c } from '@/theme';
import { IconButton } from './Button';

/** Share of the screen the sheet covers when it first opens. */
const OPEN_SHARE = 0.78;
const native = Platform.OS !== 'web';

type SheetApi = {
  close: () => void;
  expanded: boolean;
  /** Spread onto the sheet's list: the first scroll takes the sheet to full screen. */
  scrollProps: { onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void; scrollEventThrottle: number };
  /** Extra bottom padding the list needs while part of the sheet is below the screen edge. */
  hiddenBottom: number;
};
const Ctx = createContext<SheetApi | null>(null);
export function useRouteSheet() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useRouteSheet must be used inside <RouteSheet>');
  return v;
}

/**
 * A screen shown as a bottom sheet over the previous screen. Register its route with
 * `presentation: 'transparentModal', animation: 'none'` so the screen below stays visible.
 * It slides up to 78% of the screen, goes full screen on the first scroll, and slides down
 * before the route is popped (Close, Android back, Escape on web, tapping the dimmed backdrop,
 * or dragging the handle down).
 */
export function RouteSheet({ children, label }: { children: ReactNode; label: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const { height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fullY = insets.top;
  const openY = Math.round(H * (1 - OPEN_SHARE));
  const y = useRef(new Animated.Value(H)).current;
  const [expanded, setExpanded] = useState(false);
  const state = useRef({ expanded: false, closing: false, reduce: false, at: H });

  useEffect(() => {
    const id = y.addListener(({ value }) => { state.current.at = value; });
    return () => y.removeListener(id);
  }, [y]);

  const animate = useCallback((to: number, ms: number, done?: () => void) => {
    Animated.timing(y, {
      toValue: to, duration: state.current.reduce ? 0 : ms, useNativeDriver: native,
      easing: to >= H ? Easing.in(Easing.cubic) : Easing.out(Easing.cubic),
    }).start(({ finished }) => { if (finished) done?.(); });
  }, [y, H]);

  const setFull = useCallback((full: boolean) => {
    state.current.expanded = full;
    setExpanded(full);
    animate(full ? fullY : openY, 260);
  }, [animate, fullY, openY]);

  const close = useCallback(() => {
    if (state.current.closing) return;
    state.current.closing = true;
    animate(H, 220, () => (router.canGoBack() ? router.back() : router.replace('/(tabs)')));
  }, [animate, H, router]);

  // Slide in on mount (instantly when the person asked the system to reduce motion).
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduce) => {
      if (!alive) return;
      state.current.reduce = !!reduce;
      animate(openY, 340);
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the resting position right if the window size changes (rotation, browser resize).
  useEffect(() => {
    if (state.current.closing || state.current.at >= H - 1) return;
    y.setValue(state.current.expanded ? fullY : openY);
  }, [H, fullY, openY, y]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; });
      return () => sub.remove();
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }
  }, [close]);

  const pan = useMemo(() => {
    let base = 0;
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderGrant: () => { y.stopAnimation(); base = state.current.at; },
      onPanResponderMove: (_e, g) => y.setValue(Math.max(fullY, base + g.dy)),
      onPanResponderRelease: (_e, g) => {
        const pos = base + g.dy;
        if (g.vy > 1 || pos > openY + 110) close();
        else if (g.vy < -0.5 || pos < (fullY + openY) / 2) setFull(true);
        else setFull(false);
      },
      onPanResponderTerminate: () => setFull(state.current.expanded),
    });
  }, [y, fullY, openY, close, setFull]);

  const api = useMemo<SheetApi>(() => ({
    close,
    expanded,
    hiddenBottom: expanded ? 0 : openY - fullY,
    scrollProps: {
      scrollEventThrottle: 32,
      onScroll: (e) => { if (!state.current.expanded && !state.current.closing && e.nativeEvent.contentOffset.y > 4) setFull(true); },
    },
  }), [close, expanded, openY, fullY, setFull]);

  const backdrop = y.interpolate({ inputRange: [fullY, H], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim, opacity: backdrop }]}>
        <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel={t.common.close} accessible={false} />
      </Animated.View>
      <Animated.View
        style={[styles.sheet, { height: H - fullY, transform: [{ translateY: y }] }]}
        accessibilityViewIsModal aria-modal accessibilityLabel={label} testID="route-sheet"
      >
        <View {...pan.panHandlers} style={styles.top}>
          <View style={styles.grabber} />
          <View style={styles.closeRow}>
            <IconButton label={t.common.close} filled onPress={close}><X size={20} color={c.title} /></IconButton>
          </View>
        </View>
        <Ctx.Provider value={api}>
          <View style={{ flex: 1 }}>{children}</View>
        </Ctx.Provider>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: c.canvas,
    borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden',
    shadowColor: '#0B1528', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: -6 }, elevation: 16,
  },
  top: { paddingTop: 8, paddingHorizontal: 16, paddingBottom: 4 },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: c.primaryLighter },
  closeRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: -2 },
});
