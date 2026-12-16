'use client';
import { useEffect, useRef, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { useConfig, useGoogleLogin } from '@/lib/queries';

declare global {
  interface Window {
    google?: { accounts: { id: {
      initialize: (o: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: string }) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
    } } };
  }
}

let gisPromise: Promise<void> | null = null;
function loadGis() {
  gisPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { gisPromise = null; reject(new Error('gis')); };
    document.head.appendChild(s);
  });
  return gisPromise;
}

/**
 * Renders Google's own "Continue with Google" button (Google Identity Services) and
 * exchanges the ID token with POST /api/auth/google. No fake sign-in: when the server has
 * no GOOGLE_CLIENT_ID, the button is shown disabled with an explanation.
 */
export function GoogleSignInButton({ onSignedIn, width = 320 }: { onSignedIn: (r: { onboardingComplete: boolean }) => void; width?: number }) {
  const { data: cfg } = useConfig();
  const login = useGoogleLogin();
  const ref = useRef<HTMLDivElement>(null);
  const [loadError, setLoadError] = useState(false);
  const clientId = cfg?.auth.googleClientId;
  const cb = useRef(onSignedIn);
  cb.current = onSignedIn;

  useEffect(() => {
    if (!clientId || !ref.current) return;
    let cancelled = false;
    loadGis()
      .then(() => {
        if (cancelled || !ref.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: ({ credential }) => login.mutate(credential, { onSuccess: (r) => cb.current(r) }),
        });
        window.google.accounts.id.renderButton(ref.current, { theme: 'filled_blue', size: 'large', text: 'continue_with', shape: 'pill', width });
      })
      .catch(() => !cancelled && setLoadError(true));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, width]);

  if (cfg && !clientId) {
    return (
      <div className="flex flex-col gap-2">
        <button type="button" disabled className="h-12 w-full cursor-not-allowed rounded-full bg-disabled px-5 font-semibold text-body/70">Continue with Google</button>
        <p className="text-xs text-body/80">Google sign-in isn&apos;t configured in this environment (GOOGLE_CLIENT_ID is not set).</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={ref} className="flex min-h-11 justify-center" aria-busy={!cfg || login.isPending} />
      {loadError && <p className="flex items-center gap-1.5 text-sm text-error"><CircleAlert aria-hidden className="size-4" />Couldn&apos;t load Google sign-in. Check your connection and reload.</p>}
      {login.isError && <p role="alert" className="flex items-center gap-1.5 text-sm text-error"><CircleAlert aria-hidden className="size-4" />{login.error.message}</p>}
    </div>
  );
}
