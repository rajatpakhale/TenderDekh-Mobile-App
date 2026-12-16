'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bookmark, BriefcaseBusiness, CircleHelp, LogOut, UserRound } from 'lucide-react';
import { profileStepSchema, type ConfigResponse, type MeResponse } from '@tenderdekho/shared';
import { SignedOutState } from '@/components/SignedOutState';
import { useTour } from '@/components/tour/GuidedTour';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { ErrorState, Skeleton } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { useConfig, useMe, useSignOut, useUpdateMe } from '@/lib/queries';

export default function ProfilePage() {
  const me = useMe();
  const cfg = useConfig();
  if (me.isError || cfg.isError) return <ErrorState error={me.error ?? cfg.error} onRetry={() => { me.refetch(); cfg.refetch(); }} />;
  if (me.isLoading || !cfg.data) return <div className="flex flex-col gap-4"><Skeleton className="h-8 w-40" /><Skeleton className="h-64 w-full rounded-2xl" /></div>;
  if (!me.data) return <SignedOutState icon={<UserRound aria-hidden className="size-6" />} title="Sign in to manage your profile" description="Your profile and work preferences are saved to your account." />;
  return <Profile me={me.data} cfg={cfg.data} />;
}

function Profile({ me, cfg }: { me: MeResponse; cfg: ConfigResponse }) {
  const update = useUpdateMe();
  const signOut = useSignOut();
  const toast = useToast();
  const router = useRouter();
  const tour = useTour();
  const init = () => ({
    fullName: me.user.fullName ?? '', phone: me.user.phone ?? '', district: me.user.district ?? '', taluka: me.user.taluka ?? '',
    experienceBand: me.user.experienceBand ?? '', categories: me.preferences.categories, subTrades: me.preferences.subTrades, alerts: me.preferences.alerts,
  });
  const [f, setF] = useState(init);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  useEffect(() => setF(init()), [me.user.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (patch: Partial<typeof f>) => { setF((x) => ({ ...x, ...patch })); setErrors({}); };
  const toggle = (k: 'categories' | 'subTrades', v: string) => set({ [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });

  const save = () => {
    const p = profileStepSchema.safeParse({ ...f, taluka: f.taluka || undefined });
    const e: Record<string, string> = {};
    if (!p.success) for (const i of p.error.issues) e[String(i.path[0])] ??= i.message;
    if (!f.categories.length) e.categories = 'Select at least one category.';
    if (Object.keys(e).length || !p.success) return setErrors(e);
    const allowed = new Set(cfg.categories.filter((c) => f.categories.includes(c.slug)).flatMap((c) => c.subTrades.map((s) => s.slug)));
    update.mutate(
      { fullName: p.data.fullName, phone: p.data.phone || null, district: p.data.district, taluka: p.data.taluka || null, experienceBand: p.data.experienceBand,
        categories: f.categories, subTrades: f.subTrades.filter((s) => allowed.has(s)), alerts: f.alerts, onboardingComplete: true },
      { onSuccess: () => toast('Profile and preferences saved.'), onError: (err) => toast(err.message, 'error') },
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-title">Profile</h1>
          <p className="mt-1 text-sm">{me.user.email}{me.user.isDemo && ' · demo account'}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" leadingIcon={<CircleHelp aria-hidden className="size-4" />} onClick={() => tour.start({ fromBeginning: true })}>Replay tour</Button>
          <Button variant="ghost" leadingIcon={<LogOut aria-hidden className="size-4" />} loading={signOut.isPending} onClick={() => signOut.mutate(undefined, { onSuccess: () => router.push('/') })}>Sign out</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/tracked" className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 hover:border-primary-light">
          <Bookmark aria-hidden className="size-6 text-primary" /><span><span className="block text-2xl font-bold text-title">{me.counts.tracked}</span><span className="text-sm">Tracked</span></span>
        </Link>
        <Link href="/pipeline" className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 hover:border-primary-light">
          <BriefcaseBusiness aria-hidden className="size-6 text-primary" /><span><span className="block text-2xl font-bold text-title">{me.counts.pipeline}</span><span className="text-sm">In pipeline</span></span>
        </Link>
      </div>

      <form noValidate onSubmit={(e) => { e.preventDefault(); save(); }} className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
        <h2 className="text-lg font-bold text-title">Business profile</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name" required error={errors.fullName}>{(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={f.fullName} onChange={(e) => set({ fullName: e.target.value })} />}</Field>
          <Field label="Mobile / WhatsApp number" error={errors.phone}>{(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} />}</Field>
          <Field label="District" required error={errors.district}>{(p) => (
            <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={f.district} onChange={(e) => set({ district: e.target.value })}>
              <option value="">Choose a district</option>{cfg.districts.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
            </Select>)}</Field>
          <Field label="Taluka">{(p) => <TextInput id={p.id} value={f.taluka} onChange={(e) => set({ taluka: e.target.value })} />}</Field>
          <Field label="Experience" required error={errors.experienceBand}>{(p) => (
            <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={f.experienceBand} onChange={(e) => set({ experienceBand: e.target.value })}>
              <option value="">Choose experience</option>{cfg.experienceBands.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
            </Select>)}</Field>
        </div>

        <h2 className="mt-2 text-lg font-bold text-title">All categories &amp; sub-trades</h2>
        <div className="flex flex-col gap-4">
          {cfg.categories.map((c) => (
            <div key={c.slug} className="flex flex-col gap-2">
              <Chip selected={f.categories.includes(c.slug)} onClick={() => toggle('categories', c.slug)} className="w-fit">{c.name}</Chip>
              {f.categories.includes(c.slug) && c.subTrades.length > 0 && (
                <div className="ml-4 flex flex-wrap gap-2 border-l-2 border-primary-lighter pl-3">
                  {c.subTrades.map((s) => <Chip key={s.slug} selected={f.subTrades.includes(s.slug)} onClick={() => toggle('subTrades', s.slug)}>{s.name}</Chip>)}
                </div>
              )}
            </div>
          ))}
          {errors.categories && <p role="alert" className="text-sm text-error">{errors.categories}</p>}
        </div>

        <fieldset className="mt-2">
          <legend className="text-lg font-bold text-title">Alert preferences</legend>
          <p className="mt-1 text-xs text-body/80">Saved to your account. Alerts currently appear in the app only; push, SMS and WhatsApp delivery aren&apos;t available yet.</p>
          <div className="mt-3 flex flex-col gap-1">
            {([['closingSoon', 'Closing-soon deadlines'], ['corrigendum', 'Corrigendum notices'], ['whatsappDigest', 'WhatsApp digest (not delivered yet)']] as const).map(([k, label]) => (
              <label key={k} className="flex h-11 cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" className="size-5 accent-[#1B60E0]" checked={f.alerts[k]} onChange={(e) => set({ alerts: { ...f.alerts, [k]: e.target.checked } })} />{label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex justify-end"><Button type="submit" size="lg" loading={update.isPending}>Save changes</Button></div>
      </form>
    </div>
  );
}
