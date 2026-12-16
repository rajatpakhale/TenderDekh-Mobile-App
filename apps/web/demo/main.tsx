import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { FlaskConical, RotateCcw } from 'lucide-react';
import { Providers } from '@/components/Providers';
import WelcomePage from '@/app/page';
import OnboardingPage from '@/app/onboarding/page';
import AppLayout from '@/app/(app)/layout';
import DiscoverPage from '@/app/(app)/discover/page';
import TenderDetailPage from '@/app/(app)/tenders/[id]/page';
import TrackedPage from '@/app/(app)/tracked/page';
import PipelinePage from '@/app/(app)/pipeline/page';
import AlertsPage from '@/app/(app)/alerts/page';
import ProfilePage from '@/app/(app)/profile/page';
import { navigate, useLoc } from './router';
import { resetDemo } from './mock-api';

// The detail page reads params through React's use(); give it a stable resolved promise per id.
const paramCache = new Map<string, Promise<{ id: string }>>();
const paramsFor = (id: string) => {
  let p = paramCache.get(id);
  if (!p) { p = Promise.resolve({ id }); paramCache.set(id, p); }
  return p;
};

function Routes() {
  const { path } = useLoc();
  useEffect(() => { document.title = 'TenderDekho — interactive demo'; }, []);
  if (path === '/') return <WelcomePage />;
  if (path === '/onboarding') return <OnboardingPage />;
  let page: React.ReactNode;
  if (path === '/discover') page = <DiscoverPage />;
  else if (path === '/tracked') page = <TrackedPage />;
  else if (path === '/pipeline') page = <PipelinePage />;
  else if (path === '/alerts') page = <AlertsPage />;
  else if (path === '/profile') page = <ProfilePage />;
  else if (path.startsWith('/tenders/')) { const id = path.slice(9); page = <TenderDetailPage key={id} params={paramsFor(id)} />; }
  else { navigate('/discover', { replace: true }); return null; }
  return <AppLayout>{page}</AppLayout>;
}

function DemoBar() {
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-title px-4 py-2 text-xs text-white">
      <span className="inline-flex items-center gap-1.5"><FlaskConical aria-hidden className="size-4 text-tertiary-highlight" />
        Interactive demo with sample tenders. Sign-in, tracking and preferences are stored in this browser only.</span>
      {confirm ? (
        <span className="inline-flex items-center gap-2">
          Reset everything?
          <button type="button" className="h-8 rounded-md bg-white px-2.5 font-semibold text-title" onClick={() => { resetDemo(); navigate('/', { replace: true }); location.reload(); }}>Reset</button>
          <button type="button" className="h-8 rounded-md px-2 underline" onClick={() => setConfirm(false)}>Cancel</button>
        </span>
      ) : (
        <button type="button" className="inline-flex h-8 items-center gap-1 rounded-md px-2 font-semibold underline-offset-2 hover:underline" onClick={() => setConfirm(true)}>
          <RotateCcw aria-hidden className="size-3.5" />Reset demo
        </button>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <Providers>
    <DemoBar />
    <Routes />
  </Providers>,
);
