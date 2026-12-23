/** Fetch wrapper for the TenderDekho REST API (same-origin, proxied by Next). */
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public issues?: { path: (string | number)[]; message: string }[]) {
    super(message);
  }
}
/** The request never reached the server (offline, DNS, API down). */
export class NetworkError extends Error {}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(path, {
      credentials: 'same-origin',
      ...rest,
      headers: { ...(json !== undefined ? { 'content-type': 'application/json' } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new NetworkError("Can't reach TenderDekho. Check your internet connection.");
  }
  if (res.status === 502 || res.status === 504) throw new NetworkError("TenderDekho's server isn't responding right now.");
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, body?.error ?? 'error', body?.message ?? 'Something went wrong. Please try again.', body?.issues);
  }
  return body as T;
}

export const isUnauthenticated = (e: unknown) => e instanceof ApiError && e.status === 401;
