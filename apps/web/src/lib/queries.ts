'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AlertItem, ConfigResponse, MeResponse, SyncStatusResponse, TenderDetail, TenderListResponse, TenderSummary, UpdateMeInput,
} from '@tenderdekho/shared';
import { api, isUnauthenticated } from './api';

export const keys = {
  config: ['config'] as const,
  me: ['me'] as const,
  tenders: (params: string) => ['tenders', params] as const,
  tender: (id: string) => ['tender', id] as const,
  tracked: ['tracked'] as const,
  pipeline: ['pipeline'] as const,
  alerts: ['alerts'] as const,
  sync: ['sync'] as const,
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

export function useTenders(params: URLSearchParams) {
  const qs = params.toString();
  return useQuery({
    queryKey: keys.tenders(qs),
    queryFn: () => api<TenderListResponse>(`/api/tenders?${qs}`),
    placeholderData: (prev) => prev,
  });
}

export function useTender(id: string) {
  return useQuery({ queryKey: keys.tender(id), queryFn: () => api<TenderDetail>(`/api/tenders/${id}`), retry: (n, e: any) => e?.status !== 404 && n < 2 });
}

type TrackedItem = TenderSummary & { pipelineStage: 'shortlisted' | null; trackedAt: string; pipelineAddedAt: string | null };
export function useTracked(enabled: boolean) {
  return useQuery({ queryKey: keys.tracked, queryFn: () => api<{ items: TrackedItem[] }>('/api/me/tracked'), enabled });
}
export function usePipeline(enabled: boolean) {
  return useQuery({ queryKey: keys.pipeline, queryFn: () => api<{ items: TrackedItem[] }>('/api/me/pipeline'), enabled });
}

export function useAlerts() {
  return useQuery({ queryKey: keys.alerts, queryFn: () => api<{ items: AlertItem[] }>('/api/alerts') });
}

export function useSyncStatus() {
  return useQuery({ queryKey: keys.sync, queryFn: () => api<SyncStatusResponse>('/api/sync/status'), staleTime: 5 * 60_000 });
}

function useInvalidateUserData() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['tenders'] }),
      qc.invalidateQueries({ queryKey: ['tender'] }),
      qc.invalidateQueries({ queryKey: keys.tracked }),
      qc.invalidateQueries({ queryKey: keys.pipeline }),
      qc.invalidateQueries({ queryKey: keys.alerts }),
      qc.invalidateQueries({ queryKey: keys.me }),
    ]);
}

export function useToggleTrack() {
  const invalidate = useInvalidateUserData();
  return useMutation({
    mutationFn: (id: string) => api<{ tracked: boolean; inPipeline: boolean }>(`/api/me/tracked/${id}`, { method: 'POST' }),
    onSuccess: invalidate,
  });
}

export function useAddToPipeline() {
  const invalidate = useInvalidateUserData();
  return useMutation({
    mutationFn: (id: string) => api<{ tracked: true; inPipeline: true }>(`/api/me/pipeline/${id}`, { method: 'POST' }),
    onSuccess: invalidate,
  });
}

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateMeInput) => api<MeResponse>('/api/me', { method: 'PATCH', json: body }),
    onSuccess: (me) => {
      qc.setQueryData(keys.me, me);
      qc.invalidateQueries({ queryKey: ['tenders'] });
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

export function useGoogleLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (credential: string) => api<{ onboardingComplete: boolean }>('/api/auth/google', { method: 'POST', json: { credential } }),
    onSuccess: () => qc.invalidateQueries(),
  });
}
