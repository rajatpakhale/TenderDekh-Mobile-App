import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, Bell, Bookmark, ClipboardList, Compass, ShieldCheck } from 'lucide-react-native';
import { LanguageSwitcher, Logo } from '@/components/AppHeader';
import { GoogleUnavailable } from '@/components/GoogleUnavailable';
import { Button } from '@/components/ui/Button';
import { Card, IconCircle } from '@/components/ui/Primitives';
import { Text } from '@/components/ui/Text';
import { useI18n } from '@/i18n';
import { useConfig, useDemoLogin, useMe } from '@/queries';
import { setGuestChoice } from '@/session';
import { c, tints } from '@/theme';

/** Screen 01 — Welcome / sign-in. */
export default function Welcome() {
  const router = useRouter();
  const { t } = useI18n();
  const me = useMe();
  const { data: cfg } = useConfig();
  const demo = useDemoLogin();

  useEffect(() => {
    const m = me.data;
    if (m) router.replace(m.user.onboardingComplete || m.preferences.ui.onboardingSkippedAt ? '/(tabs)' : '/onboarding');
  }, [me.data, router]);

  const features = [
    { icon: Compass, text: t.tour.steps.search.body },
    { icon: Bookmark, text: t.tour.steps.bookmark.body },
    { icon: Bell, text: t.tour.steps.alerts.body },
  ];

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.top}>
          <Logo />
          <LanguageSwitcher />
        </View>

        <Text variant="display" accessibilityRole="header" style={{ marginTop: 28 }}>{t.welcome.headline}</Text>
        <Text variant="body" style={{ marginTop: 12 }}>{t.welcome.description}</Text>

        <View style={{ gap: 10, marginTop: 20 }}>
          {features.map(({ icon: Icon, text }, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <IconCircle bg={tints[i]!.bg} size={40}><Icon size={20} color={tints[i]!.fg} /></IconCircle>
              <Text variant="small" style={{ flex: 1 }}>{text}</Text>
            </View>
          ))}
        </View>

        <Card style={{ marginTop: 24, gap: 12 }}>
          <GoogleUnavailable />
          {cfg?.auth.demoLoginEnabled && (
            <Button label={`${t.welcome.demo} · ${t.welcome.demoBadge}`} variant="primary" full size="lg" loading={demo.isPending}
              onPress={() => demo.mutate(undefined, { onSuccess: (r) => { setGuestChoice(false); router.replace(r.onboardingComplete ? '/(tabs)' : '/onboarding'); } })} />
          )}
          {demo.isError && <Text variant="small" color={c.error}>{demo.error.message}</Text>}
          <Button label={t.welcome.guest} variant="secondary" full size="lg" trailingIcon={<ArrowRight size={20} color={c.title} />}
            onPress={() => { setGuestChoice(true); router.replace('/(tabs)'); }} />
          <Text variant="caption" style={{ textAlign: 'center' }}>{t.welcome.guestNote}</Text>
        </Card>

        <View style={styles.note}>
          <IconCircle bg={c.secondaryLightest} size={36}><ClipboardList size={18} color={c.secondaryDark} /></IconCircle>
          <Text variant="small" style={{ flex: 1 }}>{t.welcome.needs}</Text>
        </View>
        <View style={styles.note}>
          <IconCircle bg={c.primaryLightest} size={36}><ShieldCheck size={18} color={c.primary} /></IconCircle>
          <Text variant="small" style={{ flex: 1 }}>{t.welcome.officialNote}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 32, maxWidth: 560, width: '100%', alignSelf: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 14, backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 20, padding: 12 },
});
