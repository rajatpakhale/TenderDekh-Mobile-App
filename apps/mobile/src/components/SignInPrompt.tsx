import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { useI18n } from '@/i18n';
import { useConfig, useDemoLogin, useMe } from '@/queries';
import { c } from '@/theme';
import { Button } from './ui/Button';
import { Banner } from './ui/Primitives';
import { Sheet } from './ui/Sheet';
import { Text } from './ui/Text';
import { GoogleUnavailable } from './GoogleUnavailable';

type Require = (reason: string, action: () => void) => void;
const Ctx = createContext<{ requireAuth: Require; openSignIn: (reason?: string) => void }>({ requireAuth: () => {}, openSignIn: () => {} });
export const useSignInPrompt = () => useContext(Ctx);

/** Guests can browse; protected actions (track, pipeline, preferences) open this sheet instead. */
export function SignInPromptProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { data: me } = useMe();
  const { data: cfg } = useConfig();
  const demo = useDemoLogin();
  const router = useRouter();
  const [reason, setReason] = useState<string | null>(null);

  const openSignIn = useCallback((r?: string) => setReason(r ?? t.signIn.generic), [t]);
  const requireAuth = useCallback<Require>((r, action) => (me ? action() : openSignIn(r)), [me, openSignIn]);

  return (
    <Ctx.Provider value={{ requireAuth, openSignIn }}>
      {children}
      <Sheet open={!!reason} onClose={() => setReason(null)} title={t.signIn.title} description={reason ?? undefined} scroll={false}>
        <Banner icon={<Lock size={18} color={c.primary} />}>{t.signIn.guestNote}</Banner>
        <GoogleUnavailable />
        {cfg?.auth.demoLoginEnabled && (
          <Button label={`${t.welcome.demo} (${t.welcome.demoBadge})`} variant="secondary" full size="lg" loading={demo.isPending}
            onPress={() => demo.mutate(undefined, {
              onSuccess: (r) => { setReason(null); if (!r.onboardingComplete) router.push('/onboarding'); },
            })} />
        )}
        {demo.isError && <Text variant="small" color={c.error}>{demo.error.message}</Text>}
        <View>
          <Button label={t.signIn.notNow} variant="ghost" full onPress={() => setReason(null)} />
        </View>
      </Sheet>
    </Ctx.Provider>
  );
}
