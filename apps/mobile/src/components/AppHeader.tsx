import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { ArrowLeft, Bell, Landmark } from 'lucide-react-native';
import { useI18n, type Lang } from '@/i18n';
import { useAlerts } from '@/queries';
import { useTourTarget } from '@/tour/Tour';
import { c, r, shadow } from '@/theme';
import { IconButton } from './ui/Button';
import { Text } from './ui/Text';

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessibilityRole="header" accessibilityLabel="TenderDekho">
      <View style={styles.logoMark}><Landmark size={20} color={c.white} /></View>
      {!compact && (
        <Text variant="h3" style={{ fontSize: 18 }}>Tender<Text variant="h3" color={c.primary} style={{ fontSize: 18 }}>Dekho</Text></Text>
      )}
    </View>
  );
}

/** EN / मराठी segmented switch. Changing language keeps the current screen, filters and form input. */
export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  const opts: { value: Lang; label: string; a11y: string }[] = [
    { value: 'en', label: 'EN', a11y: 'English' },
    { value: 'mr', label: 'मराठी', a11y: 'मराठी (Marathi)' },
  ];
  return (
    <View style={styles.lang} accessibilityRole="radiogroup" accessibilityLabel={t.lang.label}>
      {opts.map((o) => {
        const on = lang === o.value;
        return (
          <Pressable key={o.value} onPress={() => setLang(o.value)} accessibilityRole="radio" aria-checked={on} accessibilityLabel={o.a11y}
            hitSlop={{ top: 6, bottom: 6 }}
            style={[styles.langItem, on && { backgroundColor: c.title }]}>
            <Text variant="caption" weight="bold" color={on ? c.white : c.title}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Compact app header: logo, language switch and alerts bell. Profile lives in the bottom tab bar. */
export function AppHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useI18n();
  const alerts = useAlerts();
  const bell = useTourTarget('header-bell');
  const hasAlerts = (alerts.data?.items.length ?? 0) > 0;
  const { width, fontScale } = useWindowDimensions();
  // Logo, language switch and bell don't fit side by side on the smallest phones: show only the logo mark there.
  const compact = width * Math.min(1, 1 / fontScale) < 340;
  return (
    <View style={styles.header}>
      <Logo compact={compact} />
      <View style={{ flex: 1 }} />
      <LanguageSwitcher />
      <View {...bell}>
        <IconButton label={hasAlerts ? `${t.nav.alerts} (${alerts.data!.items.length})` : t.nav.alerts} filled badge={hasAlerts}
          onPress={() => { if (pathname !== '/alerts') router.push('/alerts'); }}>
          <Bell size={20} color={c.title} />
        </IconButton>
      </View>
    </View>
  );
}

/** Small "Back" pill. Goes back one screen, or to Home when there is no history (deep link, reload). */
export function BackButton({ fallback = '/(tabs)' }: { fallback?: '/(tabs)' | '/(tabs)/profile' }) {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t.common.back} hitSlop={8}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
      style={({ pressed }) => [styles.back, pressed && { opacity: 0.7 }]}>
      <ArrowLeft size={16} color={c.title} />
      <Text variant="caption" weight="bold" color={c.title}>{t.common.back}</Text>
    </Pressable>
  );
}

/**
 * Header for inner (stack) screens: the same app header, then a row with a small Back button,
 * an optional title and an optional right-side action. Render it outside the scroll view so it stays put.
 */
export function ScreenHeader({ title, right, fallback }: { title?: string; right?: ReactNode; fallback?: '/(tabs)' | '/(tabs)/profile' }) {
  return (
    <View style={styles.screenHeader}>
      <AppHeader />
      <View style={styles.subBar}>
        <BackButton fallback={fallback} />
        {title ? <Text variant="h3" numberOfLines={1} style={{ flex: 1 }} accessibilityRole="header">{title}</Text> : <View style={{ flex: 1 }} />}
        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  logoMark: { width: 34, height: 34, borderRadius: 11, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  lang: { flexDirection: 'row', backgroundColor: c.white, borderRadius: r.pill, padding: 3, ...shadow },
  langItem: { minHeight: 34, minWidth: 40, paddingHorizontal: 9, borderRadius: r.pill, alignItems: 'center', justifyContent: 'center' },
  screenHeader: { backgroundColor: c.canvas, zIndex: 2 },
  subBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 8, minHeight: 44 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, paddingHorizontal: 12, borderRadius: r.pill, backgroundColor: c.white, ...shadow },
});
