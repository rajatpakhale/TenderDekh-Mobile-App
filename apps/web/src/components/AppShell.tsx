'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, BriefcaseBusiness, Bookmark, CircleHelp, Compass, LogOut, MapPin, UserRound, WifiOff } from 'lucide-react';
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

function SidebarNavigation({ path }: { path: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-white px-4 py-5 lg:flex">
      <Link href="/discover" className="px-2"><Logo /></Link>
      <nav aria-label="Main" className="mt-8">
        <ul className="flex flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon, tour }) => {
            const active = isActive(path, href);
            return (
              <li key={href}>
                <Link href={href} data-tour={tour} aria-current={active ? 'page' : undefined}
                  className={cn('flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold', active ? 'bg-primary-lighter text-primary-dark' : 'text-body hover:bg-primary-lightest')}>
                  <Icon aria-hidden className="size-5" />{label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <p className="mt-auto px-3 text-xs text-body/70">Bids are submitted on official government portals, not in TenderDekho.</p>
    </aside>
  );
}

function MobileBottomNavigation({ path }: { path: string }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="grid grid-cols-5">
        {NAV.map(({ href, label, icon: Icon, tour }) => {
          const active = isActive(path, href);
          return (
            <li key={href}>
              <Link href={href} data-tour={tour} aria-current={active ? 'page' : undefined}
                className={cn('flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold', active ? 'text-primary-dark' : 'text-body/80')}>
                <span className={cn('flex h-7 w-12 items-center justify-center rounded-full', active && 'bg-primary-lighter')}><Icon aria-hidden className="size-5" /></span>
                <span className="max-w-full truncate px-1">{label === 'Bid Pipeline' ? 'Pipeline' : label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ProfileMenu() {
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
  const initials = (me.user.fullName ?? me.user.email).split(/\s+/).map((s) => s[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} aria-label="Account menu"
        className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{initials}</button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-50 w-60 rounded-xl border border-line bg-white p-2 shadow-lg">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-title">{me.user.fullName ?? 'Your account'}</p>
            <p className="truncate text-xs">{me.user.email}</p>
          </div>
          <Link role="menuitem" href="/profile" onClick={() => setOpen(false)} className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm hover:bg-primary-lightest"><UserRound aria-hidden className="size-4" />Profile &amp; preferences</Link>
          <button role="menuitem" type="button" onClick={() => signOut.mutate(undefined, { onSuccess: () => router.push('/') })} className="flex h-10 w-full items-center gap-2 rounded-lg px-3 text-sm hover:bg-primary-lightest"><LogOut aria-hidden className="size-4" />Sign out</button>
        </div>
      )}
    </div>
  );
}

function TopBar() {
  const { data: me, isLoading } = useMe();
  const { openSignIn } = useSignInPrompt();
  const tour = useTour();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6">
      <Link href="/discover" className="lg:hidden"><Logo compact /></Link>
      <span className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-primary-lightest px-3 py-1.5 text-sm font-semibold text-primary-dark lg:ml-0">
        <MapPin aria-hidden className="size-4" />Maharashtra
      </span>
      <div className="ml-auto flex items-center gap-1">
        <button type="button" onClick={() => tour.start()} className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-primary-dark hover:bg-primary-lightest" aria-label="Take a tour">
          <CircleHelp aria-hidden className="size-5" /><span className="hidden sm:inline">Take a tour</span>
        </button>
        <Link href="/alerts" aria-label="Alerts" title="Alerts" className="inline-flex size-10 items-center justify-center rounded-lg text-body hover:bg-primary-lightest"><Bell aria-hidden className="size-5" /></Link>
        {me ? <ProfileMenu /> : !isLoading && <Button onClick={() => openSignIn()}>Sign in</Button>}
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
    <div role="status" className="flex items-center justify-center gap-2 bg-tertiary-lightest px-4 py-2 text-sm font-medium text-tertiary-dark">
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
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:pb-12">{children}</main>
      </div>
      <MobileBottomNavigation path={path} />
    </div>
  );
}
