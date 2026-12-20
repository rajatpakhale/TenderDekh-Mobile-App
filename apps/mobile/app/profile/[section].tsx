import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, type ScrollViewInstance, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import {
  formFromMe, issuesToErrors, patchFor, validate,
  type BForm, type ConfigResponse, type Errors, type MeResponse, type Section,
} from '@tenderdekho/shared';
import {
  AboutYouFields, CapacityFields, FirmFields, NotificationFields, PreferenceFields, RegistrationFields,
} from '@/components/ProfileFields';
import { Button, IconButton } from '@/components/ui/Button';
import { Banner, Card, EmptyState, ErrorState, Loading } from '@/components/ui/Primitives';
import { useToast } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { ApiError } from '@/api';
import { useI18n } from '@/i18n';
import { useConfig, useMe, useUpdateMe } from '@/queries';
import { c } from '@/theme';

const SECTIONS: Section[] = ['business', 'registrations', 'preferences', 'notifications'];

export default function EditSectionScreen() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const router = useRouter();
  const { t } = useI18n();
  const me = useMe();
  const cfg = useConfig();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'));
  const valid = SECTIONS.includes(section as Section);

  let body: React.ReactNode;
  if (me.isError || cfg.isError) body = <ErrorState error={me.error ?? cfg.error} onRetry={() => { me.refetch(); cfg.refetch(); }} />;
  else if (me.isLoading || cfg.isLoading) body = <Loading />;
  else if (!me.data) body = <EmptyState icon={<X size={26} color={c.primaryDark} />} title={t.signIn.signedOutTitle} body={t.signIn.profile} />;
  else if (!valid || !cfg.data) body = <EmptyState icon={<X size={26} color={c.primaryDark} />} title={t.states.errorTitle} />;
  else body = <SectionForm id={section as Section} me={me.data} cfg={cfg.data} onDone={close} />;

  const title = valid ? t.profile[section as Section] : t.profile.title;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.canvas }} edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 10 }}>
        <Text variant="h2" accessibilityRole="header" style={{ flex: 1 }}>{title}</Text>
        <IconButton label={t.common.close} filled onPress={close}><X size={20} color={c.title} /></IconButton>
      </View>
      {body}
    </SafeAreaView>
  );
}

function SectionForm({ id, me, cfg, onDone }: { id: Section; me: MeResponse; cfg: ConfigResponse; onDone: () => void }) {
  const { t, setLang } = useI18n();
  const update = useUpdateMe();
  const toast = useToast();
  const scroll = useRef<ScrollViewInstance>(null);
  const [f, setF] = useState<BForm>(() => formFromMe(me));
  const [errors, setErrors] = useState<Errors>({});
  const set = (patch: Partial<BForm>) => {
    setF((x) => ({ ...x, ...patch }));
    setErrors((e) => {
      const n = { ...e };
      for (const k of Object.keys(patch)) {
        delete n[k];
        if (k === 'valueMin' || k === 'valueMax') { delete n.preferredValueMin; delete n.preferredValueMax; }
      }
      return n;
    });
  };

  const save = () => {
    const e = validate(id, f);
    if (Object.keys(e).length) { setErrors(e); scroll.current?.scrollTo({ y: 0, animated: true }); return; }
    const body = patchFor(id, f, cfg);
    // A user who skipped onboarding finishes it once both required sections are valid.
    if (!me.user.onboardingComplete && !Object.keys(validate('business', f)).length && !Object.keys(validate('preferences', f)).length) {
      body.onboardingComplete = true;
    }
    update.mutate(body, {
      onSuccess: () => {
        if (id === 'notifications' && (f.preferredLanguage === 'en' || f.preferredLanguage === 'mr')) setLang(f.preferredLanguage);
        toast(t.common.saved);
        onDone();
      },
      onError: (err) => {
        if (err instanceof ApiError && err.issues?.length) { setErrors(issuesToErrors(err.issues)); scroll.current?.scrollTo({ y: 0, animated: true }); }
      },
    });
  };

  const hasErrors = Object.values(errors).some(Boolean);
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 4, gap: 14, paddingBottom: 24, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        {hasErrors && <Banner tone="danger">{t.states.validation}</Banner>}
        {update.isError && !(update.error instanceof ApiError && update.error.issues?.length) && (
          <Banner tone="danger">{`${update.error.message} ${t.onboarding.saveFailed}`}</Banner>
        )}
        {id === 'business' && (
          <>
            <Card style={{ gap: 16 }}><Text variant="h3">{t.onboarding.aboutYou}</Text><AboutYouFields f={f} set={set} errors={errors} cfg={cfg} email={me.user.email} /></Card>
            <Card style={{ gap: 16 }}><Text variant="h3">{t.onboarding.yourFirm}</Text><FirmFields f={f} set={set} errors={errors} cfg={cfg} /></Card>
          </>
        )}
        {id === 'registrations' && (
          <>
            <Card style={{ gap: 16 }}><Text variant="h3">{t.onboarding.registrations}</Text><Text variant="caption">{t.onboarding.registrationsHint}</Text><RegistrationFields f={f} set={set} errors={errors} /></Card>
            <Card style={{ gap: 16 }}><Text variant="h3">{t.onboarding.capacity}</Text><Text variant="caption">{t.onboarding.capacityHint}</Text><CapacityFields f={f} set={set} errors={errors} cfg={cfg} /></Card>
          </>
        )}
        {id === 'preferences' && <Card style={{ gap: 16 }}><PreferenceFields f={f} set={set} errors={errors} cfg={cfg} /></Card>}
        {id === 'notifications' && <Card style={{ gap: 16 }}><NotificationFields f={f} set={set} errors={errors} cfg={cfg} showAlerts /></Card>}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.white }}>
        <View style={{ flex: 1 }}><Button label={t.common.cancel} variant="secondary" full onPress={onDone} /></View>
        <View style={{ flex: 1 }}><Button label={t.common.save} full loading={update.isPending} onPress={save} /></View>
      </View>
    </KeyboardAvoidingView>
  );
}
