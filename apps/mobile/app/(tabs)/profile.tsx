import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Bell, BellRing, Bookmark, BriefcaseBusiness, Building2, ChevronRight, CircleHelp, FileBadge, Languages, LogOut, Shapes, UserRound,
} from 'lucide-react-native';
import type { MeResponse, Section } from '@tenderdekho/shared';
import { AppHeader, LanguageSwitcher } from '@/components/AppHeader';
import { useSignInPrompt } from '@/components/SignInPrompt';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState, ErrorState, IconCircle, Loading } from '@/components/ui/Primitives';
import { ConfirmSheet, useToast } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useI18n, useLabels } from '@/i18n';
import { useConfig, useMe, useSignOut } from '@/queries';
import { profileCompletion } from '@/profileCompletion';
import { setGuestChoice } from '@/session';
import { useTour } from '@/tour/Tour';
import { c, r, tints, touch, TAB_BAR_SPACE } from '@/theme';

function Row({ icon, tint, title, summary, onPress, a11y }: { icon: ReactNode; tint: number; title: string; summary?: string; onPress: () => void; a11y?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y ?? (summary ? `${title}. ${summary}` : title)} onPress={onPress}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: touch + 16, paddingHorizontal: 14, paddingVertical: 10, borderRadius: r.tile }, pressed && { backgroundColor: c.primaryLightest }]}>
      <IconCircle bg={tints[tint]!.bg} size={42}>{icon}</IconCircle>
      <View style={{ flex: 1 }}>
        <Text variant="body" weight="semibold" color={c.title}>{title}</Text>
        {!!summary && <Text variant="caption" numberOfLines={2}>{summary}</Text>}
      </View>
      <ChevronRight size={20} color={c.body} />
    </Pressable>
  );
}

function Stat({ icon, value, label, onPress }: { icon: ReactNode; value: number; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${value} ${label}`} onPress={onPress}
      style={({ pressed }) => [{ flex: 1, backgroundColor: pressed ? c.primaryLighter : c.canvas, borderRadius: r.tile, padding: 14, gap: 4 }]}>
      {icon}
      <Text variant="h2">{value}</Text>
      <Text variant="caption">{label}</Text>
    </Pressable>
  );
}

export default function Profile() {
  const { t } = useI18n();
  const me = useMe();
  const { openSignIn } = useSignInPrompt();

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <AppHeader />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 16, paddingBottom: TAB_BAR_SPACE + 40, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
        <Text variant="h1" accessibilityRole="header">{t.profile.title}</Text>
        {me.isLoading ? <Loading /> : me.isError ? <ErrorState error={me.error} onRetry={() => me.refetch()} /> : !me.data ? (
          <>
            <EmptyState icon={<UserRound size={26} color={c.primaryDark} />} title={t.signIn.signedOutTitle} body={t.signIn.profile}
              action={<Button label={t.signIn.title} onPress={() => openSignIn(t.signIn.profile)} />} />
            <SavedRows />
            <GeneralRows signedIn={false} />
          </>
        ) : <SignedIn me={me.data} />}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Saved tenders live in Profile (not in the bottom bar): Tracked and Bid Pipeline. Guests see the sign-in state there. */
function SavedRows({ tracked, pipeline }: { tracked?: number; pipeline?: number }) {
  const { t } = useI18n();
  const router = useRouter();
  const open = (view: 'tracked' | 'pipeline') => router.push({ pathname: '/saved', params: { view } });
  const n = (v?: number) => (v == null ? undefined : String(v));
  return (
    <Card padded={false} style={{ padding: 6 }}>
      <View style={{ paddingHorizontal: 14, paddingTop: 10 }}>
        <Text variant="label" accessibilityRole="header">{t.profile.savedSection}</Text>
        <Text variant="caption">{t.profile.savedHint}</Text>
      </View>
      <Row icon={<Bookmark size={20} color={c.primaryDark} />} tint={0} title={t.profile.savedTracked} summary={n(tracked)} onPress={() => open('tracked')} />
      <Row icon={<BriefcaseBusiness size={20} color={c.secondaryDark} />} tint={1} title={t.profile.savedPipeline} summary={n(pipeline)} onPress={() => open('pipeline')} />
    </Card>
  );
}

/** Language, help and tour rows, shown to guests too. */
function GeneralRows({ signedIn }: { signedIn: boolean }) {
  const { t } = useI18n();
  const tour = useTour();
  const router = useRouter();
  return (
    <>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconCircle size={42}><Languages size={20} color={c.primaryDark} /></IconCircle>
          <Text variant="body" weight="semibold" color={c.title} style={{ flex: 1 }}>{t.lang.label}</Text>
          <LanguageSwitcher />
        </View>
      </Card>
      <Card padded={false} style={{ padding: 6 }}>
        <Text variant="label" style={{ paddingHorizontal: 14, paddingTop: 10 }} accessibilityRole="header">{t.profile.help}</Text>
        <Row icon={<CircleHelp size={20} color={c.primaryDark} />} tint={0} title={t.profile.replayTour}
          onPress={() => { router.navigate('/(tabs)'); setTimeout(() => tour.start(), 350); }} />
        {signedIn && <Row icon={<Bell size={20} color={c.tertiaryDark} />} tint={2} title={t.nav.alerts} onPress={() => router.push('/alerts')} />}
      </Card>
    </>
  );
}

function SignedIn({ me }: { me: MeResponse }) {
  const { t } = useI18n();
  const router = useRouter();
  const { data: cfg } = useConfig();
  const L = useLabels(cfg);
  const signOut = useSignOut();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const b = me.business;
  const { done, total } = profileCompletion(me);
  const name = me.user.fullName ?? me.user.email;
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const open = (s: Section) => router.push(`/profile/${s}`);

  const summaries: Record<Section, string> = {
    business: b.firmName ? [b.firmName, L.option(t.firmTypes, b.firmType), L.district(me.user.district)].filter(Boolean).join(' · ') : t.profile.notAdded,
    registrations: [b.gstin && t.profile.gstinAdded, b.udyamNumber && t.profile.udyamAdded, b.turnoverBand && t.profile.turnover(L.option(t.turnoverBands, b.turnoverBand) ?? '')]
      .filter(Boolean).join(' · ') || t.profile.optionalNotAdded,
    preferences: me.preferences.categories.length ? me.preferences.categories.map((s) => L.category(s)).join(', ') : t.profile.noCategories,
    notifications: `${L.option(Object.fromEntries((cfg?.business.languages ?? []).map((l) => [l.value, l.label])), b.preferredLanguage) ?? ''} · ${b.whatsappConsent ? t.profile.whatsappOn : t.profile.whatsappOff}`,
  };

  return (
    <>
      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.title, alignItems: 'center', justifyContent: 'center' }}>
            <Text variant="h3" color={c.white}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="h2" numberOfLines={2}>{name}</Text>
            <Text variant="small" numberOfLines={1}>{b.firmName ?? t.profile.firmMissing}</Text>
            <Text variant="caption" numberOfLines={1}>{me.user.email}{me.user.isDemo ? ` · ${t.profile.demoAccount}` : ''}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Stat icon={<Bookmark size={20} color={c.primaryDark} />} value={me.counts.tracked} label={t.profile.tracked} onPress={() => router.push({ pathname: '/saved', params: { view: 'tracked' } })} />
          <Stat icon={<BriefcaseBusiness size={20} color={c.secondaryDark} />} value={me.counts.pipeline} label={t.profile.pipeline} onPress={() => router.push({ pathname: '/saved', params: { view: 'pipeline' } })} />
        </View>
        <View accessible accessibilityLabel={t.profile.completion(done, total)} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {Array.from({ length: total }, (_, i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < done ? c.secondaryDark : c.primaryLighter }} />)}
          </View>
          <Text variant="caption">{t.profile.completion(done, total)}</Text>
        </View>
      </Card>

      <SavedRows tracked={me.counts.tracked} pipeline={me.counts.pipeline} />

      {!me.user.onboardingComplete && (
        <Button label={t.onboarding.complete} full onPress={() => router.push('/onboarding')} />
      )}

      <Card padded={false} style={{ padding: 6 }}>
        <Text variant="label" style={{ paddingHorizontal: 14, paddingTop: 10 }} accessibilityRole="header">{t.profile.sections}</Text>
        <Row icon={<Building2 size={20} color={c.primaryDark} />} tint={0} title={t.profile.business} summary={summaries.business} onPress={() => open('business')} />
        <Row icon={<FileBadge size={20} color={c.secondaryDark} />} tint={1} title={t.profile.registrations} summary={summaries.registrations} onPress={() => open('registrations')} />
        <Row icon={<Shapes size={20} color={c.tertiaryDark} />} tint={2} title={t.profile.preferences} summary={summaries.preferences} onPress={() => open('preferences')} />
        <Row icon={<BellRing size={20} color={c.primaryDark} />} tint={0} title={t.profile.notifications} summary={summaries.notifications} onPress={() => open('notifications')} />
      </Card>

      <GeneralRows signedIn />

      <Button label={t.profile.signOut} variant="danger" full icon={<LogOut size={18} color={c.white} />} onPress={() => setConfirm(true)} />
      <ConfirmSheet open={confirm} onClose={() => setConfirm(false)} title={t.profile.signOutConfirm} body={t.profile.signOutBody}
        confirmLabel={t.profile.signOut} destructive loading={signOut.isPending}
        onConfirm={() => signOut.mutate(undefined, {
          onSuccess: () => { setConfirm(false); setGuestChoice(false); router.replace('/welcome'); },
          onError: (e) => { setConfirm(false); toast(e.message, 'error'); },
        })} />
    </>
  );
}
