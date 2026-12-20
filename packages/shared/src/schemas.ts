import { z } from 'zod';
import { CATEGORIES, DISTRICTS } from './taxonomy';
import { businessPatchSchema } from './business';

const districtSlugs = DISTRICTS.map((d) => d.slug) as [string, ...string[]];
const categorySlugs = CATEGORIES.map((c) => c.slug) as [string, ...string[]];
const subTradeSlugs = CATEGORIES.flatMap((c) => c.subTrades.map((s) => s.slug)) as [string, ...string[]];

export const experienceBandSchema = z.enum(['<1', '1-3', '3-5', '5+']);

/** Indian mobile number: optional +91 / 0 prefix, then 10 digits starting 6–9. */
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ''))
  .refine((v) => v === '' || /^(\+91|0)?[6-9]\d{9}$/.test(v), {
    message: 'Enter a 10-digit Indian mobile number, for example 98765 43210.',
  });

export const profileStepSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(120, 'Name is too long.'),
  phone: phoneSchema.optional(),
  district: z.enum(districtSlugs, { message: 'Choose your district.' }),
  taluka: z.string().trim().max(80, 'Taluka is too long.').optional(),
  experienceBand: z.enum(['<1', '1-3', '3-5', '5+'], { message: 'Choose your experience.' }),
});

export const preferencesStepSchema = z.object({
  categories: z.array(z.enum(categorySlugs)).min(1, 'Select at least one category.'),
  subTrades: z.array(z.enum(subTradeSlugs)).default([]),
});

export const tourStateSchema = z.object({
  status: z.enum(['completed', 'skipped']),
  version: z.number().int().positive(),
  at: z.string(),
});

export const updateMeSchema = z
  .object({
    fullName: profileStepSchema.shape.fullName,
    phone: phoneSchema.nullable(),
    district: profileStepSchema.shape.district,
    taluka: z.string().trim().max(80).nullable(),
    experienceBand: experienceBandSchema,
    categories: preferencesStepSchema.shape.categories,
    subTrades: z.array(z.enum(subTradeSlugs)),
    districts: z.array(z.enum(districtSlugs)),
    alerts: z.object({
      closingSoon: z.boolean(),
      corrigendum: z.boolean(),
      whatsappDigest: z.boolean(),
    }),
    onboardingComplete: z.boolean(),
    business: businessPatchSchema,
    ui: z.object({
      tour: tourStateSchema.nullable().optional(),
      // The mobile app has its own tour content, so its progress is stored separately.
      mobileTour: tourStateSchema.nullable().optional(),
      onboardingSkippedAt: z.string().nullable().optional(),
    }),
  })
  .partial()
  .strict();

export type ProfileStepInput = z.input<typeof profileStepSchema>;
export type PreferencesStepInput = z.input<typeof preferencesStepSchema>;
export type UpdateMeInput = z.input<typeof updateMeSchema>;
export type TourState = z.infer<typeof tourStateSchema>;

export const tenderQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  quick: z.enum(['today', '7d', 'high']).optional(),
  district: z.enum(districtSlugs).optional(),
  category: z.enum(categorySlugs).optional(),
  subTrades: z
    .string()
    .optional()
    .transform((v) => (v ? v.split(',').filter(Boolean) : []))
    .pipe(z.array(z.enum(subTradeSlugs))),
  sort: z.enum(['newest', 'closing', 'value', 'fit']).default('newest'),
  minValue: z.coerce.number().nonnegative().optional(),
  maxValue: z.coerce.number().positive().optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type TenderQuery = z.input<typeof tenderQuerySchema>;
