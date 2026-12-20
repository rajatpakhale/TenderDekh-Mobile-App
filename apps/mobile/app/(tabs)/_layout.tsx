import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bookmark, House, LayoutGrid, Search, UserRound, type LucideIcon } from 'lucide-react-native';
import { Loading } from '@/components/ui/Primitives';
import { Text } from '@/components/ui/Text';
import { useI18n } from '@/i18n';
import { useMe } from '@/queries';
import { useGuestChoice } from '@/session';
import { useTourTarget } from '@/tour/Tour';
import { c, shadow } from '@/theme';

export default function TabsLayout() {
  const me = useMe();
  const guest = useGuestChoice();
  // Routing gate: unknown → welcome; signed-in without onboarding → onboarding (unless skipped).
  if (me.isLoading || guest === null) return <Loading />;
  if (me.data === null && !guest && !me.isError) return <Redirect href="/welcome" />;
  if (me.data && !me.data.user.onboardingComplete && !me.data.preferences.ui.onboardingSkippedAt) return <Redirect href="/onboarding" />;
  return (
    <Tabs tabBar={(p) => <BottomNavigation {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.canvas } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="saved" />
      <Tabs.Screen name="services" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const ICONS: Record<string, LucideIcon> = { index: House, search: Search, saved: Bookmark, services: LayoutGrid, profile: UserRound };

/** Floating pill navigation: the active tab is a dark pill with its label; others are round icon buttons with accessible names. */
function BottomNavigation({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const savedTarget = useTourTarget('tab-saved');
  const labels: Record<string, string> = { index: t.nav.home, search: t.nav.search, saved: t.nav.saved, services: t.nav.services, profile: t.nav.profile };
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar} accessibilityRole="tablist">
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const Icon = ICONS[route.name] ?? House;
          const label = labels[route.name] ?? route.name;
          const onPress = () => {
            const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) navigateToTab(route.key);
          };
          const item = (
            <Pressable key={route.key} onPress={onPress} accessibilityRole="tab" aria-selected={focused} accessibilityLabel={label}
              style={({ pressed }) => [focused ? styles.active : styles.item, pressed && !focused && { backgroundColor: c.primaryLightest }]}>
              <View style={focused ? styles.activeIcon : undefined}><Icon size={20} color={c.title} /></View>
              {focused && <Text variant="caption" weight="semibold" color={c.white} numberOfLines={1} style={{ maxWidth: 92 }}>{label}</Text>}
            </Pressable>
          );
          return route.name === 'saved' ? <View key={route.key} {...savedTarget}>{item}</View> : item;
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: 12 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.white, borderRadius: 999, padding: 6, maxWidth: 480, width: '100%', justifyContent: 'space-between', ...shadow, shadowOpacity: 0.14 },
  item: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: c.primaryLighter, alignItems: 'center', justifyContent: 'center' },
  active: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, paddingLeft: 5, paddingRight: 14, borderRadius: 24, backgroundColor: c.title, flexShrink: 1 },
  activeIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
});
