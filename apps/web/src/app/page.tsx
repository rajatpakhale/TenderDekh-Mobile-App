'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Bell, Bookmark, Compass, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { Button } from '@/components/ui/Button';
import { useConfig, useDemoLogin, useMe } from '@/lib/queries';

const features = [
  { icon: Compass, title: 'Discover', text: 'Search open tenders by title, department, location or tender ID.' },
  { icon: Bookmark, title: 'Track', text: 'Save tenders and move the promising ones into your bid pipeline.' },
  { icon: Bell, title: 'Stay informed', text: 'See closing-soon deadlines and corrigenda in your alerts.' },
];

/** Screen 01 — Welcome / Login. */
export default function WelcomePage() {
  const router = useRouter();
  const { data: me, isLoading } = useMe();
  const { data: cfg } = useConfig();
  const demo = useDemoLogin();

  useEffect(() => {
    if (me) router.replace(me.user.onboardingComplete || me.preferences.ui.onboardingSkippedAt ? '/discover' : '/onboarding');
  }, [me, router]);

  const afterSignIn = (r: { onboardingComplete: boolean }) => router.push(r.onboardingComplete ? '/discover' : '/onboarding');

  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="flex flex-col justify-center bg-white px-5 py-10 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Logo />
          <h1 className="mt-10 text-3xl font-bold leading-tight text-title sm:text-4xl">
            Find the right government tenders for your business.
          </h1>
          <p className="mt-4 text-base leading-relaxed">
            Discover open tenders across Maharashtra from GeM, Railway and state e-procurement portals in one place, and focus on the districts and work that matter to you.
          </p>

          <div className="mt-8 flex flex-col gap-3" aria-busy={isLoading}>
            <GoogleSignInButton onSignedIn={afterSignIn} />
            {cfg?.auth.demoLoginEnabled && (
              <Button variant="secondary" size="lg" fullWidth loading={demo.isPending} onClick={() => demo.mutate(undefined, { onSuccess: afterSignIn })}>
                Demo contractor account
                <span className="rounded bg-tertiary-lightest px-1.5 py-0.5 text-xs font-semibold text-tertiary-dark">dev only</span>
              </Button>
            )}
            {demo.isError && <p role="alert" className="text-sm text-error">{demo.error.message}</p>}
            <div className="my-1 flex items-center gap-3 text-xs text-body/70"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
            <Link
              href="/discover"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-primary-light bg-white px-5 font-semibold text-primary-dark hover:bg-primary-lightest"
            >
              Explore as Guest <ArrowRight aria-hidden className="size-5" />
            </Link>
            <p className="text-center text-xs text-body/80">Guests can browse and open tenders. Sign in to track tenders, build a pipeline and save preferences.</p>
          </div>

          <p className="mt-10 flex items-start gap-2 rounded-xl bg-primary-lightest p-4 text-sm">
            <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
            <span>TenderDekho helps you discover and track opportunities. Bids are still submitted on the official government portal.</span>
          </p>
        </div>
      </section>

      <section aria-label="What you can do" className="hidden flex-col justify-center bg-primary-lightest px-16 py-10 lg:flex">
        <ul className="mx-auto flex max-w-md flex-col gap-4">
          {features.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4 rounded-2xl border border-line bg-white p-5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-lighter text-primary"><Icon aria-hidden className="size-6" /></span>
              <span>
                <span className="block font-bold text-title">{title}</span>
                <span className="mt-1 block text-sm">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
