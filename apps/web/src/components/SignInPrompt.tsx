'use client';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { useConfig, useDemoLogin, useMe } from '@/lib/queries';
import { Button } from './ui/Button';
import { Dialog } from './ui/Dialog';
import { GoogleSignInButton } from './GoogleSignInButton';

type Require = (reason: string, action: () => void) => void;
const Ctx = createContext<{ requireAuth: Require; openSignIn: (reason?: string) => void }>({ requireAuth: () => {}, openSignIn: () => {} });

/** Guests can browse; protected actions (track, pipeline, preferences) open this prompt instead. */
export function SignInPromptProvider({ children }: { children: ReactNode }) {
  const { data: me } = useMe();
  const { data: cfg } = useConfig();
  const demo = useDemoLogin();
  const router = useRouter();
  const [reason, setReason] = useState<string | null>(null);

  const openSignIn = useCallback((r?: string) => setReason(r ?? 'Sign in to save tenders, build your bid pipeline and keep your preferences.'), []);
  const requireAuth = useCallback<Require>((r, action) => (me ? action() : openSignIn(r)), [me, openSignIn]);
  const after = (r: { onboardingComplete: boolean }) => {
    setReason(null);
    if (!r.onboardingComplete) router.push('/onboarding');
  };

  return (
    <Ctx.Provider value={{ requireAuth, openSignIn }}>
      {children}
      <Dialog open={!!reason} onClose={() => setReason(null)} title="Sign in to continue" description={reason ?? undefined}>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 rounded-2xl bg-primary-lightest p-3 text-sm"><span className="icon-tile size-9 shrink-0 bg-white text-primary"><Lock aria-hidden className="size-4" /></span>You can keep browsing tenders as a guest. Saving needs an account.</div>
          <GoogleSignInButton onSignedIn={after} width={300} />
          {cfg?.auth.demoLoginEnabled && (
            <Button variant="secondary" fullWidth loading={demo.isPending} onClick={() => demo.mutate(undefined, { onSuccess: after })}>Use demo contractor account (dev only)</Button>
          )}
          <Button variant="tertiary" fullWidth onClick={() => setReason(null)}>Not now</Button>
        </div>
      </Dialog>
    </Ctx.Provider>
  );
}
export const useSignInPrompt = () => useContext(Ctx);
