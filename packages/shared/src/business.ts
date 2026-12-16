/** Business-profile options and validators (format checks only — no government verification). */
import { z } from 'zod';

export const FIRM_TYPES = [
  { value: 'proprietorship', label: 'Proprietorship' },
  { value: 'partnership', label: 'Partnership firm' },
  { value: 'llp', label: 'LLP' },
  { value: 'private_limited', label: 'Private limited company' },
  { value: 'public_limited', label: 'Public limited company' },
  { value: 'other', label: 'Other' },
] as const;

export const TURNOVER_BANDS = [
  { value: '<50L', label: 'Up to ₹50 lakh' },
  { value: '50L-1Cr', label: '₹50 lakh – ₹1 crore' },
  { value: '1-5Cr', label: '₹1 – 5 crore' },
  { value: '5-25Cr', label: '₹5 – 25 crore' },
  { value: '25-100Cr', label: '₹25 – 100 crore' },
  { value: '100Cr+', label: 'Above ₹100 crore' },
] as const;

export const CONTRACT_BANDS = [
  { value: 'none', label: 'No government contract completed yet' },
  { value: '<10L', label: 'Up to ₹10 lakh' },
  { value: '10-50L', label: '₹10 – 50 lakh' },
  { value: '50L-1Cr', label: '₹50 lakh – ₹1 crore' },
  { value: '1-5Cr', label: '₹1 – 5 crore' },
  { value: '5-25Cr', label: '₹5 – 25 crore' },
  { value: '25Cr+', label: 'Above ₹25 crore' },
] as const;

/** Steps offered for the preferred tender value range (INR). */
export const VALUE_STEPS = [
  { value: 1_000_000, label: '₹10 lakh' },
  { value: 5_000_000, label: '₹50 lakh' },
  { value: 10_000_000, label: '₹1 crore' },
  { value: 50_000_000, label: '₹5 crore' },
  { value: 100_000_000, label: '₹10 crore' },
  { value: 250_000_000, label: '₹25 crore' },
  { value: 1_000_000_000, label: '₹100 crore' },
] as const;

export const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'mr', label: 'मराठी (Marathi)' },
  { value: 'hi', label: 'हिंदी (Hindi)' },
] as const;

const GST_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** GSTIN check digit (mod-36 scheme used by the GST system). */
export function gstinCheckDigit(first14: string): string {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const v = GST_CHARS.indexOf(first14[i]!);
    const p = v * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(p / 36) + (p % 36);
  }
  return GST_CHARS[(36 - (sum % 36)) % 36]!;
}

export const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const isValidGstin = (v: string) => GSTIN_PATTERN.test(v) && gstinCheckDigit(v.slice(0, 14)) === v[14];
export const UDYAM_PATTERN = /^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/;
/** Maharashtra PIN codes fall in 400000–445999. */
export const MAHARASHTRA_PIN = /^4[0-4]\d{4}$/;

const upper = (s: string) => s.trim().toUpperCase().replace(/\s+/g, '');
const optionalText = (max: number, msg: string) => z.string().trim().max(max, msg).optional().or(z.literal('').transform(() => undefined));

export const gstinSchema = z.string().transform(upper).refine((v) => v === '' || GSTIN_PATTERN.test(v), {
  message: 'GSTIN is 15 characters, for example 27ABCDE1234F1Z0.',
}).refine((v) => v === '' || isValidGstin(v), { message: "This GSTIN's last character doesn't match. Check for a typing mistake." });

export const udyamSchema = z.string().transform(upper).refine((v) => v === '' || UDYAM_PATTERN.test(v), {
  message: 'Udyam number looks like UDYAM-MH-26-0012345.',
});

export const pincodeSchema = z.string().trim().refine((v) => v === '' || /^\d{6}$/.test(v), { message: 'PIN code is 6 digits.' })
  .refine((v) => v === '' || MAHARASHTRA_PIN.test(v), { message: 'Maharashtra PIN codes start with 40–44.' });

const bandValues = <T extends readonly { value: string }[]>(o: T) => o.map((x) => x.value) as [T[number]['value'], ...T[number]['value'][]];

/** Firm fields collected on onboarding step 1, alongside the personal profile. */
export const firmSchema = z.object({
  firmName: z.string().trim().min(2, 'Enter your firm or business name.').max(160, 'Name is too long.'),
  firmType: z.enum(bandValues(FIRM_TYPES), { message: 'Choose your firm type.' }),
  designation: optionalText(80, 'Designation is too long.'),
  addressLine: optionalText(240, 'Address is too long.'),
  pincode: pincodeSchema.optional(),
});

/** Onboarding step 2 — all optional. */
export const registrationsSchema = z.object({
  gstin: gstinSchema.optional(),
  udyamNumber: udyamSchema.optional(),
  dpiitStartup: z.boolean().nullable().optional(),
  contractorRegistration: optionalText(120, 'Keep this under 120 characters.'),
  turnoverBand: z.enum(bandValues(TURNOVER_BANDS)).nullable().optional(),
  largestContractBand: z.enum(bandValues(CONTRACT_BANDS)).nullable().optional(),
  preferredValueMin: z.number().nonnegative().nullable().optional(),
  preferredValueMax: z.number().positive().nullable().optional(),
}).refine((v) => v.preferredValueMin == null || v.preferredValueMax == null || v.preferredValueMin <= v.preferredValueMax, {
  path: ['preferredValueMax'], message: 'The maximum must be higher than the minimum.',
});

export const notificationsSchema = z.object({
  whatsappConsent: z.boolean(),
  preferredLanguage: z.enum(['en', 'mr', 'hi']),
});

/** Stored business profile as the API returns it. Empty strings are normalised to null. */
export interface BusinessProfile {
  firmName: string | null; firmType: string | null; designation: string | null; addressLine: string | null; pincode: string | null;
  gstin: string | null; udyamNumber: string | null; dpiitStartup: boolean | null; contractorRegistration: string | null;
  turnoverBand: string | null; largestContractBand: string | null; preferredValueMin: number | null; preferredValueMax: number | null;
  whatsappConsent: boolean; whatsappConsentAt: string | null; preferredLanguage: 'en' | 'mr' | 'hi';
}

export const emptyBusinessProfile = (): BusinessProfile => ({
  firmName: null, firmType: null, designation: null, addressLine: null, pincode: null, gstin: null, udyamNumber: null, dpiitStartup: null,
  contractorRegistration: null, turnoverBand: null, largestContractBand: null, preferredValueMin: null, preferredValueMax: null,
  whatsappConsent: false, whatsappConsentAt: null, preferredLanguage: 'en',
});

/** PATCH /api/me `business` payload: any subset; null or '' clears a field. */
export const businessPatchSchema = z.object({
  firmName: z.string().trim().min(2, 'Enter your firm or business name.').max(160).nullable(),
  firmType: z.enum(bandValues(FIRM_TYPES)).nullable(),
  designation: z.string().trim().max(80).nullable(),
  addressLine: z.string().trim().max(240).nullable(),
  pincode: pincodeSchema.nullable(),
  gstin: gstinSchema.nullable(),
  udyamNumber: udyamSchema.nullable(),
  dpiitStartup: z.boolean().nullable(),
  contractorRegistration: z.string().trim().max(120).nullable(),
  turnoverBand: z.enum(bandValues(TURNOVER_BANDS)).nullable(),
  largestContractBand: z.enum(bandValues(CONTRACT_BANDS)).nullable(),
  preferredValueMin: z.number().nonnegative().nullable(),
  preferredValueMax: z.number().positive().nullable(),
  whatsappConsent: z.boolean(),
  preferredLanguage: z.enum(['en', 'mr', 'hi']),
}).partial().strict();
export type BusinessPatch = z.input<typeof businessPatchSchema>;
