import { Lightbulb, MapPin } from 'lucide-react';
import { formatRelativeTime } from '../lib/format';
import type { ProblemSummary } from '../lib/types';
import { StatusBadge } from './StatusBadge';

interface ProblemCardProps {
  problem: ProblemSummary;
  onSelect: (id: string) => void;
}

export function ProblemCard({ problem, onSelect }: ProblemCardProps) {
  return (
    <article className="group flex flex-col rounded-xl border border-stone-line bg-surface p-5 transition-colors hover:border-forest/50">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-stone-soft px-2 py-0.5 text-[11px] font-medium text-ink-muted">
            {problem.category}
          </span>
          {problem.isSample && (
            <span className="rounded-md border border-demo-border bg-demo-bg px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-demo uppercase">
              Sample
            </span>
          )}
        </div>
        <StatusBadge status={problem.status} compact />
      </div>

      <h3 className="mb-1.5 text-base font-semibold leading-snug text-ink">
        <button
          type="button"
          onClick={() => onSelect(problem.id)}
          className="text-left transition-colors group-hover:text-forest focus-visible:rounded"
        >
          {problem.title}
        </button>
      </h3>

      <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-ink-muted">
        {problem.description}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-stone-line/80 pt-3 text-xs text-ink-subtle">
        <span className="inline-flex min-w-0 items-center gap-1">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{problem.location}</span>
        </span>

        <div className="flex items-center gap-3 shrink-0">
          <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
            <Lightbulb className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
            <span>
              {problem.solutionCount} {problem.solutionCount === 1 ? 'solution' : 'solutions'}
            </span>
          </span>
          <span title={problem.updatedAt}>{formatRelativeTime(problem.updatedAt)}</span>
        </div>
      </div>
    </article>
  );
}
