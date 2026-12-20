/**
 * Interactive first-run tour: spotlights real components (registered with useTourTarget) and shows a tooltip card
 * that stays inside the safe area. Progress is saved to `preferences.ui.mobileTour` via PATCH /api/me, with a
 * device fallback if that save fails. Not shown automatically to guests.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname, useRouter } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  AccessibilityInfo, Animated, BackHandler, Platform, StyleSheet, useWindowDimensions, View, type HostInstance, type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useI18n } from '@/i18n';
import { useMe, useUpdateMe } from '@/queries';
import { c } from '@/theme';
import { TOUR_STEPS, TOUR_VERSION } from './steps';

const LOCAL_KEY = 'td_mobile_tour_v1';
type Rect = { x: number; y: number; w: number; h: number };

interface Ctx {
  register: (id: string, ref: RefObject<HostInstance | null>) => () => void;
  registerScroller: (ref: RefObject<ScrollViewInstance | null>, getY: () => number) => () => void;
  start: () => void;
  maybeAutostart: () => void;
  active: boolean;
}
const TourCtx = createContext<Ctx>({ register: () => () => {}, registerScroller: () => () => {}, start: () => {}, maybeAutostart: () => {}, active: false });
export const useTour = () => useContext(TourCtx);

/** Attach to the View that a tour step should highlight. */
export function useTourTarget(id: string) {
  const ref = useRef<HostInstance>(null);
  const { register } = useTour();
  useEffect(() => register(id, ref), [id, register]);
  return { ref, collapsable: false } as const;
}

export function TourProvider({ children }: { children: ReactNode }) {
  const targets = useRef(new Map<string, RefObject<HostInstance | null>>());
  const scroller = useRef<{ ref: RefObject<ScrollViewInstance | null>; getY: () => number } | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const startedThisSession = useRef(false);
  const router = useRouter();
  const pathname = usePathname();
  const me = useMe();
  const update = useUpdateMe();
  const toast = useToast();
  const { t } = useI18n();

  const register = useCallback((id: string, ref: RefObject<HostInstance | null>) => {
    targets.current.set(id, ref);
    return () => { if (targets.current.get(id) === ref) targets.current.delete(id); };
  }, []);
  const registerScroller = useCallback((ref: RefObject<ScrollViewInstance | null>, getY: () => number) => {
    scroller.current = { ref, getY };
    return () => { if (scroller.current?.ref === ref) scroller.current = null; };
  }, []);

  const begin = useCallback(() => {
    startedThisSession.current = true;
    if (pathname !== '/') router.navigate('/(tabs)');
    setTimeout(() => setIndex(0), pathname !== '/' ? 450 : 0);
  }, [pathname, router]);

  const maybeAutostart = useCallback(async () => {
    const m = me.data;
    if (!m || !m.user.onboardingComplete || m.preferences.ui.mobileTour || startedThisSession.current) return;
    startedThisSession.current = true;
    const local = await AsyncStorage.getItem(LOCAL_KEY).catch(() => null);
    if (local) return;
    setTimeout(() => setIndex(0), 400);
  }, [me.data]);

  const end = useCallback((status: 'completed' | 'skipped') => {
    setIndex(null);
    const state = { status, version: TOUR_VERSION, at: new Date().toISOString() };
    AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(state)).catch(() => {});
    if (me.data) update.mutate({ ui: { mobileTour: state } });
    if (status === 'skipped') toast(t.tour.skipped);
  }, [me.data, update, toast, t]);

  const value = useMemo(() => ({ register, registerScroller, start: begin, maybeAutostart, active: index !== null }), [register, registerScroller, begin, maybeAutostart, index]);

  return (
    <TourCtx.Provider value={value}>
      {children}
      {index !== null && (
        <TourOverlay
          index={index}
          setIndex={setIndex}
          onEnd={end}
          measure={(id) => new Promise<Rect | null>((resolve) => {
            const node = targets.current.get(id)?.current;
            if (!node) return resolve(null);
            node.measureInWindow((x, y, w, h) => resolve(w > 0 && h > 0 ? { x, y, w, h } : null));
          })}
          scrollBy={(dy, animated) => {
            const s = scroller.current;
            if (!s?.ref.current) return false;
            s.ref.current.scrollTo({ y: Math.max(0, s.getY() + dy), animated });
            return true;
          }}
          hasTarget={(id) => !!targets.current.get(id)?.current}
        />
      )}
    </TourCtx.Provider>
  );
}

function TourOverlay({ index, setIndex, onEnd, measure, scrollBy, hasTarget }: {
  index: number; setIndex: (i: number) => void; onEnd: (s: 'completed' | 'skipped') => void;
  measure: (id: string) => Promise<Rect | null>; scrollBy: (dy: number, animated: boolean) => boolean; hasTarget: (id: string) => boolean;
}) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const [rect, setRect] = useState<Rect | null>(null);
  const [tipH, setTipH] = useState(0);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const fade = useRef(new Animated.Value(0)).current;
  const titleRef = useRef<HostInstance>(null);
  const step = TOUR_STEPS[index]!;
  const total = TOUR_STEPS.length;
  const last = index === total - 1;
  const copy = t.tour.steps[step.key];

  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setReduced); }, []);

  // Resolve target → scroll it into view → measure. Re-runs on step, size or orientation change.
  useEffect(() => {
    let cancelled = false;
    setReady(false);
    fade.setValue(0);
    (async () => {
      const id = step.target && hasTarget(step.target) ? step.target : step.fallback && hasTarget(step.fallback) ? step.fallback : undefined;
      if (!id) { if (!cancelled) { setRect(null); setReady(true); } return; }
      let r = await measure(id);
      if (r && step.inScroll) {
        const topBand = insets.top + 76;
        const bottomBand = H - insets.bottom - 96;
        const fits = r.y >= topBand && r.y + Math.min(r.h, H * 0.45) <= bottomBand;
        if (!fits && scrollBy(r.y - topBand, !reduced)) {
          await new Promise((res) => setTimeout(res, reduced ? 60 : 380));
          r = await measure(id);
        }
      }
      if (!cancelled) { setRect(r); setReady(true); }
    })();
    return () => { cancelled = true; };
  }, [index, W, H]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready) return;
    Animated.timing(fade, { toValue: 1, duration: reduced ? 0 : 180, useNativeDriver: Platform.OS !== 'web' }).start();
    AccessibilityInfo.announceForAccessibility(`${t.tour.stepOf(index + 1, total)}. ${copy.title}. ${copy.body}`);
    // Move screen-reader focus to the step title (web: DOM focus, as findNodeHandle doesn't exist there).
    const el = titleRef.current;
    if (el && Platform.OS === 'web') (el as unknown as { focus?: () => void }).focus?.();
    else if (el) AccessibilityInfo.sendAccessibilityEvent(el, 'focus');
  }, [ready, index]); // eslint-disable-line react-hooks/exhaustive-deps

  // Android back (or Escape on web) = skip the tour.
  useEffect(() => {
    if (Platform.OS === 'web') {
      const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onEnd('skipped'); };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { onEnd('skipped'); return true; });
    return () => sub.remove();
  }, [onEnd]);

  // Placement: below the target if it fits, else above; if neither fits, pin to the bottom and clip the spotlight.
  const pad = 8;
  const margin = 16;
  const safeTop = insets.top + 8;
  const safeBottom = H - insets.bottom - 8;
  let spot = rect ? { x: rect.x - pad, y: rect.y - pad, w: rect.w + pad * 2, h: rect.h + pad * 2 } : null;
  let tipTop = (H - tipH) / 2;
  if (spot) {
    spot = { ...spot, x: Math.max(4, spot.x), w: Math.min(spot.w, W - 8 - Math.max(4, spot.x)) };
    const below = spot.y + spot.h + 12;
    const above = spot.y - 12 - tipH;
    if (below + tipH <= safeBottom) tipTop = below;
    else if (above >= safeTop) tipTop = above;
    else {
      tipTop = safeBottom - tipH;
      const top = Math.max(spot.y, safeTop);
      spot = { ...spot, y: top, h: Math.max(48, tipTop - 12 - top) };
    }
    tipTop = Math.min(Math.max(tipTop, safeTop), safeBottom - tipH);
  }

  const next = () => (last ? onEnd('completed') : setIndex(index + 1));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Scrim with a cut-out made of four rectangles around the spotlight. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="auto" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {spot && ready ? (
          <>
            <View style={[styles.scrim, { left: 0, top: 0, right: 0, height: Math.max(0, spot.y) }]} />
            <View style={[styles.scrim, { left: 0, top: spot.y, width: Math.max(0, spot.x), height: spot.h }]} />
            <View style={[styles.scrim, { left: spot.x + spot.w, top: spot.y, right: 0, height: spot.h }]} />
            <View style={[styles.scrim, { left: 0, top: spot.y + spot.h, right: 0, bottom: 0 }]} />
            <View style={[styles.ring, { left: spot.x, top: spot.y, width: spot.w, height: spot.h }]} />
          </>
        ) : <View style={[styles.scrim, StyleSheet.absoluteFill]} />}
      </View>

      <Animated.View
        accessibilityViewIsModal
        onLayout={(e) => setTipH(e.nativeEvent.layout.height)}
        style={[styles.tip, { top: tipTop, left: margin, right: margin, opacity: ready ? fade : 0 }]}
      >
        <Text variant="caption" weight="semibold" color={c.primaryDark}>{t.tour.stepOf(index + 1, total)}</Text>
        <View ref={titleRef} accessible tabIndex={-1} style={{ marginTop: 4 }}><Text variant="h3" accessibilityRole="header">{copy.title}</Text></View>
        <Text variant="small" style={{ marginTop: 6 }}>{copy.body}</Text>
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {TOUR_STEPS.map((s, i) => <View key={s.key} style={[styles.dot, i === index && styles.dotOn]} />)}
        </View>
        <View style={styles.actions}>
          {!last && <Button label={t.tour.skip} variant="ghost" onPress={() => onEnd('skipped')} style={{ paddingHorizontal: 10 }} />}
          <View style={{ flex: 1 }} />
          {index > 0 && <Button label={t.common.back} variant="secondary" icon={<ArrowLeft size={18} color={c.title} />} onPress={() => setIndex(index - 1)} style={{ paddingHorizontal: 14 }} />}
          <Button label={last ? t.tour.finish : t.common.next} variant="dark" onPress={next}
            trailingIcon={last ? <Check size={18} color={c.white} /> : <ArrowRight size={18} color={c.white} />} style={{ paddingHorizontal: 16 }} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { position: 'absolute', backgroundColor: c.scrim },
  ring: { position: 'absolute', borderRadius: 22, borderWidth: 3, borderColor: c.primaryLight },
  tip: { position: 'absolute', backgroundColor: c.white, borderRadius: 24, padding: 18, maxWidth: 560, alignSelf: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12 },
  dots: { flexDirection: 'row', gap: 5, marginTop: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.primaryLighter },
  dotOn: { width: 18, backgroundColor: c.primary },
  actions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 14 },
});
