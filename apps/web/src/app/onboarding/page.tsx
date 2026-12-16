'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, LoaderCircle } from 'lucide-react';
import { preferencesStepSchema, profileStepSchema, type ConfigResponse, type MeResponse } from '@tenderdekho/shared';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { ErrorState } from '@/components/ui/States';
import { cn } from '@/components/ui/cn';
import { ApiError } from '@/lib/api';
import { useConfig, useMe, useUpdateMe } from '@/lib/queries';

type Errors = Record<string, string | undefined>;
interface FormState {
  fullName: string; phone: string; district: string; taluka: string; experienceBand: string;
  categories: string[]; subTrades: string[];
}

const fromMe = (me: MeResponse): FormState => ({
  fullName: me.user.fullName ?? '', phone: me.user.phone ?? '', district: me.user.district ?? '', taluka: me.user.taluka ?? '',
  experienceBand: me.user.experienceBand ?? '', categories: me.preferences.categories, subTrades: me.preferences.subTrades,
});

function issuesToErrors(issues: { path: PropertyKey[]; message: string }[]): Errors {
  const e: Errors = {};
  for (const i of issues) e[String(i.path[0])] ??= i.message;
  return e;
}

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
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState<FormState>(() => fromMe(me));
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const continueToPrefs = () => {
    const r = profileStepSchema.safeParse({ ...form, phone: form.phone, taluka: form.taluka || undefined });
    if (!r.success) {
      setErrors(issuesToErrors(r.error.issues));
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    setErrors({});
    setStep(2);
    window.scrollTo({ top: 0 });
  };

  const complete = () => {
    const prof = profileStepSchema.safeParse({ ...form, taluka: form.taluka || undefined });
    const prefs = preferencesStepSchema.safeParse(form);
    if (!prefs.success) return setErrors(issuesToErrors(prefs.error.issues));
    if (!prof.success) { setErrors(issuesToErrors(prof.error.issues)); return setStep(1); }
    // Drop sub-trades whose parent category was deselected.
    const allowed = new Set(cfg.categories.filter((c) => form.categories.includes(c.slug)).flatMap((c) => c.subTrades.map((s) => s.slug)));
    update.mutate(
      {
        fullName: prof.data.fullName, phone: prof.data.phone || null, district: prof.data.district, taluka: prof.data.taluka || null,
        experienceBand: prof.data.experienceBand, categories: prefs.data.categories, subTrades: form.subTrades.filter((s) => allowed.has(s)),
        onboardingComplete: true,
      },
      {
        onSuccess: () => router.replace('/discover'),
        onError: (e) => { if (e instanceof ApiError && e.issues) setErrors(issuesToErrors(e.issues)); },
      },
    );
  };

  const skip = () => update.mutate({ ui: { onboardingSkippedAt: new Date().toISOString() } }, { onSuccess: () => router.replace('/discover') });

  const toggle = (k: 'categories' | 'subTrades', slug: string) =>
    set(k, form[k].includes(slug) ? form[k].filter((s) => s !== slug) : [...form[k], slug]);

  return (
    <main className="min-h-dvh bg-canvas">
      <header className="flex items-center justify-between border-b border-line bg-white px-5 py-3 sm:px-8">
        <Logo />
        <span className="text-sm text-body/80">{me.user.email}</span>
      </header>

      <div className="mx-auto max-w-2xl px-5 py-8 sm:py-12">
        <ol className="mb-8 flex items-center gap-3 text-sm" aria-label="Setup progress">
          {['Your business', 'Work preferences'].map((label, i) => {
            const n = i + 1;
            const done = step > n;
            const current = step === n;
            return (
              <li key={label} className="flex flex-1 items-center gap-2" aria-current={current ? 'step' : undefined}>
                <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold', done ? 'bg-secondary-dark text-white' : current ? 'bg-primary text-white' : 'bg-primary-lighter text-primary-dark')}>
                  {done ? <Check aria-hidden className="size-4" /> : n}
                </span>
                <span className={cn('font-semibold', current ? 'text-title' : 'text-body/80')}>{label}<span className="sr-only">{done ? ' (completed)' : current ? ' (current step)' : ''}</span></span>
                {n === 1 && <span aria-hidden className="ml-1 h-px flex-1 bg-primary-light" />}
              </li>
            );
          })}
        </ol>

        <div className="rounded-2xl border border-line bg-white p-5 sm:p-8">
          {step === 1 ? (
            <form noValidate onSubmit={(e) => { e.preventDefault(); continueToPrefs(); }}>
              <p className="text-sm font-semibold text-primary-dark">Step 1 of 2</p>
              <h1 className="mt-1 text-2xl font-bold text-title">Tell us about your business</h1>
              <p className="mt-2 text-sm">We use your district and experience to show tenders that suit you. You can change these later in Profile.</p>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Full name" required error={errors.fullName}>
                    {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} autoComplete="name" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />}
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Email" required hint="From your Google account. It can't be changed here.">
                    {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} readOnly value={me.user.email} />}
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Mobile / WhatsApp number" hint="10-digit Indian mobile number." error={errors.phone}>
                    {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={form.phone} onChange={(e) => set('phone', e.target.value)} />}
                  </Field>
                </div>
                <Field label="District" required hint="Your main district in Maharashtra." error={errors.district}>
                  {(p) => (
                    <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={form.district} onChange={(e) => set('district', e.target.value)}>
                      <option value="">Choose a district</option>
                      {cfg.districts.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
                    </Select>
                  )}
                </Field>
                <Field label="Taluka" error={errors.taluka}>
                  {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={form.taluka} onChange={(e) => set('taluka', e.target.value)} />}
                </Field>
              </div>

              <fieldset className="mt-6" aria-describedby={errors.experienceBand ? 'exp-err' : undefined}>
                <legend className="text-sm font-semibold text-title">Experience <span className="text-error" aria-hidden>*</span></legend>
                <p className="mt-1 text-xs text-body/80">How long has your business been doing government work?</p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {cfg.experienceBands.map((b) => (
                    <label key={b.value} className={cn('flex h-12 cursor-pointer items-center justify-center rounded-lg border px-3 text-center text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary',
                      form.experienceBand === b.value ? 'border-primary bg-primary-lighter text-primary-dark' : errors.experienceBand ? 'border-error bg-white' : 'border-primary-light bg-white hover:bg-primary-lightest')}>
                      <input type="radio" name="experience" value={b.value} checked={form.experienceBand === b.value} onChange={() => set('experienceBand', b.value)} className="sr-only" aria-invalid={!!errors.experienceBand || undefined} />
                      {b.label}
                    </label>
                  ))}
                </div>
                {errors.experienceBand && <p id="exp-err" role="alert" className="mt-2 text-sm text-error">{errors.experienceBand}</p>}
              </fieldset>

              <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Button variant="tertiary" onClick={skip} loading={update.isPending}>Skip for now</Button>
                <Button type="submit" size="lg" trailingIcon={<ArrowRight aria-hidden className="size-5" />}>Continue</Button>
              </div>
            </form>
          ) : (
            <div>
              <p className="text-sm font-semibold text-primary-dark">Step 2 of 2</p>
              <h1 className="mt-1 text-2xl font-bold text-title">What kind of work are you looking for?</h1>
              <p className="mt-2 text-sm">Select the categories relevant to your business. We&apos;ll use these preferences to help you discover relevant opportunities.</p>

              <fieldset className="mt-6">
                <legend className="text-sm font-semibold text-title">Work categories <span className="text-error" aria-hidden>*</span> <span className="font-normal text-body/80">— choose one or more</span></legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {cfg.categories.map((c) => (
                    <Chip key={c.slug} selected={form.categories.includes(c.slug)} onClick={() => toggle('categories', c.slug)}>{c.name}</Chip>
                  ))}
                </div>
                {errors.categories && <p role="alert" className="mt-2 text-sm text-error">{errors.categories}</p>}
              </fieldset>

              {form.categories.some((slug) => cfg.categories.find((c) => c.slug === slug)?.subTrades.length) && (
                <fieldset className="mt-6 rounded-xl bg-primary-lightest p-4">
                  <legend className="sr-only">Sub-trades</legend>
                  <p className="text-sm font-semibold text-title">Refine by sub-trade <span className="font-normal text-body/80">(optional)</span></p>
                  <p className="mt-1 text-xs text-body/80">Narrow down the type of work within the categories you chose.</p>
                  <div className="mt-3 flex flex-col gap-4">
                    {cfg.categories.filter((c) => form.categories.includes(c.slug) && c.subTrades.length).map((c) => (
                      <div key={c.slug}>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-body/80">{c.name}</p>
                        <div className="flex flex-wrap gap-2">
                          {c.subTrades.map((s) => <Chip key={s.slug} selected={form.subTrades.includes(s.slug)} onClick={() => toggle('subTrades', s.slug)}>{s.name}</Chip>)}
                        </div>
                      </div>
                    ))}
                  </div>
                </fieldset>
              )}

              {update.isError && !(update.error instanceof ApiError && update.error.issues) && (
                <p role="alert" className="mt-6 rounded-lg bg-error-lightest p-3 text-sm text-error-dark">{update.error.message} Your choices are still here; try again.</p>
              )}

              <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                <Button variant="secondary" size="lg" leadingIcon={<ArrowLeft aria-hidden className="size-5" />} onClick={() => setStep(1)}>Back</Button>
                <Button size="lg" loading={update.isPending} onClick={complete} trailingIcon={<Check aria-hidden className="size-5" />}>Complete Setup</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
