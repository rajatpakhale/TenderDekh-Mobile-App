import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, BellRing, Building2, Check, FileBadge, Gauge, Shapes, UserRound } from 'lucide-react-native';
import {
  formFromMe, issuesToErrors, patchFor, SECTION_OF, validate,
  type BForm, type ConfigResponse, type Errors, type MeResponse, type Section,
} from '@tenderdekho/shared';
import { LanguageSwitcher, Logo } from '@/components/AppHeader';
import {
  AboutYouFields, CapacityFields, FirmFields, NotificationFields, PreferenceFields, RegistrationFields,
} from '@/components/ProfileFields';
import { Button } from '@/components/ui/Button';
import { Banner, Card, ErrorState, IconCircle, Loading } from '@/components/ui/Primitives';
import { Text } from '@/components/ui/Text';
import { ApiError } from '@/api';
import { useI18n } from '@/i18n';
import { useConfig, useMe, useUpdateMe } from '@/queries';
import { c } from '@/theme';

const STEPS: Section[][] = [['business'], ['registrations'], ['preferences', 'notifications']];
type Step = 0 | 1 | 2;
const stepOf = (key: string) => STEPS.findIndex((s) => s.includes(SECTION_OF[key] ?? 'business')) as Step;

export default function OnboardingScreen() {
  const router = useRouter();
  const me = useMe();
  const cfg = useConfig();
  useEffect(() => {
    if (me.data === null) router.replace('/welcome');
    else if (me.data?.user.onboardingComplete) router.replace('/(tabs)');
  }, [me.data, router]);
  if (me.isError || cfg.isError) return <SafeAreaView style={{ flex: 1, padding: 20 }}><ErrorState error={me.error ?? cfg.error} onRetry={() => { me.refetch(); cfg.refetch(); }} /></SafeAreaView>;
  if (!me.data || !cfg.data || me.data.user.onboardingComplete) return <Loading />;
  return <Onboarding me={me.data} cfg={cfg.data} />;
}

function SectionCard({ icon, title, hint, children }: { icon: React.ReactNode; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card style={{ gap: 16, padding: 18 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <IconCircle size={40}>{icon}</IconCircle>
        <View style={{ flex: 1 }}>
          <Text variant="h3" accessibilityRole="header">{title}</Text>
          {hint && <Text variant="caption">{hint}</Text>}
        </View>
      </View>
      {children}
    </Card>
  );
}

function Onboarding({ me, cfg }: { me: MeResponse; cfg: ConfigResponse }) {
  const router = useRouter();
  const { t, lang, setLang } = useI18n();
  const update = useUpdateMe();
  const scroll = useRef<ScrollViewInstance>(null);
  const [step, setStep] = useState<Step>(0);
  // The language chosen on the device is the starting value for the account's preferred language.
  const [f, setF] = useState<BForm>(() => ({ ...formFromMe(me), preferredLanguage: lang }));
  const [errors, setErrors] = useState<Errors>({});

  const set = (patch: Partial<BForm>) => {
    setF((x) => ({ ...x, ...patch }));
    setErrors((e) => {
      const n = { ...e };
      for (const k of Object.keys(patch)) {
        delete n[k];
        if (k === 'phone') delete n.whatsappConsent;
        if (k === 'valueMin' || k === 'valueMax') { delete n.preferredValueMin; delete n.preferredValueMax; }
      }
      return n;
    });
  };
  const top = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const go = (s: Step, e: Errors = {}) => { setErrors(e); setStep(s); top(); };
  const check = (s: Step): Errors => Object.assign({}, ...STEPS[s]!.map((sec) => validate(sec, f)));

  const next = () => {
    const e = check(step);
    if (Object.keys(e).length) { setErrors(e); top(); return; }
    go((step + 1) as Step);
  };

  const complete = () => {
    for (const s of [0, 1, 2] as Step[]) {
      const e = check(s);
      if (Object.keys(e).length) { go(s, e); return; }
    }
    const parts = (['business', 'registrations', 'preferences', 'notifications'] as Section[]).map((s) => patchFor(s, f, cfg));
    const body = Object.assign({}, ...parts, { business: Object.assign({}, ...parts.map((p) => p.business ?? {})), onboardingComplete: true });
    update.mutate(body, {
      onSuccess: () => {
        if (f.preferredLanguage === 'en' || f.preferredLanguage === 'mr') setLang(f.preferredLanguage);
        router.replace('/(tabs)');
      },
      onError: (err) => {
        if (err instanceof ApiError && err.issues?.length) {
          const e = issuesToErrors(err.issues);
          go(Math.min(...Object.keys(e).map(stepOf)) as Step, e);
        }
      },
    });
  };
  const skipAll = () => update.mutate({ ui: { onboardingSkippedAt: new Date().toISOString() } }, { onSuccess: () => router.replace('/(tabs)') });
  const step2HasEntries = !!(f.gstin || f.udyamNumber || f.dpiit || f.contractorRegistration || f.turnoverBand || f.largestContractBand || f.valueMin || f.valueMax);
  const headings = [[t.onboarding.s1Title, t.onboarding.s1Sub], [t.onboarding.s2Title, t.onboarding.s2Sub], [t.onboarding.s3Title, t.onboarding.s3Sub]] as const;
  const hasErrors = Object.values(errors).some(Boolean);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.top}>
          <Logo compact />
          <View style={{ flex: 1 }} />
          <LanguageSwitcher />
        </View>
        <View style={styles.progress} accessibilityRole="progressbar" accessibilityLabel={t.onboarding.stepOf(step + 1, 3)} accessibilityValue={{ min: 1, max: 3, now: step + 1 }}>
          {t.onboarding.steps.map((label, i) => (
            <View key={label} style={{ flex: 1, gap: 6 }}>
              <View style={[styles.bar, { backgroundColor: step > i ? c.secondaryDark : step === i ? c.primary : c.primaryLighter }]} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                {step > i && <Check size={12} color={c.secondaryDark} />}
                <Text variant="caption" weight="semibold" color={step === i ? c.title : c.body} numberOfLines={1} style={{ flexShrink: 1 }}>{label}</Text>
              </View>
            </View>
          ))}
        </View>

        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
          <Text variant="small" weight="semibold" color={c.primaryDark}>
            {t.onboarding.stepOf(step + 1, 3)}{step === 1 ? ` · ${t.onboarding.optionalStep}` : ''}
          </Text>
          <Text variant="h1" accessibilityRole="header">{headings[step][0]}</Text>
          <Text variant="small">{headings[step][1]}</Text>
          {hasErrors && <Banner tone="danger">{t.states.validation}</Banner>}

          {step === 0 && (
            <>
              <SectionCard icon={<UserRound size={20} color={c.primary} />} title={t.onboarding.aboutYou}>
                <AboutYouFields f={f} set={set} errors={errors} cfg={cfg} email={me.user.email} />
              </SectionCard>
              <SectionCard icon={<Building2 size={20} color={c.primary} />} title={t.onboarding.yourFirm} hint={t.onboarding.firmHint}>
                <FirmFields f={f} set={set} errors={errors} cfg={cfg} />
              </SectionCard>
            </>
          )}
          {step === 1 && (
            <>
              <SectionCard icon={<FileBadge size={20} color={c.primary} />} title={t.onboarding.registrations} hint={t.onboarding.registrationsHint}>
                <RegistrationFields f={f} set={set} errors={errors} />
              </SectionCard>
              <SectionCard icon={<Gauge size={20} color={c.primary} />} title={t.onboarding.capacity} hint={t.onboarding.capacityHint}>
                <CapacityFields f={f} set={set} errors={errors} cfg={cfg} />
              </SectionCard>
            </>
          )}
          {step === 2 && (
            <>
              <SectionCard icon={<Shapes size={20} color={c.primary} />} title={t.onboarding.workPrefs}>
                <PreferenceFields f={f} set={set} errors={errors} cfg={cfg} />
              </SectionCard>
              <SectionCard icon={<BellRing size={20} color={c.primary} />} title={t.onboarding.notifications}>
                <NotificationFields f={f} set={set} errors={errors} cfg={cfg} onAddPhone={() => go(0)} />
              </SectionCard>
            </>
          )}

          {update.isError && !(update.error instanceof ApiError && update.error.issues?.length) && (
            <Banner tone="danger">{`${update.error.message} ${t.onboarding.saveFailed}`}</Banner>
          )}

          <View style={{ gap: 10, marginTop: 6 }}>
            {step < 2
              ? <Button label={t.onboarding.continue} size="lg" full onPress={next} trailingIcon={<ArrowRight size={20} color={c.white} />} />
              : <Button label={t.onboarding.complete} size="lg" full loading={update.isPending && !!update.variables?.onboardingComplete} onPress={complete} trailingIcon={<Check size={20} color={c.white} />} />}
            {step === 1 && !step2HasEntries && <Button label={t.onboarding.skipStep} variant="ghost" full onPress={() => go(2)} />}
            {step === 0
              ? <Button label={t.onboarding.skipForNow} variant="ghost" full loading={update.isPending && !update.variables?.onboardingComplete} onPress={skipAll} />
              : <Button label={t.common.back} variant="secondary" full icon={<ArrowLeft size={20} color={c.title} />} onPress={() => go((step - 1) as Step)} />}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8 },
  progress: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingBottom: 8 },
  bar: { height: 5, borderRadius: 3 },
  page: { padding: 20, paddingTop: 8, gap: 14, paddingBottom: 40, maxWidth: 640, width: '100%', alignSelf: 'center' },
});
