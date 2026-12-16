'use client';
import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BellRing, Bookmark, BriefcaseBusiness, Building2, ChevronDown, CircleHelp, FileBadge2, LogOut, Shapes, UserRound } from 'lucide-react';
import { CONTRACT_BANDS, FIRM_TYPES, TURNOVER_BANDS, formatInr, type ConfigResponse, type MeResponse } from '@tenderdekho/shared';
import {
  AboutYouFields, CapacityFields, FirmFields, NotificationFields, PreferenceFields, RegistrationFields, SubHeading,
  formFromMe, issuesToErrors, patchFor, validate, type BForm, type Errors, type Section,
} from '@/components/business/BusinessFields';
import { ProfileCompletionCard, profileCompletion } from '@/components/ProfileCompletion';
import { SignedOutState } from '@/components/SignedOutState';
import { useTour } from '@/components/tour/GuidedTour';
import { Button } from '@/components/ui/Button';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/components/ui/cn';
import { ApiError } from '@/lib/api';
import { useConfig, useMe, useSignOut, useUpdateMe } from '@/lib/queries';

export default function ProfilePage() {
  const me = useMe();
  const cfg = useConfig();
  if (me.isError || cfg.isError) return <ErrorState error={me.error ?? cfg.error} onRetry={() => { me.refetch(); cfg.refetch(); }} />;
  if (me.isLoading || !cfg.data) return <div className="flex flex-col gap-4"><Skeleton className="h-36 w-full rounded-3xl" /><Skeleton className="h-64 w-full rounded-3xl" /></div>;
  if (!me.data) return <SignedOutState icon={<UserRound aria-hidden className="size-6" />} title="Sign in to manage your profile" description="Your profile and work preferences are saved to your account." />;
  return <Profile me={me.data} cfg={cfg.data} />;
}

const labelOf = (opts: readonly { value: string; label: string }[], v: string | null) => opts.find((o) => o.value === v)?.label ?? null;

function summaries(me: MeResponse, cfg: ConfigResponse): Record<Section, string> {
  const b = me.business;
  const district = cfg.districts.find((d) => d.slug === me.user.district)?.name;
  const range = b.preferredValueMin != null || b.preferredValueMax != null
    ? `${b.preferredValueMin != null ? formatInr(b.preferredValueMin) : 'Any'} – ${b.preferredValueMax != null ? formatInr(b.preferredValueMax) : 'any'}` : null;
  const cats = me.preferences.categories.map((c) => cfg.categories.find((x) => x.slug === c)?.name).filter(Boolean);
  return {
    business: [b.firmName, labelOf(FIRM_TYPES, b.firmType), district].filter(Boolean).join(' · ') || 'Not added yet',
    registrations: [b.gstin && 'GSTIN added', b.udyamNumber && 'Udyam added', labelOf(TURNOVER_BANDS, b.turnoverBand) && `Turnover ${labelOf(TURNOVER_BANDS, b.turnoverBand)}`,
      labelOf(CONTRACT_BANDS, b.largestContractBand) && !b.turnoverBand && 'Contract size added', range && `Range ${range}`].filter(Boolean).join(' · ') || 'Optional — not added yet',
    preferences: cats.length ? `${cats.slice(0, 2).join(', ')}${cats.length > 2 ? ` +${cats.length - 2}` : ''}` : 'No categories chosen',
    notifications: `${b.whatsappConsent ? 'WhatsApp on (not delivered yet)' : 'WhatsApp off'} · ${labelOf(cfg.business.languages, b.preferredLanguage)}`,
  };
}

function Profile({ me, cfg }: { me: MeResponse; cfg: ConfigResponse }) {
  const signOut = useSignOut();
  const router = useRouter();
  const tour = useTour();
  const [open, setOpen] = useState<Section | null>(null);
  const initials = (me.user.fullName ?? me.user.email).split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const s = summaries(me, cfg);
  const { done, total } = profileCompletion(me);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[2rem] font-semibold leading-tight text-title sm:text-[2.6rem]">Your <span className="text-body/45">profile</span></h1>

      <section className="card flex flex-col gap-5 p-5 sm:p-6" aria-label="Account">
        <div className="flex flex-wrap items-center gap-4">
          <span aria-hidden className="flex size-16 items-center justify-center rounded-full bg-primary-lighter text-xl font-bold text-primary-dark">{initials}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold text-title">{me.user.fullName ?? 'Your name'}</p>
            <p className="truncate text-sm">{me.business.firmName ?? 'Firm not added'}</p>
            <p className="truncate text-xs text-body/80">{me.user.email}{me.user.isDemo && ' · demo account'}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" leadingIcon={<CircleHelp aria-hidden className="size-4" />} onClick={() => tour.start({ fromBeginning: true })}>Replay tour</Button>
            <Button variant="ghost" leadingIcon={<LogOut aria-hidden className="size-4" />} loading={signOut.isPending} onClick={() => signOut.mutate(undefined, { onSuccess: () => router.push('/') })}>Sign out</Button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat href="/tracked" icon={<Bookmark aria-hidden className="size-5" />} tint="bg-primary-lightest text-primary" value={me.counts.tracked} label="Tracked" />
          <Stat href="/pipeline" icon={<BriefcaseBusiness aria-hidden className="size-5" />} tint="bg-secondary-lightest text-secondary-dark" value={me.counts.pipeline} label="In pipeline" />
          <Stat icon={<Building2 aria-hidden className="size-5" />} tint="bg-tertiary-lightest text-tertiary-dark" value={`${done}/${total}`} label="Profile sections" />
        </div>
      </section>

      <ProfileCompletionCard me={me} />

      <div className="flex flex-col gap-3">
        <SectionRow id="business" title="Business details" summary={s.business} icon={<Building2 aria-hidden className="size-5" />} tint="bg-primary-lightest text-primary" open={open} setOpen={setOpen} me={me} cfg={cfg}>
          {(p) => (<>
            <SubHeading title="About you" />
            <AboutYouFields {...p} email={me.user.email} />
            <SubHeading title="Your firm" />
            <FirmFields {...p} />
          </>)}
        </SectionRow>
        <SectionRow id="registrations" title="Registrations & capacity" summary={s.registrations} icon={<FileBadge2 aria-hidden className="size-5" />} tint="bg-secondary-lightest text-secondary-dark" open={open} setOpen={setOpen} me={me} cfg={cfg}>
          {(p) => (<>
            <RegistrationFields {...p} />
            <SubHeading title="Capacity" hint="Helps you judge which tender sizes fit. It is not an eligibility check." />
            <CapacityFields {...p} />
          </>)}
        </SectionRow>
        <SectionRow id="preferences" title="Work preferences" summary={s.preferences} icon={<Shapes aria-hidden className="size-5" />} tint="bg-tertiary-lightest text-tertiary-dark" open={open} setOpen={setOpen} me={me} cfg={cfg}>
          {(p) => <PreferenceFields {...p} />}
        </SectionRow>
        <SectionRow id="notifications" title="Notifications" summary={s.notifications} icon={<BellRing aria-hidden className="size-5" />} tint="bg-primary-lightest text-primary" open={open} setOpen={setOpen} me={me} cfg={cfg}>
          {(p) => <NotificationFields {...p} showAlerts onAddPhone={() => setOpen('business')} />}
        </SectionRow>
      </div>
    </div>
  );
}

function SectionRow({ id, title, summary, icon, tint, open, setOpen, me, cfg, children }: {
  me: MeResponse; cfg: ConfigResponse; id: Section; title: string; summary: string; icon: ReactNode; tint: string; open: Section | null; setOpen: (s: Section | null) => void;
  children: (p: { f: BForm; set: (x: Partial<BForm>) => void; errors: Errors; cfg: ConfigResponse }) => ReactNode;
}) {
  const isOpen = open === id;
  return (
    <section className="card overflow-hidden">
      <h2>
        <button type="button" aria-expanded={isOpen} aria-controls={`sec-${id}`} onClick={() => setOpen(isOpen ? null : id)}
          className="flex w-full items-center gap-4 p-4 text-left hover:bg-primary-lightest/60 sm:p-5">
          <span className={cn('icon-tile size-11 shrink-0', tint)}>{icon}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold text-title">{title}</span>
            <span className="block truncate text-sm text-body/80">{summary}</span>
          </span>
          <span aria-hidden className={cn('icon-tile size-10 shrink-0 border border-primary-lighter transition-transform', isOpen && 'rotate-180 bg-title text-white border-title')}>
            <ChevronDown className="size-5" />
          </span>
        </button>
      </h2>
      {isOpen && <SectionForm id={id} me={me} cfg={cfg} onDone={() => setOpen(null)}>{children}</SectionForm>}
    </section>
  );
}

function SectionForm({ id, me, cfg, onDone, children }: {
  id: Section; me: MeResponse; cfg: ConfigResponse; onDone: () => void;
  children: (p: { f: BForm; set: (x: Partial<BForm>) => void; errors: Errors; cfg: ConfigResponse }) => ReactNode;
}) {
  const update = useUpdateMe();
  const toast = useToast();
  const [f, setF] = useState<BForm>(() => formFromMe(me));
  const [errors, setErrors] = useState<Errors>({});
  useEffect(() => { document.getElementById(`sec-${id}`)?.querySelector<HTMLElement>('input:not([readonly]),select,button')?.focus(); }, [id]);
  const set = (patch: Partial<BForm>) => { setF((x) => ({ ...x, ...patch })); setErrors({}); };
  const save = () => {
    const e = validate(id, f);
    if (Object.keys(e).length) { setErrors(e); setTimeout(() => document.querySelector<HTMLElement>(`#sec-${id} [aria-invalid="true"]`)?.focus(), 0); return; }
    const body = patchFor(id, f, cfg);
    // A user who skipped onboarding finishes it once the required sections are saved.
    const required = id === 'business' ? validate('preferences', formFromMe(me)) : id === 'preferences' ? validate('business', formFromMe(me)) : { x: 'skip' };
    if (!me.user.onboardingComplete && !Object.keys(required).length) body.onboardingComplete = true;
    update.mutate(body, {
      onSuccess: () => { toast('Saved.'); onDone(); },
      onError: (err) => { if (err instanceof ApiError && err.issues?.length) setErrors(issuesToErrors(err.issues)); else toast(err.message, 'error'); },
    });
  };
  return (
    <form id={`sec-${id}`} noValidate onSubmit={(e) => { e.preventDefault(); save(); }} className="flex flex-col gap-5 border-t border-line p-4 sm:p-6">
      {children({ f, set, errors, cfg })}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>Cancel</Button>
        <Button type="submit" loading={update.isPending}>Save</Button>
      </div>
    </form>
  );
}

function Stat({ href, icon, tint, value, label }: { href?: string; icon: ReactNode; tint: string; value: ReactNode; label: string }) {
  const body = (
    <>
      <span className={cn('icon-tile size-10', tint)}>{icon}</span>
      <span className="mt-2 block text-xl font-bold text-title">{value}</span>
      <span className="block text-xs">{label}</span>
    </>
  );
  const cls = 'rounded-2xl bg-canvas p-3 sm:p-4';
  return href ? <Link href={href} className={cn(cls, 'hover:bg-primary-lightest')}>{body}</Link> : <div className={cls}>{body}</div>;
}
