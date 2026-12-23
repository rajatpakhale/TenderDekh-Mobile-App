import { useMemo } from 'react';
import { navigate, useLoc } from '../router';

type Opts = { scroll?: boolean };
const router = {
  push: (href: string, o?: Opts) => navigate(href, { scroll: o?.scroll }),
  replace: (href: string, o?: Opts) => navigate(href, { replace: true, scroll: o?.scroll }),
  back: () => history.back(),
  refresh: () => {},
  prefetch: () => {},
};
export const useRouter = () => router;
export const usePathname = () => useLoc().path;
export function useSearchParams() {
  const { search } = useLoc();
  return useMemo(() => new URLSearchParams(search), [search]);
}
