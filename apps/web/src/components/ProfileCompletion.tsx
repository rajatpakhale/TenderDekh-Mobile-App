'use client';
import Link from 'next/link';
import { ArrowRight, Building2 } from 'lucide-react';
import type { MeResponse } from '@tenderdekho/shared';

/** Which parts of the business profile are filled in. Registrations and capacity are optional. */
export function profileCompletion(me: MeResponse) {
  const b = me.business;
  const parts = [
    { key: 'business', label: 'Business details', done: !!(me.user.fullName && b.firmName && b.firmType && me.user.district && me.user.experienceBand) },
    { key: 'registrations', label: 'Registrations', done: !!(b.gstin || b.udyamNumber || b.contractorRegistration) },
    { key: 'capacity', label: 'Capacity', done: !!(b.turnoverBand || b.largestContractBand || b.preferredValueMin != null || b.preferredValueMax != null) },
    { key: 'preferences', label: 'Work preferences', done: me.preferences.categories.length > 0 },
  ];
  return { parts, done: parts.filter((p) => p.done).length, total: parts.length };
}

/** Highlight card (layout language) nudging users to finish setup or fill in optional business details. */
export function ProfileCompletionCard({ me }: { me: MeResponse }) {
  const { parts, done, total } = profileCompletion(me);
  if (me.user.onboardingComplete && done === total) return null;
  const setup = !me.user.onboardingComplete;
  const missing = parts.filter((p) => !p.done).map((p) => p.label.toLowerCase());
  return (
    <section aria-label="Profile completion" className="highlight p-5">
      <div className="flex items-start gap-4">
        <span className="icon-tile size-12 bg-white/55 text-secondary-dark"><Building2 aria-hidden className="size-6" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-title">{setup ? 'Finish setting up your profile' : 'Complete your business profile'}</h2>
          <p className="mt-0.5 text-sm text-title/80">
            {setup ? 'Add your firm and work details to see preference matches and sort by fit.' : `Add ${missing.join(', ')} so your profile is ready when you shortlist tenders.`}
          </p>
          <div className="mt-3 flex items-center gap-2" aria-label={`${done} of ${total} sections complete`}>
            {parts.map((p) => <span key={p.key} className={`h-1.5 flex-1 rounded-full ${p.done ? 'bg-secondary-dark' : 'bg-white/60'}`} />)}
            <span className="text-xs font-semibold text-secondary-dark">{done}/{total}</span>
          </div>
        </div>
      </div>
      <Link href={setup ? '/onboarding' : '/profile'} className="mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-title shadow-sm hover:bg-secondary-lightest">
        {setup ? 'Complete setup' : 'Add details'}<ArrowRight aria-hidden className="size-4" />
      </Link>
    </section>
  );
}
