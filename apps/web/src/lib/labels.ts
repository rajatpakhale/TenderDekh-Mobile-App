import type { ConfigResponse } from '@tenderdekho/shared';

export const districtName = (cfg: ConfigResponse | undefined, slug: string | null | undefined) =>
  (slug && cfg?.districts.find((d) => d.slug === slug)?.name) || slug || null;

export const categoryName = (cfg: ConfigResponse | undefined, slug: string | null | undefined) =>
  (slug && cfg?.categories.find((c) => c.slug === slug)?.name) || slug || null;

export const subTradeName = (cfg: ConfigResponse | undefined, slug: string) =>
  cfg?.categories.flatMap((c) => c.subTrades).find((s) => s.slug === slug)?.name ?? slug;
