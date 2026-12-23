import type { MeResponse } from '@tenderdekho/shared';

/** Which parts of the business profile are filled in (same rules as the web Profile). Registrations and capacity are optional. */
export function profileCompletion(me: MeResponse) {
  const b = me.business;
  const parts = [
    !!(me.user.fullName && b.firmName && b.firmType && me.user.district && me.user.experienceBand),
    !!(b.gstin || b.udyamNumber || b.contractorRegistration),
    !!(b.turnoverBand || b.largestContractBand || b.preferredValueMin != null || b.preferredValueMax != null),
    me.preferences.categories.length > 0,
  ];
  return { parts, done: parts.filter(Boolean).length, total: parts.length };
}
