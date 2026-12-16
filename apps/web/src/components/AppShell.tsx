'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, BriefcaseBusiness, Bookmark, ChevronDown, CircleHelp, Compass, LogOut, MapPin, UserRound, WifiOff } from 'lucide-react';
import { Logo } from './Logo';
import { Button } from './ui/Button';
import { cn } from './ui/cn';
import { useSignInPrompt } from './SignInPrompt';
import { useTour } from './tour/GuidedTour';
import { useMe, useSignOut } from '@/lib/queries';

export const NAV = [
  { href: '/discover', label: 'Discover', icon: Compass, tour: 'nav-discover' },
  { href: '/tracked', label: 'Tracked', icon: Bookmark, tour: 'nav-tracked' },
  { href: '/pipeline', label: 'Bid Pipeline', icon: BriefcaseBusiness, tour: 'nav-pipeline' },
  { href: '/alerts', label: 'Alerts', icon: Bell, tour: 'nav-alerts' },
  { href: '/profile', label: 'Profile', icon: UserRound, tour: 'nav-profile' },
] as const;

const isActive = (path: string, href: string) => path === href || path.startsWith(`${href}/`) || (href === '/discover' && path.startsWith('/tenders'));
const initialsOf = (s: string) => s.split(/[\s@.]+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

function SidebarNavigation({ path }: { path: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 p-4 lg:block">
      <div className="card-soft flex h-full flex-col px-4 py-5">
        <Link href="/discover" className="px-2"><Logo /></Link>
        <nav aria-label="Main" className="mt-8">
          <ul className="flex flex-col gap-1.5">
            {NAV.map(({ href, label, icon: Icon, tour }) => {
              const active = isActive(path, href);
              return (
                <li key={href}>
                  <Link href={href} data-tour={tour} aria-current={active ? 'page' : undefined}
                    className={cn('flex h-12 items-center gap-3 rounded-full px-2 text-sm font-semibold transition-colors', active ? 'bg-title text-white' : 'text-title hover:bg-white')}>
                    <span className={cn('icon-tile size-9', active ? 'bg-white/15' : 'border border-primary-lighter bg-white')}><Icon aria-hidden className="size-[18px]" /></span>
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <p className="mt-auto rounded-2xl bg-white/70 p-3 text-xs text-body">Bids are submitted on official government portals, not in TenderDekho.</p>
      </div>
    </aside>
  );
}

/** Floating pill navigation: the active item expands into a dark pill with its label. */
function MobileBottomNavigation({ path }: { path: string }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
      <ul className="flex items-center gap-1.5 rounded-full bg-white/95 p-1.5 shadow-[0_10px_30px_-8px_rgb(11_21_40/0.35)] backdrop-blur">
        {NAV.map(({ href, label, icon: Icon, tour }) => {
          const active = isActive(path, href);
          const short = label === 'Bid Pipeline' ? 'Pipeline' : label;
          return (
            <li key={href}>
              <Link href={href} data-tour={tour} aria-current={active ? 'page' : undefined} aria-label={active ? undefined : label}
                className={cn('flex h-12 items-center justify-center rounded-full transition-all duration-200',
                  active ? 'gap-2 bg-title pl-1.5 pr-4 text-white' : 'w-12 border border-primary-lighter text-title')}>
                <span className={cn('icon-tile size-9', active && 'bg-white text-title')}><Icon aria-hidden className="size-5" /></span>
                {active && <span className="text-sm font-semibold">{short}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function GreetingMenu() {
  const { data: me } = useMe();
  const signOut = useSignOut();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  if (!me) return null;
  const first = (me.user.fullName ?? '').split(' ')[0] || 'there';
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className="flex h-12 items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-3 shadow-sm">
        <span className="icon-tile size-9 bg-primary text-sm font-bold text-white">{initialsOf(me.user.fullName ?? me.user.email)}</span>
        <span className="text-sm text-body">Hello, <span className="font-semibold text-title">{first}!</span></span>
        <ChevronDown aria-hidden className="size-4 text-body" />
      </button>
      {open && (
        <div role="menu" className="card absolute left-0 top-14 z-50 w-64 p-2">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-title">{me.business.firmName ?? me.user.fullName ?? 'Your account'}</p>
            <p className="truncate text-xs">{me.user.email}</p>
          </div>
          <Link role="menuitem" href="/profile" onClick={() => setOpen(false)} className="flex h-11 items-center gap-2 rounded-full px-3 text-sm hover:bg-primary-lightest"><UserRound aria-hidden className="size-4" />Profile &amp; preferences</Link>
          <button role="menuitem" type="button" onClick={() => signOut.mutate(undefined, { onSuccess: () => router.push('/') })} className="flex h-11 w-full items-center gap-2 rounded-full px-3 text-sm hover:bg-primary-lightest"><LogOut aria-hidden className="size-4" />Sign out</button>
        </div>
      )}
    </div>
  );
}

const roundBtn = 'inline-flex size-12 items-center justify-center rounded-full bg-white text-title shadow-sm hover:bg-primary-lightest';

function TopBar() {
  const { data: me, isLoading } = useMe();
  const { openSignIn } = useSignInPrompt();
  const tour = useTour();
  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-2 bg-gradient-to-b from-canvas via-canvas/90 to-transparent px-4 sm:px-6">
      {me ? <GreetingMenu /> : (
        <>
          <Link href="/discover" className="lg:hidden"><Logo compact /></Link>
          {!isLoading && <span className="hidden text-sm text-body sm:inline lg:ml-0">Exploring as guest</span>}
        </>
      )}
      <span className="ml-1 hidden h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold text-title shadow-sm md:inline-flex">
        <MapPin aria-hidden className="size-4 text-primary" />Maharashtra
      </span>
      <div className="ml-auto flex items-center gap-2">
        <button type="button" onClick={() => tour.start()} className={roundBtn} aria-label="Take a tour" title="Take a tour">
          <CircleHelp aria-hidden className="size-5" />
        </button>
        <Link href="/alerts" aria-label="Alerts" title="Alerts" className={roundBtn}><Bell aria-hidden className="size-5" /></Link>
        {!me && !isLoading && <Button onClick={() => openSignIn()} className="h-12">Sign in</Button>}
      </div>
    </header>
  );
}

function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  if (!offline) return null;
  return (
    <div role="status" className="mx-4 flex items-center justify-center gap-2 rounded-full bg-tertiary-lightest px-4 py-2 text-sm font-medium text-tertiary-dark sm:mx-6">
      <WifiOff aria-hidden className="size-4" />You&apos;re offline. Showing what was already loaded; changes can&apos;t be saved until you reconnect.
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <div className="flex min-h-dvh">
      <SidebarNavigation path={path} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <OfflineBanner />
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-32 pt-2 sm:px-6 lg:pb-12">{children}</main>
      </div>
      <MobileBottomNavigation path={path} />
    </div>
  );
}
