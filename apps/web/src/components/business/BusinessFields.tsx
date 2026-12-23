'use client';
/**
 * Business-profile form sections shared by onboarding and Profile.
 * Validation here is format-only (GSTIN checksum, Udyam pattern, PIN). Nothing is verified with
 * government systems, and the UI must never say or imply that it was.
 */
import type { ReactNode } from 'react';
import { Info, MessageCircle } from 'lucide-react';
import {
  formFromMe, issuesToErrors, patchFor, validate, SECTION_OF,
  type BForm, type ConfigResponse, type Errors, type MeResponse, type Section,
} from '@tenderdekho/shared';
export { formFromMe, issuesToErrors, patchFor, validate, SECTION_OF, type BForm, type Errors, type Section };
import { Chip } from '@/components/ui/Chip';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { cn } from '@/components/ui/cn';

// ------------------------------------------------------------------ building blocks
interface SectionProps { f: BForm; set: (patch: Partial<BForm>) => void; errors: Errors; cfg: ConfigResponse }

export function SubHeading({ icon, title, hint }: { icon?: ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex items-start gap-3">
      {icon && <span className="icon-tile size-10 shrink-0 bg-primary-lightest text-primary">{icon}</span>}
      <div>
        <h2 className="text-base font-bold text-title">{title}</h2>
        {hint && <p className="mt-0.5 text-sm text-body/80">{hint}</p>}
      </div>
    </div>
  );
}

/** Single-choice pill group (radio semantics). */
export function PillRadios<T extends string>({ legend, hint, name, options, value, onChange, error, required, cols = 'sm:grid-cols-4' }: {
  legend: string; hint?: string; name: string; options: readonly { value: T; label: string }[]; value: string; onChange: (v: T) => void;
  error?: string; required?: boolean; cols?: string;
}) {
  return (
    <fieldset aria-describedby={error ? `${name}-err` : undefined}>
      <legend className="text-sm font-semibold text-title">
        {legend} {required ? <span className="text-error" aria-hidden>*</span> : <span className="font-normal text-body/70">(optional)</span>}
      </legend>
      {hint && <p className="mt-1 text-xs text-body/80">{hint}</p>}
      <div className={cn('mt-2 grid grid-cols-2 gap-2', cols)}>
        {options.map((o) => (
          <label key={o.value} className={cn('flex min-h-11 cursor-pointer items-center justify-center rounded-full border px-3 py-2 text-center text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary',
            value === o.value ? 'border-title bg-title text-white' : error ? 'border-error bg-white text-title' : 'border-primary-lighter bg-white text-title shadow-sm hover:bg-primary-lightest')}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" aria-invalid={!!error || undefined} />
            {o.label}
          </label>
        ))}
      </div>
      {error && <p id={`${name}-err`} role="alert" className="mt-2 text-sm text-error">{error}</p>}
    </fieldset>
  );
}

// ------------------------------------------------------------------ sections
export function AboutYouFields({ f, set, errors, cfg, email }: SectionProps & { email: string }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field label="Full name" required error={errors.fullName}>
          {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} autoComplete="name" value={f.fullName} onChange={(e) => set({ fullName: e.target.value })} />}
        </Field>
      </div>
      <Field label="Email" required hint="From your Google account. It can't be changed here.">
        {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} readOnly value={email} />}
      </Field>
      <Field label="Mobile / WhatsApp number" hint="10-digit Indian mobile number." error={errors.phone}>
        {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={f.phone} onChange={(e) => set({ phone: e.target.value })} />}
      </Field>
      <Field label="District" required hint="Your main district in Maharashtra." error={errors.district}>
        {(p) => (
          <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={f.district} onChange={(e) => set({ district: e.target.value })}>
            <option value="">Choose a district</option>
            {cfg.districts.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Taluka" error={errors.taluka}>
        {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={f.taluka} onChange={(e) => set({ taluka: e.target.value })} />}
      </Field>
      <div className="sm:col-span-2">
        <PillRadios legend="Experience" hint="How long has your business been doing government work?" name="experience" required
          options={cfg.experienceBands} value={f.experienceBand} onChange={(v) => set({ experienceBand: v })} error={errors.experienceBand} />
      </div>
    </div>
  );
}

export function FirmFields({ f, set, errors, cfg }: SectionProps) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field label="Firm or business name" required hint="As it appears on your registrations." error={errors.firmName}>
          {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} autoComplete="organization" value={f.firmName} onChange={(e) => set({ firmName: e.target.value })} />}
        </Field>
      </div>
      <Field label="Firm type" required error={errors.firmType}>
        {(p) => (
          <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={f.firmType} onChange={(e) => set({ firmType: e.target.value })}>
            <option value="">Choose firm type</option>
            {cfg.business.firmTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Your role" hint="For example Proprietor, Partner, Director." error={errors.designation}>
        {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} autoComplete="organization-title" value={f.designation} onChange={(e) => set({ designation: e.target.value })} />}
      </Field>
      <div className="sm:col-span-2">
        <Field label="Business address" error={errors.addressLine}>
          {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} autoComplete="street-address" value={f.addressLine} onChange={(e) => set({ addressLine: e.target.value })} />}
        </Field>
      </div>
      <Field label="PIN code" hint="Maharashtra PIN codes start with 40–44." error={errors.pincode}>
        {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} inputMode="numeric" autoComplete="postal-code" maxLength={6} value={f.pincode} onChange={(e) => set({ pincode: e.target.value.replace(/\D/g, '') })} />}
      </Field>
    </div>
  );
}

export function RegistrationFields({ f, set, errors }: Omit<SectionProps, 'cfg'>) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="GSTIN" hint="15 characters, for example 27ABCDE1234F1Z0." error={errors.gstin}>
        {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} autoCapitalize="characters" spellCheck={false} maxLength={15} className="uppercase" value={f.gstin} onChange={(e) => set({ gstin: e.target.value.toUpperCase() })} />}
      </Field>
      <Field label="Udyam registration number" hint="Format UDYAM-MH-00-0000000." error={errors.udyamNumber}>
        {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} autoCapitalize="characters" spellCheck={false} maxLength={19} className="uppercase" value={f.udyamNumber} onChange={(e) => set({ udyamNumber: e.target.value.toUpperCase() })} />}
      </Field>
      <div className="sm:col-span-2">
        <Field label="Contractor registration" hint="Department and class, for example “PWD Maharashtra, Class III”." error={errors.contractorRegistration}>
          {(p) => <TextInput id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={f.contractorRegistration} onChange={(e) => set({ contractorRegistration: e.target.value })} />}
        </Field>
      </div>
      <div className="sm:col-span-2">
        <PillRadios legend="DPIIT-recognised startup?" name="dpiit" cols="sm:grid-cols-3"
          options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'unsure', label: 'Not sure' }] as const}
          value={f.dpiit} onChange={(v) => set({ dpiit: v })} />
      </div>
      <p className="flex items-start gap-2 rounded-2xl bg-primary-lightest p-3 text-xs text-body sm:col-span-2">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
        We check only the format of these numbers. TenderDekho does not verify them with GST, Udyam or DPIIT systems.
      </p>
    </div>
  );
}

export function CapacityFields({ f, set, errors, cfg }: SectionProps) {
  const steps = cfg.business.valueSteps;
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Annual turnover" hint="Latest financial year." error={errors.turnoverBand}>
        {(p) => (
          <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={f.turnoverBand} onChange={(e) => set({ turnoverBand: e.target.value })}>
            <option value="">Prefer not to say</option>
            {cfg.business.turnoverBands.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Largest government contract completed" error={errors.largestContractBand}>
        {(p) => (
          <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={f.largestContractBand} onChange={(e) => set({ largestContractBand: e.target.value })}>
            <option value="">Prefer not to say</option>
            {cfg.business.contractBands.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
        )}
      </Field>
      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-semibold text-title">Tender values you want to see <span className="font-normal text-body/70">(optional)</span></legend>
        <p className="mt-1 text-xs text-body/80">Lets you filter Discover to this range. It doesn&apos;t hide anything unless you turn the filter on.</p>
        <div className="mt-2 grid grid-cols-2 gap-5">
          <Field label="From" hideOptional error={errors.preferredValueMin}>
            {(p) => (
              <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={f.valueMin} onChange={(e) => set({ valueMin: e.target.value })}>
                <option value="">No minimum</option>
                {steps.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Up to" hideOptional error={errors.preferredValueMax}>
            {(p) => (
              <Select id={p.id} aria-describedby={p.describedBy} invalid={p.invalid} value={f.valueMax} onChange={(e) => set({ valueMax: e.target.value })}>
                <option value="">No maximum</option>
                {steps.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </Select>
            )}
          </Field>
        </div>
      </fieldset>
    </div>
  );
}

export function PreferenceFields({ f, set, errors, cfg, nested }: SectionProps & { nested?: boolean }) {
  const toggle = (k: 'categories' | 'subTrades', slug: string) => set({ [k]: f[k].includes(slug) ? f[k].filter((s) => s !== slug) : [...f[k], slug] });
  const chosen = cfg.categories.filter((c) => f.categories.includes(c.slug) && c.subTrades.length);
  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="text-sm font-semibold text-title">Work categories <span className="text-error" aria-hidden>*</span> <span className="font-normal text-body/80">— choose one or more</span></legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {cfg.categories.map((c) => <Chip key={c.slug} selected={f.categories.includes(c.slug)} onClick={() => toggle('categories', c.slug)}>{c.name}</Chip>)}
        </div>
        {errors.categories && <p role="alert" className="mt-2 text-sm text-error">{errors.categories}</p>}
      </fieldset>
      {chosen.length > 0 && (
        <fieldset className={cn('rounded-3xl p-4', nested ? 'bg-primary-lightest' : 'bg-primary-lightest')}>
          <legend className="sr-only">Sub-trades</legend>
          <p className="text-sm font-semibold text-title">Refine by sub-trade <span className="font-normal text-body/80">(optional)</span></p>
          <p className="mt-1 text-xs text-body/80">Narrow down the type of work within the categories you chose.</p>
          <div className="mt-3 flex flex-col gap-4">
            {chosen.map((c) => (
              <div key={c.slug}>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-body/80">{c.name}</p>
                <div className="flex flex-wrap gap-2">
                  {c.subTrades.map((s) => <Chip key={s.slug} selected={f.subTrades.includes(s.slug)} onClick={() => toggle('subTrades', s.slug)}>{s.name}</Chip>)}
                </div>
              </div>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}

export function NotificationFields({ f, set, errors, cfg, onAddPhone, showAlerts }: SectionProps & { onAddPhone?: () => void; showAlerts?: boolean }) {
  return (
    <div className="flex flex-col gap-5">
      <div className={cn('rounded-3xl border p-4', errors.whatsappConsent ? 'border-error' : 'border-primary-lighter')}>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#1B60E0]" checked={f.whatsappConsent}
            aria-describedby="wa-note" aria-invalid={!!errors.whatsappConsent || undefined}
            onChange={(e) => set({ whatsappConsent: e.target.checked })} />
          <span className="text-sm">
            <span className="flex items-center gap-1.5 font-semibold text-title"><MessageCircle aria-hidden className="size-4 text-secondary-dark" />Send me tender updates on WhatsApp</span>
            <span id="wa-note" className="mt-1 block text-xs text-body/80">
              {f.phone.trim() ? `Updates would go to ${f.phone.trim()}. ` : 'Needs a mobile number. '}
              WhatsApp delivery isn&apos;t live yet — we&apos;re saving your choice so it&apos;s ready. You can withdraw consent at any time in Profile.
            </span>
          </span>
        </label>
        {errors.whatsappConsent && (
          <p role="alert" className="mt-3 flex flex-wrap items-center gap-2 text-sm text-error">
            {errors.whatsappConsent}
            {onAddPhone && <button type="button" onClick={onAddPhone} className="font-semibold text-primary-dark underline underline-offset-2">Add mobile number</button>}
          </p>
        )}
      </div>

      {showAlerts && (
        <fieldset>
          <legend className="text-sm font-semibold text-title">In-app alerts</legend>
          <p className="mt-1 text-xs text-body/80">Alerts appear in the app only; push and SMS delivery aren&apos;t available yet.</p>
          <div className="mt-2 flex flex-col gap-1">
            {([['closingSoon', 'Closing-soon deadlines'], ['corrigendum', 'Corrigendum notices']] as const).map(([k, label]) => (
              <label key={k} className="flex h-11 cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" className="size-5 accent-[#1B60E0]" checked={f.alerts[k]} onChange={(e) => set({ alerts: { ...f.alerts, [k]: e.target.checked } })} />{label}
              </label>
            ))}
            <label className={cn('flex h-11 items-center gap-3 text-sm', f.whatsappConsent ? 'cursor-pointer' : 'text-body/60')}>
              <input type="checkbox" className="size-5 accent-[#1B60E0]" disabled={!f.whatsappConsent} checked={f.whatsappConsent && f.alerts.whatsappDigest}
                onChange={(e) => set({ alerts: { ...f.alerts, whatsappDigest: e.target.checked } })} />
              Daily WhatsApp digest {f.whatsappConsent ? '(not delivered yet)' : '(turn on WhatsApp updates first)'}
            </label>
          </div>
        </fieldset>
      )}

      <PillRadios legend="Preferred language" hint="For future messages. The app itself is in English for now." name="language" required cols="sm:grid-cols-3"
        options={cfg.business.languages} value={f.preferredLanguage} onChange={(v) => set({ preferredLanguage: v as BForm["preferredLanguage"] })} />
    </div>
  );
}
