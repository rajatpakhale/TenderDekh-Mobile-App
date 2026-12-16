'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, BellRing, Building2, Check, FileBadge2, Gauge, LoaderCircle, Shapes, UserRound } from 'lucide-react';
import type { ConfigResponse, MeResponse } from '@tenderdekho/shared';
import {
  AboutYouFields, CapacityFields, FirmFields, NotificationFields, PreferenceFields, RegistrationFields, SECTION_OF, SubHeading,
  formFromMe, issuesToErrors, patchFor, validate, type BForm, type Errors, type Section,
} from '@/components/business/BusinessFields';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/States';
import { cn } from '@/components/ui/cn';
import { ApiError } from '@/lib/api';
import { useConfig, useMe, useUpdateMe } from '@/lib/queries';

const STEPS = [
  { label: 'Your business', sections: ['business'] as Section[] },
  { label: 'Registrations & capacity', sections: ['registrations'] as Section[] },
  { label: 'Work & notifications', sections: ['preferences', 'notifications'] as Section[] },
] as const;
type Step = 0 | 1 | 2;
const stepOf = (key: string): Step => (STEPS.findIndex((s) => s.sections.includes(SECTION_OF[key] ?? 'business')) as Step);

export default function OnboardingPage() {
  const router = useRouter();
  const me = useMe();
  const cfg = useConfig();

  useEffect(() => {
    if (me.data === null) router.replace('/');
    else if (me.data?.user.onboardingComplete) router.replace('/discover');
  }, [me.data, router]);

  if (me.isError || cfg.isError) {
    return <main className="mx-auto max-w-xl p-6"><ErrorState error={me.error ?? cfg.error} onRetry={() => { me.refetch(); cfg.refetch(); }} /></main>;
  }
  if (!me.data || !cfg.data || me.data.user.onboardingComplete) {
    return <main className="flex min-h-dvh items-center justify-center"><LoaderCircle aria-label="Loading" className="size-8 animate-spin text-primary" /></main>;
  }
  return <Onboarding me={me.data} cfg={cfg.data} />;
}

function Onboarding({ me, cfg }: { me: MeResponse; cfg: ConfigResponse }) {
  const router = useRouter();
  const update = useUpdateMe();
  const [step, setStep] = useState<Step>(0);
  const [f, setF] = useState<BForm>(() => formFromMe(me));
  const [errors, setErrors] = useState<Errors>({});
  const set = (patch: Partial<BForm>) => {
    setF((x) => ({ ...x, ...patch }));
    setErrors((e) => {
      const n = { ...e };
      for (const k of Object.keys(patch)) {
        delete n[k];
        if (k === 'phone') delete n.whatsappConsent;
        if (k === 'valueMin' || k === 'valueMax') { delete n.preferredValueMin; delete n.preferredValueMax; }
        if (k === 'dpiit') delete n.dpiitStartup;
      }
      return n;
    });
  };

  const go = (s: Step, e: Errors = {}) => {
    setErrors(e);
    setStep(s);
    window.scrollTo({ top: 0 });
    if (Object.keys(e).length) setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 50);
  };
  const check = (s: Step): Errors => Object.assign({}, ...STEPS[s].sections.map((sec) => validate(sec, f)));
  const focusFirstError = () => setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);

  const next = () => {
    const e = check(step);
    if (Object.keys(e).length) { setErrors(e); focusFirstError(); return; }
    go((step + 1) as Step);
  };

  const complete = () => {
    // Validate every step; send the user back to the first one that needs attention.
    for (const s of [0, 1, 2] as Step[]) {
      const e = check(s);
      if (Object.keys(e).length) { if (s === step) { setErrors(e); focusFirstError(); } else go(s, e); return; }
    }
    const parts = (['business', 'registrations', 'preferences', 'notifications'] as Section[]).map((s) => patchFor(s, f, cfg));
    const body = Object.assign({}, ...parts, { business: Object.assign({}, ...parts.map((p) => p.business ?? {})), onboardingComplete: true });
    update.mutate(body, {
      onSuccess: () => router.replace('/discover'),
      onError: (err) => {
        if (err instanceof ApiError && err.issues?.length) {
          const e = issuesToErrors(err.issues);
          go(Math.min(...Object.keys(e).map(stepOf)) as Step, e);
        }
      },
    });
  };

  const skipAll = () => update.mutate({ ui: { onboardingSkippedAt: new Date().toISOString() } }, { onSuccess: () => router.replace('/discover') });
  const step2HasEntries = !!(f.gstin || f.udyamNumber || f.dpiit || f.contractorRegistration || f.turnoverBand || f.largestContractBand || f.valueMin || f.valueMax);

  const headings: { title: string; sub: string }[] = [
    { title: 'Tell us about you and your firm', sub: 'We use your district, experience and firm details to show tenders that suit you. You can change these later in Profile.' },
    { title: 'Registrations & capacity', sub: 'Optional. Keep these handy for bids — you can add them now or later from Profile.' },
    { title: 'What work are you looking for?', sub: "Select the categories relevant to your business. We'll use these preferences to help you discover relevant opportunities." },
  ];

  return (
    <main className="min-h-dvh">
      <header className="flex items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <Logo />
        <span className="truncate rounded-full bg-white px-4 py-2 text-sm text-body shadow-sm">{me.user.email}</span>
      </header>

      <div className="mx-auto max-w-2xl px-5 pb-16 pt-4 sm:pt-8">
        <ol className="mb-6 grid grid-cols-3 gap-2" aria-label="Setup progress">
          {STEPS.map((s, i) => {
            const done = step > i;
            const current = step === i;
            return (
              <li key={s.label} aria-current={current ? 'step' : undefined} className="flex flex-col gap-2">
                <span aria-hidden className={cn('h-1.5 rounded-full', done ? 'bg-secondary-dark' : current ? 'bg-primary' : 'bg-primary-lighter')} />
                <span className={cn('flex items-center gap-1.5 text-xs font-semibold sm:text-sm', current ? 'text-title' : 'text-body/80')}>
                  {done && <Check aria-hidden className="size-3.5 text-secondary-dark" />}
                  {s.label}<span className="sr-only">{done ? ' (completed)' : current ? ' (current step)' : ''}</span>
                </span>
              </li>
            );
          })}
        </ol>

        <p className="text-sm font-semibold text-primary-dark">Step {step + 1} of 3{step === 1 && ' · optional'}</p>
        <h1 className="mt-1 text-[1.75rem] font-semibold leading-tight text-title sm:text-[2.1rem]">{headings[step]!.title}</h1>
        <p className="mt-2 text-sm">{headings[step]!.sub}</p>

        <form noValidate onSubmit={(e) => { e.preventDefault(); if (step < 2) next(); else complete(); }} className="mt-6 flex flex-col gap-4">
          {step === 0 && (
            <>
              <section className="card flex flex-col gap-5 p-5 sm:p-7">
                <SubHeading icon={<UserRound aria-hidden className="size-5" />} title="About you" />
                <AboutYouFields f={f} set={set} errors={errors} cfg={cfg} email={me.user.email} />
              </section>
              <section className="card flex flex-col gap-5 p-5 sm:p-7">
                <SubHeading icon={<Building2 aria-hidden className="size-5" />} title="Your firm" hint="The business you bid as." />
                <FirmFields f={f} set={set} errors={errors} cfg={cfg} />
              </section>
            </>
          )}
          {step === 1 && (
            <>
              <section className="card flex flex-col gap-5 p-5 sm:p-7">
                <SubHeading icon={<FileBadge2 aria-hidden className="size-5" />} title="Registrations" hint="Registration numbers many tenders ask for." />
                <RegistrationFields f={f} set={set} errors={errors} />
              </section>
              <section className="card flex flex-col gap-5 p-5 sm:p-7">
                <SubHeading icon={<Gauge aria-hidden className="size-5" />} title="Capacity" hint="Helps you judge which tender sizes fit. It is not an eligibility check." />
                <CapacityFields f={f} set={set} errors={errors} cfg={cfg} />
              </section>
            </>
          )}
          {step === 2 && (
            <>
              <section className="card flex flex-col gap-5 p-5 sm:p-7">
                <SubHeading icon={<Shapes aria-hidden className="size-5" />} title="Work preferences" />
                <PreferenceFields f={f} set={set} errors={errors} cfg={cfg} />
              </section>
              <section className="card flex flex-col gap-5 p-5 sm:p-7">
                <SubHeading icon={<BellRing aria-hidden className="size-5" />} title="Notifications" />
                <NotificationFields f={f} set={set} errors={errors} cfg={cfg} onAddPhone={() => go(0)} />
              </section>
            </>
          )}

          {update.isError && !(update.error instanceof ApiError && update.error.issues?.length) && (
            <p role="alert" className="rounded-2xl bg-error-lightest p-3 text-sm text-error-dark">{update.error.message} Your answers are still here; try again.</p>
          )}

          <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            {step === 0
              ? <Button variant="tertiary" onClick={skipAll} loading={update.isPending && !update.variables?.onboardingComplete}>Skip for now</Button>
              : <Button variant="secondary" size="lg" leadingIcon={<ArrowLeft aria-hidden className="size-5" />} onClick={() => go((step - 1) as Step)}>Back</Button>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              {step === 1 && !step2HasEntries && <Button variant="tertiary" size="lg" onClick={() => go(2)}>Skip this step</Button>}
              {step < 2
                ? <Button type="submit" size="lg" trailingIcon={<ArrowRight aria-hidden className="size-5" />}>Continue</Button>
                : <Button type="submit" size="lg" loading={update.isPending} trailingIcon={<Check aria-hidden className="size-5" />}>Complete Setup</Button>}
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
