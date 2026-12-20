import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AlertItem, ConfigResponse, MeResponse, TenderDetail, TenderListResponse, TenderSummary, UpdateMeInput,
} from '@tenderdekho/shared';
import { api, isUnauthenticated } from './api';

export const keys = {
  config: ['config'] as const,
  me: ['me'] as const,
  tender: (id: string) => ['tender', id] as const,
  tracked: ['tracked'] as const,
  pipeline: ['pipeline'] as const,
  alerts: ['alerts'] as const,
};

export function useConfig() {
  return useQuery({ queryKey: keys.config, queryFn: () => api<ConfigResponse>('/api/config'), staleTime: Infinity });
}

/** Signed-in user, or null for guests. */
export function useMe() {
  return useQuery({
    queryKey: keys.me,
    queryFn: async () => {
      try {
        return await api<MeResponse>('/api/me');
      } catch (e) {
        if (isUnauthenticated(e)) return null;
        throw e;
      }
    },
    staleTime: 60_000,
  });
}

export interface TenderFilters {
  q?: string; quick?: string; district?: string; category?: string; subTrades?: string[]; sort?: string; minValue?: number; maxValue?: number;
}
export function filtersToParams(f: TenderFilters, page = 1, pageSize = 10) {
  const p = new URLSearchParams();
  if (f.q?.trim()) p.set('q', f.q.trim());
  if (f.quick) p.set('quick', f.quick);
  if (f.district) p.set('district', f.district);
  if (f.category) p.set('category', f.category);
  if (f.subTrades?.length) p.set('subTrades', f.subTrades.join(','));
  if (f.sort) p.set('sort', f.sort);
  if (f.minValue != null) p.set('minValue', String(f.minValue));
  if (f.maxValue != null) p.set('maxValue', String(f.maxValue));
  p.set('page', String(page));
  p.set('pageSize', String(pageSize));
  return p;
}

/** Paged tender list for FlatList infinite scrolling. */
export function useTenderPages(f: TenderFilters, pageSize = 10) {
  return useInfiniteQuery({
    queryKey: ['tenders', 'pages', f, pageSize],
    queryFn: ({ pageParam }) => api<TenderListResponse>(`/api/tenders?${filtersToParams(f, pageParam, pageSize)}`),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: (prev) => prev,
  });
}

export function useTender(id: string) {
  return useQuery({
    queryKey: keys.tender(id),
    queryFn: () => api<TenderDetail>(`/api/tenders/${encodeURIComponent(id)}`),
    retry: (n, e: unknown) => (e as { status?: number })?.status !== 404 && n < 2,
  });
}

export type TrackedItem = TenderSummary & { pipelineStage: 'shortlisted' | null; trackedAt: string; pipelineAddedAt: string | null };
export function useTracked(enabled: boolean) {
  return useQuery({ queryKey: keys.tracked, queryFn: () => api<{ items: TrackedItem[] }>('/api/me/tracked'), enabled });
}
export function usePipeline(enabled: boolean) {
  return useQuery({ queryKey: keys.pipeline, queryFn: () => api<{ items: TrackedItem[] }>('/api/me/pipeline'), enabled });
}
export function useAlerts() {
  return useQuery({ queryKey: keys.alerts, queryFn: () => api<{ items: AlertItem[] }>('/api/alerts') });
}

function useInvalidateUserData() {
  const qc = useQueryClient();
  return () => Promise.all(['tenders', 'tender', 'tracked', 'pipeline', 'alerts', 'me'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
}

export function useToggleTrack() {
  const invalidate = useInvalidateUserData();
  return useMutation({
    mutationFn: (id: string) => api<{ tracked: boolean; inPipeline: boolean }>(`/api/me/tracked/${encodeURIComponent(id)}`, { method: 'POST' }),
    onSuccess: invalidate,
  });
}
export function useAddToPipeline() {
  const invalidate = useInvalidateUserData();
  return useMutation({
    mutationFn: (id: string) => api<{ tracked: true; inPipeline: true }>(`/api/me/pipeline/${encodeURIComponent(id)}`, { method: 'POST' }),
    onSuccess: invalidate,
  });
}

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateMeInput) => api<MeResponse>('/api/me', { method: 'PATCH', json: body }),
    onSuccess: (me, body) => {
      qc.setQueryData(keys.me, me);
      // Profile, preference and range changes affect match scores; UI-only changes don't.
      const keysChanged = Object.keys(body);
      if (keysChanged.some((k) => k !== 'ui')) qc.invalidateQueries({ queryKey: ['tenders'] });
    },
  });
}

export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api('/api/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      qc.setQueryData(keys.me, null);
      qc.removeQueries({ queryKey: keys.tracked });
      qc.removeQueries({ queryKey: keys.pipeline });
      qc.invalidateQueries();
    },
  });
}

export function useDemoLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ onboardingComplete: boolean }>('/api/auth/dev', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries(),
  });
}
