/**
 * Profile-form state, validation and PATCH building shared by the web and mobile clients.
 * Validation is format-only (GSTIN checksum, Udyam pattern, PIN). Nothing is verified with government systems.
 */
import { firmSchema, notificationsSchema, registrationsSchema } from './business';
import { preferencesStepSchema, profileStepSchema, type UpdateMeInput } from './schemas';
import type { ConfigResponse, MeResponse } from './types';

export type Section = 'business' | 'registrations' | 'preferences' | 'notifications';
export type Errors = Record<string, string | undefined>;

export interface BForm {
  fullName: string; phone: string; district: string; taluka: string; experienceBand: string;
  firmName: string; firmType: string; designation: string; addressLine: string; pincode: string;
  gstin: string; udyamNumber: string; dpiit: '' | 'yes' | 'no' | 'unsure'; contractorRegistration: string;
  turnoverBand: string; largestContractBand: string; valueMin: string; valueMax: string;
  categories: string[]; subTrades: string[];
  whatsappConsent: boolean; preferredLanguage: 'en' | 'mr' | 'hi';
  alerts: MeResponse['preferences']['alerts'];
}

export function formFromMe(me: MeResponse): BForm {
  const b = me.business;
  return {
    fullName: me.user.fullName ?? '', phone: me.user.phone ?? '', district: me.user.district ?? '', taluka: me.user.taluka ?? '',
    experienceBand: me.user.experienceBand ?? '',
    firmName: b.firmName ?? '', firmType: b.firmType ?? '', designation: b.designation ?? '', addressLine: b.addressLine ?? '', pincode: b.pincode ?? '',
    gstin: b.gstin ?? '', udyamNumber: b.udyamNumber ?? '', dpiit: b.dpiitStartup === true ? 'yes' : b.dpiitStartup === false ? 'no' : '',
    contractorRegistration: b.contractorRegistration ?? '', turnoverBand: b.turnoverBand ?? '', largestContractBand: b.largestContractBand ?? '',
    valueMin: b.preferredValueMin != null ? String(b.preferredValueMin) : '', valueMax: b.preferredValueMax != null ? String(b.preferredValueMax) : '',
    categories: me.preferences.categories, subTrades: me.preferences.subTrades,
    whatsappConsent: b.whatsappConsent, preferredLanguage: b.preferredLanguage, alerts: me.preferences.alerts,
  };
}

/** Which section a field (error key) belongs to, so callers can jump to it. */
export const SECTION_OF: Record<string, Section> = {
  fullName: 'business', phone: 'business', district: 'business', taluka: 'business', experienceBand: 'business',
  firmName: 'business', firmType: 'business', designation: 'business', addressLine: 'business', pincode: 'business',
  gstin: 'registrations', udyamNumber: 'registrations', dpiitStartup: 'registrations', contractorRegistration: 'registrations',
  turnoverBand: 'registrations', largestContractBand: 'registrations', preferredValueMin: 'registrations', preferredValueMax: 'registrations',
  categories: 'preferences', subTrades: 'preferences', whatsappConsent: 'notifications', preferredLanguage: 'notifications',
};

export function issuesToErrors(issues: { path: PropertyKey[]; message: string }[]): Errors {
  const e: Errors = {};
  for (const i of issues) e[String(i.path[i.path.length - 1] ?? 'form')] ??= i.message;
  return e;
}

const nz = (v: string) => (v.trim() === '' ? null : v.trim());
const num = (v: string) => (v === '' ? null : Number(v));

/** Client-side check of one section; returns errors keyed by field. */
export function validate(section: Section, f: BForm): Errors {
  const out: Errors = {};
  const add = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) => {
    if (!r.success) Object.assign(out, { ...issuesToErrors(r.error!.issues), ...out });
  };
  if (section === 'business') {
    add(profileStepSchema.safeParse({ fullName: f.fullName, phone: f.phone, district: f.district, taluka: f.taluka || undefined, experienceBand: f.experienceBand }));
    add(firmSchema.safeParse({ firmName: f.firmName, firmType: f.firmType, designation: f.designation, addressLine: f.addressLine, pincode: f.pincode }));
  } else if (section === 'registrations') {
    add(registrationsSchema.safeParse({
      gstin: f.gstin, udyamNumber: f.udyamNumber, contractorRegistration: f.contractorRegistration,
      preferredValueMin: num(f.valueMin), preferredValueMax: num(f.valueMax),
    }));
  } else if (section === 'preferences') {
    add(preferencesStepSchema.safeParse({ categories: f.categories, subTrades: f.subTrades }));
  } else {
    add(notificationsSchema.safeParse({ whatsappConsent: f.whatsappConsent, preferredLanguage: f.preferredLanguage }));
    if (f.whatsappConsent && !f.phone.trim()) out.whatsappConsent = 'Add a mobile number first so we know where WhatsApp updates would go.';
  }
  return out;
}

/** PATCH /api/me body for one section. Empty optional fields are sent as null (cleared). */
export function patchFor(section: Section, f: BForm, cfg: ConfigResponse): UpdateMeInput {
  if (section === 'business') {
    return {
      fullName: f.fullName.trim(), phone: nz(f.phone), district: f.district, taluka: nz(f.taluka), experienceBand: f.experienceBand as never,
      business: { firmName: f.firmName.trim(), firmType: f.firmType as never, designation: nz(f.designation), addressLine: nz(f.addressLine), pincode: nz(f.pincode) },
    };
  }
  if (section === 'registrations') {
    return {
      business: {
        gstin: nz(f.gstin), udyamNumber: nz(f.udyamNumber), dpiitStartup: f.dpiit === 'yes' ? true : f.dpiit === 'no' ? false : null,
        contractorRegistration: nz(f.contractorRegistration), turnoverBand: nz(f.turnoverBand) as never, largestContractBand: nz(f.largestContractBand) as never,
        preferredValueMin: num(f.valueMin), preferredValueMax: num(f.valueMax),
      },
    };
  }
  if (section === 'preferences') {
    // Drop sub-trades whose parent category was deselected.
    const allowed = new Set(cfg.categories.filter((c) => f.categories.includes(c.slug)).flatMap((c) => c.subTrades.map((s) => s.slug)));
    return { categories: f.categories as never, subTrades: f.subTrades.filter((s) => allowed.has(s)) as never };
  }
  return {
    business: { whatsappConsent: f.whatsappConsent, preferredLanguage: f.preferredLanguage },
    alerts: { ...f.alerts, whatsappDigest: f.whatsappConsent && f.alerts.whatsappDigest },
  };
}
