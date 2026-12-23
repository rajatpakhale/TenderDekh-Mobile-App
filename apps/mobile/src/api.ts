/**
 * Client for the TenderDekho REST API (services/api). The session is the API's httpOnly cookie, which
 * React Native's native networking stores and resends. No third-party or TenderProcure credentials live here.
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/$/, '');
  if (Platform.OS === 'web') return ''; // same origin (see scripts/mobile-web-preview.mjs)
  // In development, reach the API on the machine running the Expo dev server.
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:4000`;
}
export const API_URL = resolveBaseUrl();

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public issues?: { path: (string | number)[]; message: string }[]) {
    super(message);
  }
}
/** The request never reached the API (offline, DNS, server down). */
export class NetworkError extends Error {}

export const isUnauthenticated = (e: unknown) => e instanceof ApiError && e.status === 401;

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      credentials: 'include',
      ...rest,
      headers: { Accept: 'application/json', ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new NetworkError('network');
  }
  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (!res.ok) {
    const d = (data ?? {}) as { error?: string; message?: string; issues?: ApiError['issues'] };
    throw new ApiError(res.status, d.error ?? 'error', d.message ?? `Request failed (${res.status})`, d.issues);
  }
  return data as T;
}
function safeJson(t: string) {
  try { return JSON.parse(t); } catch { return null; }
}
