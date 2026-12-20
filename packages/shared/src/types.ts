import type { Category, District, SubTrade } from './taxonomy';
import type { TourState } from './schemas';
import type { BusinessProfile } from './business';

export type TenderStatus = 'open' | 'closing_soon' | 'closed' | 'cancelled' | 'unknown';

/** Preference match — how closely a tender aligns with saved preferences. NOT eligibility. */
export interface PreferenceMatch {
  score: number; // 0–100
  criteria: { key: 'category' | 'district' | 'subTrade'; label: string; matched: boolean }[];
}

export interface TenderSummary {
  id: string;
  sourcePortal: string;
  sourceId: string;
  nitNumber: string | null;
  title: string;
  authority: string | null;
  department: string | null;
  district: string | null;
  location: string | null;
  category: string | null;
  subTrades: string[];
  estimatedValue: number | null;
  emd: number | null;
  publishedAt: string | null;
  closingAt: string | null;
  status: TenderStatus;
  corrigendumCount: number;
  isDevFixture: boolean;
  match: PreferenceMatch | null;
  tracked: boolean;
  inPipeline: boolean;
}

export interface TenderDocument {
  id: string; name: string; docType: string | null; isMandatory: boolean; url: string | null; sizeBytes: number | null;
}
export interface TenderItem {
  id: string; lineNo: number; description: string; quantity: number | null; unit: string | null; estimatedRate: number | null;
}

export interface TenderDetail extends TenderSummary {
  tenderFee: number | null;
  openingAt: string | null;
  milestones: { label: string; at: string }[];
  sourceStatus: string | null;
  sourceUrl: string | null;
  description: string | null;
  eligibilitySummary: string | null;
  msmeExemption: boolean | null;
  startupExemption: boolean | null;
  latestCorrigendumAt: string | null;
  latestCorrigendumNote: string | null;
  detailSyncedAt: string | null;
  listSyncedAt: string | null;
  documents: TenderDocument[];
  items: TenderItem[];
  pipelineStage: 'shortlisted' | null;
}

export interface TenderListResponse {
  items: TenderSummary[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface MeResponse {
  user: {
    id: string;
    email: string;
    fullName: string | null;
    phone: string | null;
    district: string | null;
    taluka: string | null;
    experienceBand: '<1' | '1-3' | '3-5' | '5+' | null;
    onboardingComplete: boolean;
    isDemo: boolean;
  };
  preferences: {
    categories: string[];
    subTrades: string[];
    districts: string[];
    alerts: { closingSoon: boolean; corrigendum: boolean; whatsappDigest: boolean };
    ui: { tour?: TourState | null; mobileTour?: TourState | null; onboardingSkippedAt?: string | null };
  };
  business: BusinessProfile;
  counts: { tracked: number; pipeline: number };
}

export interface ConfigResponse {
  state: string;
  districts: District[];
  categories: Category[];
  quickFilters: { value: string; label: string }[];
  sortOptions: { value: string; label: string }[];
  pipelineStages: { value: string; label: string }[];
  experienceBands: { value: string; label: string }[];
  business: {
    firmTypes: { value: string; label: string }[];
    turnoverBands: { value: string; label: string }[];
    contractBands: { value: string; label: string }[];
    valueSteps: { value: number; label: string }[];
    languages: { value: string; label: string }[];
  };
  highValueThreshold: number;
  auth: { googleClientId: string | null; demoLoginEnabled: boolean };
  alertWindows: { closingSoonDays: number; corrigendumLookbackDays: number };
}

export interface AlertItem {
  id: string;
  type: 'closing_soon' | 'corrigendum';
  at: string;
  message: string;
  tender: Pick<TenderSummary, 'id' | 'title' | 'authority' | 'district' | 'closingAt' | 'isDevFixture'>;
  tracked: boolean;
}

export interface SyncStatusResponse {
  lastSuccessfulListSyncAt: string | null;
  recentRuns: { id: string; job: string; status: string; startedAt: string; finishedAt: string | null; recordsUpserted: number; error: string | null }[];
  tenderCount: number;
  devFixtureCount: number;
}

export type { SubTrade };
