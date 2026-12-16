import type { TenderStatus } from '@tenderdekho/shared';
import { config } from './config';

export function tenderStatus(closingAt: Date | null, sourceStatus: string | null): TenderStatus {
  const s = sourceStatus?.toLowerCase();
  if (s === 'cancelled' || s === 'withdrawn') return 'cancelled';
  if (!closingAt) return 'unknown';
  const diff = closingAt.getTime() - Date.now();
  if (diff < 0) return 'closed';
  if (diff <= config.closingSoonDays * 86_400_000) return 'closing_soon';
  return 'open';
}
