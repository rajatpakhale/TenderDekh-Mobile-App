import { useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Check, CloudOff, TriangleAlert, X } from 'lucide-react-native';
import { ApiError, NetworkError } from '@/api';
import { useI18n } from '@/i18n';
import { c, r, shadow, touch } from '@/theme';
import { Button } from './Button';
import { Text } from './Text';

export function Card({ children, style, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  return <View style={[styles.card, padded && { padding: 16 }, style]}>{children}</View>;
}

/** Icon on a tinted rounded square (corners scale with size, like the app's cards and tiles). */
export function IconTile({ children, bg = c.primaryLightest, size = 44 }: { children: ReactNode; bg?: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: Math.round(size * 0.32), backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>{children}</View>;
}

/** Toggle chip with selected state (multi-select options, quick filters). */
/** Toggle chip (exposed as a checkbox). With `removable` it is a plain button that clears an active filter. */
export function Chip({ label, selected, onPress, icon, accessibilityLabel, removable }: { label: string; selected: boolean; onPress: () => void; icon?: ReactNode; accessibilityLabel?: string; removable?: boolean }) {
  return (
    <Pressable
      accessibilityRole={removable ? 'button' : 'checkbox'}
      aria-checked={removable ? undefined : selected}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected ? styles.chipOn : { backgroundColor: pressed ? c.primaryLightest : c.white }]}
    >
      {removable ? <X size={16} color={c.white} /> : selected ? <Check size={16} color={c.white} /> : icon}
      <Text variant="small" weight="semibold" color={selected ? c.white : c.title}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, tone = 'primary', icon }: { label: string; tone?: 'primary' | 'positive' | 'attention' | 'danger' | 'muted'; icon?: ReactNode }) {
  const t = {
    primary: [c.primaryLighter, c.primaryDark], positive: [c.secondaryLighter, c.secondaryDark], attention: [c.tertiaryLightest, c.tertiaryDark],
    danger: [c.errorLightest, c.errorDark], muted: ['#EEF1F7', c.body],
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t[0] }]}>
      {icon}
      <Text variant="caption" weight="semibold" color={t[1]}>{label}</Text>
    </View>
  );
}

export function Skeleton({ h = 16, w = '100%', radius = 8, style }: { h?: number; w?: number | `${number}%`; radius?: number; style?: StyleProp<ViewStyle> }) {
  const o = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (reduced) return;
      loop = Animated.loop(Animated.sequence([
        Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(o, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]));
      loop.start();
    });
    return () => loop?.stop();
  }, [o]);
  return <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ height: h, width: w, borderRadius: radius, backgroundColor: c.primaryLighter, opacity: o }, style]} />;
}

export function TenderCardSkeleton() {
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}><Skeleton w={64} h={22} radius={11} /><Skeleton w={96} h={22} radius={11} /></View>
      <Skeleton h={18} w="85%" />
      <Skeleton h={14} w="55%" />
      <View style={{ flexDirection: 'row', gap: 10 }}><Skeleton h={44} w="31%" /><Skeleton h={44} w="31%" /><Skeleton h={44} w="31%" /></View>
    </Card>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 32, gap: 10 }}>
      <IconTile size={56}>{icon}</IconTile>
      <Text variant="h3" style={{ textAlign: 'center' }} accessibilityRole="header">{title}</Text>
      {body && <Text variant="small" style={{ textAlign: 'center', maxWidth: 300 }}>{body}</Text>}
      {action && <View style={{ marginTop: 6 }}>{action}</View>}
    </Card>
  );
}

/** Distinguishes connection problems from API errors, without inventing details. */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useI18n();
  const offline = error instanceof NetworkError;
  const server = error instanceof ApiError && error.status >= 500;
  return (
    <EmptyState
      icon={offline ? <CloudOff size={26} color={c.primaryDark} /> : <TriangleAlert size={26} color={c.tertiaryDark} />}
      title={offline ? t.states.offlineTitle : t.states.errorTitle}
      body={offline ? t.states.offlineBody : server ? t.states.serverError : t.states.errorBody}
      action={onRetry && <Button label={t.common.retry} variant="secondary" onPress={onRetry} />}
    />
  );
}

export function Loading() {
  const { t } = useI18n();
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}><ActivityIndicator color={c.primary} size="large" accessibilityLabel={t.common.loading} /></View>;
}

export function Banner({ tone = 'info', icon, children }: { tone?: 'info' | 'attention' | 'danger' | 'positive'; icon?: ReactNode; children: ReactNode }) {
  const t = { info: [c.primaryLightest, c.primaryLighter], attention: [c.tertiaryLightest, '#FCD5AC'], danger: [c.errorLightest, '#FECACA'], positive: [c.secondaryLightest, c.secondaryLighter] }[tone];
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', backgroundColor: t[0], borderColor: t[1], borderWidth: 1, borderRadius: 18, padding: 12 }}>
      {icon}
      <View style={{ flex: 1 }}>{typeof children === 'string' ? <Text variant="small">{children}</Text> : children}</View>
    </View>
  );
}

/** Segmented control (e.g. Tracked / Pipeline). */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <View accessibilityRole="tablist" style={styles.segment}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="tab" aria-selected={on} onPress={() => onChange(o.value)}
            style={[styles.segmentItem, on && { backgroundColor: c.title }]}>
            <Text variant="label" color={on ? c.white : c.title} numberOfLines={1}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: c.white, borderRadius: r.card, ...shadow },
  chip: {
    minHeight: touch, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: r.pill,
    borderWidth: 1, borderColor: c.primaryLighter,
  },
  chipOn: { backgroundColor: c.title, borderColor: c.title },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 3, borderRadius: r.pill, alignSelf: 'flex-start' },
  segment: { flexDirection: 'row', backgroundColor: c.white, borderRadius: r.pill, padding: 4, ...shadow },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: r.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
});
