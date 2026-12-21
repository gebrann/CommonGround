import { CheckCircle2, CircleDot, Clock } from 'lucide-react';
import type { ProblemStatus } from '../lib/types';

const STATUS_STYLES: Record<
  ProblemStatus,
  {
    label: string;
    className: string;
    Icon: typeof CircleDot;
  }
> = {
  New: {
    label: 'New',
    className: 'bg-status-new-bg text-status-new border-status-new-border',
    Icon: CircleDot,
  },
  'In Progress': {
    label: 'In Progress',
    className: 'bg-status-progress-bg text-status-progress border-status-progress-border',
    Icon: Clock,
  },
  Resolved: {
    label: 'Resolved',
    className: 'bg-status-resolved-bg text-status-resolved border-status-resolved-border',
    Icon: CheckCircle2,
  },
};

interface StatusBadgeProps {
  status: ProblemStatus;
  compact?: boolean;
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const { label, className, Icon } = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      } ${className}`}
    >
      <Icon className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
