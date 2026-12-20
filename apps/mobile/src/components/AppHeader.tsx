import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Landmark } from 'lucide-react-native';
import { useI18n, type Lang } from '@/i18n';
import { useAlerts, useMe } from '@/queries';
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

/** Compact app header: logo, language switch, alerts bell, profile avatar. */
export function AppHeader() {
  const router = useRouter();
  const { t } = useI18n();
  const { data: me } = useMe();
  const alerts = useAlerts();
  const bell = useTourTarget('header-bell');
  const initials = me ? (me.user.fullName ?? me.user.email).split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() : null;
  const hasAlerts = (alerts.data?.items.length ?? 0) > 0;
  const { width, fontScale } = useWindowDimensions();
  // Logo, language switch, bell and avatar don't fit side by side on small phones: show only the logo mark there.
  const compact = width * Math.min(1, 1 / fontScale) < (initials ? 430 : 360);
  return (
    <View style={styles.header}>
      <Logo compact={compact} />
      <View style={{ flex: 1 }} />
      <LanguageSwitcher />
      <View {...bell}>
        <IconButton label={hasAlerts ? `${t.nav.alerts} (${alerts.data!.items.length})` : t.nav.alerts} filled badge={hasAlerts} onPress={() => router.push('/alerts')}>
          <Bell size={20} color={c.title} />
        </IconButton>
      </View>
      {initials && (
        <Pressable accessibilityRole="button" accessibilityLabel={t.nav.profile} onPress={() => router.navigate('/(tabs)/profile')} style={styles.avatar}>
          <Text variant="caption" weight="bold" color={c.white}>{initials}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  logoMark: { width: 34, height: 34, borderRadius: 11, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  lang: { flexDirection: 'row', backgroundColor: c.white, borderRadius: r.pill, padding: 3, ...shadow },
  langItem: { minHeight: 34, minWidth: 40, paddingHorizontal: 9, borderRadius: r.pill, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
});
