import { Ban, CircleCheck, Clock, Lock, CircleHelp } from 'lucide-react';
import type { TenderStatus } from '@tenderdekho/shared';
import { Badge } from './ui/Badge';

/** Status is always text + icon, never colour alone (DESIGN.md §3, §10). */
export function TenderStatusBadge({ status }: { status: TenderStatus }) {
  switch (status) {
    case 'open': return <Badge tone="positive" icon={<CircleCheck aria-hidden className="size-3.5" />}>Open</Badge>;
    case 'closing_soon': return <Badge tone="attention" icon={<Clock aria-hidden className="size-3.5" />}>Closing soon</Badge>;
    case 'closed': return <Badge tone="muted" icon={<Lock aria-hidden className="size-3.5" />}>Closed</Badge>;
    case 'cancelled': return <Badge tone="danger" icon={<Ban aria-hidden className="size-3.5" />}>Cancelled</Badge>;
    default: return <Badge tone="muted" icon={<CircleHelp aria-hidden className="size-3.5" />}>Closing date not stated</Badge>;
  }
}
