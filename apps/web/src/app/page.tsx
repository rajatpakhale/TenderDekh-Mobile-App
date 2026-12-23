'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Bell, Bookmark, ClipboardList, Compass, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { Button } from '@/components/ui/Button';
import { useConfig, useDemoLogin, useMe } from '@/lib/queries';

const features = [
  { icon: Compass, title: 'Discover', text: 'Search open tenders by title, department, location or tender ID.', tint: 'bg-primary-lightest text-primary' },
  { icon: Bookmark, title: 'Track', text: 'Save tenders and move the promising ones into your bid pipeline.', tint: 'bg-secondary-lightest text-secondary-dark' },
  { icon: Bell, title: 'Stay informed', text: 'See closing-soon deadlines and corrigenda in your alerts.', tint: 'bg-tertiary-lightest text-tertiary-dark' },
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
      <section className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Logo />
          <h1 className="mt-10 text-[2.1rem] font-semibold leading-[1.1] text-title sm:text-[2.75rem]">
            Find the right government tenders <span className="text-body/45">for your business.</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed">
            Discover open tenders across Maharashtra from GeM, Railway and state e-procurement portals in one place, and focus on the districts and work that matter to you.
          </p>

          <div className="card mt-8 flex flex-col gap-3 p-5 sm:p-6" aria-busy={isLoading}>
            <GoogleSignInButton onSignedIn={afterSignIn} />
            {cfg?.auth.demoLoginEnabled && (
              <Button variant="secondary" size="lg" fullWidth loading={demo.isPending} onClick={() => demo.mutate(undefined, { onSuccess: afterSignIn })}>
                Demo contractor account
                <span className="rounded-full bg-tertiary-lightest px-1.5 py-0.5 text-xs font-semibold text-tertiary-dark">dev only</span>
              </Button>
            )}
            {demo.isError && <p role="alert" className="text-sm text-error">{demo.error.message}</p>}
            <div className="my-1 flex items-center gap-3 text-xs text-body/70"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
            <Link
              href="/discover"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-primary-lighter bg-white px-5 font-semibold text-title shadow-sm hover:bg-primary-lightest"
            >
              Explore as Guest <ArrowRight aria-hidden className="size-5" />
            </Link>
            <p className="text-center text-xs text-body/80">Guests can browse and open tenders. Sign in to track tenders, build a pipeline and save preferences.</p>
          </div>

          <div className="mt-4 flex items-start gap-3 rounded-3xl bg-white/70 p-4 text-sm">
            <span className="icon-tile size-10 shrink-0 bg-secondary-lightest text-secondary-dark"><ClipboardList aria-hidden className="size-5" /></span>
            <span>
              <span className="block font-semibold text-title">What you&apos;ll need to sign up</span>
              <span className="mt-0.5 block">A Google account and about 3 minutes. We&apos;ll ask for your firm name, type and district. GSTIN, Udyam and capacity details are optional and can be added later.</span>
            </span>
          </div>

          <p className="mt-4 flex items-start gap-2 rounded-3xl bg-primary-lightest p-4 text-sm">
            <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
            <span>TenderDekho helps you discover and track opportunities. Bids are still submitted on the official government portal.</span>
          </p>
        </div>
      </section>

      <section aria-label="What you can do" className="hidden flex-col justify-center px-16 py-10 lg:flex">
        <ul className="mx-auto flex max-w-md flex-col gap-4">
          {features.map(({ icon: Icon, title, text, tint }) => (
            <li key={title} className="card flex items-center gap-4 p-5">
              <span className={`icon-tile size-12 shrink-0 ${tint}`}><Icon aria-hidden className="size-6" /></span>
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
