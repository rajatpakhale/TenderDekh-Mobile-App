/**
 * Language state for the mobile app (English / Marathi).
 * Guests: stored on the device. Signed-in users: also saved to `business.preferredLanguage` through PATCH /api/me,
 * the existing per-user language preference. Switching only re-renders text; screens, queries and form state stay.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { HIGH_VALUE_THRESHOLD, PORTAL_LABELS, type ConfigResponse } from '@tenderdekho/shared';
import { useMe, useUpdateMe } from '../queries';
import { en, type Dict } from './en';
import { mr } from './mr';
import { categoryMr, districtMr, portalMr, subTradeMr } from './taxonomy';

export type Lang = 'en' | 'mr';
const dicts: Record<Lang, Dict> = { en, mr };
const STORAGE_KEY = 'td_lang_v1';

interface Ctx {
  lang: Lang; t: Dict; setLang: (l: Lang) => void; ready: boolean;
}
const LangCtx = createContext<Ctx>({ lang: 'en', t: en, setLang: () => {}, ready: false });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');
  const [ready, setReady] = useState(false);
  const me = useMe();
  const update = useUpdateMe();
  const chosenThisSession = useRef(false);
  const syncedFor = useRef<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => { if (v === 'en' || v === 'mr') setLangState(v); })
      .finally(() => setReady(true));
  }, []);

  // On sign-in: a choice made on this device before signing in is saved to the account; otherwise the
  // account's saved language wins. Hindi is stored by the API but the app UI is English/Marathi only.
  useEffect(() => {
    const m = me.data;
    if (!m || !ready || syncedFor.current === m.user.id) return;
    syncedFor.current = m.user.id;
    const server = m.business.preferredLanguage;
    if (chosenThisSession.current && server !== lang) update.mutate({ business: { preferredLanguage: lang } });
    else if (server === 'en' || server === 'mr') {
      setLangState(server);
      AsyncStorage.setItem(STORAGE_KEY, server).catch(() => {});
    }
  }, [me.data, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const setLang = useCallback((l: Lang) => {
    chosenThisSession.current = true;
    setLangState(l);
    AsyncStorage.setItem(STORAGE_KEY, l).catch(() => {});
    if (me.data && me.data.business.preferredLanguage !== l) update.mutate({ business: { preferredLanguage: l } });
  }, [me.data, update]);

  const value = useMemo(() => ({ lang, t: dicts[lang], setLang, ready }), [lang, setLang, ready]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

export const useI18n = () => useContext(LangCtx);

// ------------------------------------------------------------------ data labels
export function useLabels(cfg?: ConfigResponse) {
  const { lang, t } = useI18n();
  return useMemo(() => {
    const mrOr = (map: Record<string, string>, slug: string, fallback: string) => (lang === 'mr' ? map[slug] ?? fallback : fallback);
    const categoryEn = (slug: string | null) => cfg?.categories.find((c) => c.slug === slug)?.name ?? slug ?? '';
    return {
      district: (slug: string | null) => (slug ? mrOr(districtMr, slug, cfg?.districts.find((d) => d.slug === slug)?.name ?? slug) : null),
      category: (slug: string | null) => (slug ? mrOr(categoryMr, slug, categoryEn(slug)) : null),
      categoryEn,
      categoryMr: (slug: string) => categoryMr[slug] ?? categoryEn(slug),
      subTrade: (slug: string) => {
        const en = cfg?.categories.flatMap((c) => c.subTrades).find((s) => s.slug === slug)?.name ?? slug;
        return mrOr(subTradeMr, slug, en);
      },
      portal: (p: string) => mrOr(portalMr, p, PORTAL_LABELS[p] ?? p),
      option: (map: Record<string, string>, value: string | null, fallback?: string) => (value ? map[value] ?? fallback ?? value : null),
      validation: (msg: string | undefined) => (msg ? t.validation[msg] ?? msg : undefined),
      milestone: (label: string) => (lang === 'mr' ? milestoneMr[label] ?? label : label),
      highValue: HIGH_VALUE_THRESHOLD,
    };
  }, [cfg, lang, t]);
}

const milestoneMr: Record<string, string> = {
  Published: 'प्रसिद्धी', 'Bid submission closes': 'बोली सादर करण्याची अंतिम मुदत', 'Technical bid opening': 'तांत्रिक बोली उघडणे',
  'Financial bid opening': 'आर्थिक बोली उघडणे', 'Pre-bid meeting': 'पूर्व-बोली बैठक',
};

// ------------------------------------------------------------------ locale formatting
const TZ = 'Asia/Kolkata';
// Marathi with Latin digits: amounts and dates stay easy to compare with source documents.
const locale = (l: Lang) => (l === 'mr' ? 'mr-IN-u-nu-latn' : 'en-IN');

export function formatMoney(v: number | null | undefined, lang: Lang): string | null {
  if (v == null || Number.isNaN(v)) return null;
  const t = dicts[lang];
  const n = (x: number) => x.toLocaleString(locale(lang), { maximumFractionDigits: 2 });
  if (v >= 1e7) return `₹${n(v / 1e7)} ${t.money.crore}`;
  if (v >= 1e5) return `₹${n(v / 1e5)} ${t.money.lakh}`;
  return `₹${v.toLocaleString(locale(lang), { maximumFractionDigits: 0 })}`;
}

export function formatDate(iso: string | null | undefined, lang: Lang): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString(locale(lang), { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });
}

export function formatDateTime(iso: string | null | undefined, lang: Lang): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  const date = formatDate(iso, lang);
  const time = d.toLocaleTimeString(locale(lang), { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ });
  return `${date}, ${time} ${dicts[lang].time.ist}`;
}

export function relativeTime(iso: string, lang: Lang, now = Date.now()): string {
  const t = dicts[lang].time;
  const diff = new Date(iso).getTime() - now;
  const abs = Math.abs(diff);
  const future = diff >= 0;
  if (abs >= 86_400_000) { const n = Math.floor(abs / 86_400_000); return future ? t.inDays(n) : t.daysAgo(n); }
  if (abs >= 3_600_000) { const n = Math.floor(abs / 3_600_000); return future ? t.inHours(n) : t.hoursAgo(n); }
  if (abs >= 60_000) { const n = Math.floor(abs / 60_000); return future ? t.inMinutes(n) : t.minutesAgo(n); }
  return future ? t.soon : t.now;
}
