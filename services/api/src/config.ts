function int(name: string, fallback: number) {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

const isProduction = process.env.NODE_ENV === 'production';

export const config = {
  isProduction,
  port: int('API_PORT', 4000),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://tenderdekho:tenderdekho@localhost:5432/tenderdekho',
  defaultState: process.env.DEFAULT_STATE ?? 'maharashtra',
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || null,
  // Demo login can never be enabled in production, whatever the flag says.
  demoLoginEnabled: !isProduction && process.env.ALLOW_DEMO_LOGIN === 'true',
  sessionTtlDays: int('SESSION_TTL_DAYS', 30),
  closingSoonDays: int('ALERT_CLOSING_SOON_DAYS', 3),
  corrigendumLookbackDays: int('ALERT_CORRIGENDUM_LOOKBACK_DAYS', 14),
};
