import { CheckCircle2, ClipboardList, Clock, Lightbulb, Plus } from 'lucide-react';
import { STATUSES, type DataScope, type ImpactStats, type ProblemStatus } from '../lib/types';

interface ImpactViewProps {
  stats: ImpactStats | null;
  scope: DataScope;
  loading: boolean;
  onOpenReport: () => void;
  onSwitchToExplore: () => void;
}

const STATUS_BAR_COLORS: Record<ProblemStatus, string> = {
  New: 'bg-status-new',
  'In Progress': 'bg-status-progress',
  Resolved: 'bg-status-resolved',
};

export function ImpactView({ stats, scope, loading, onOpenReport, onSwitchToExplore }: ImpactViewProps) {
  if (loading && !stats) {
    return (
      <div className="rounded-xl border border-stone-line bg-surface p-10 text-center text-sm text-ink-muted">
        Calculating impact statistics from stored records...
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  const maxCategoryTotal = Math.max(1, ...stats.byCategory.map((item) => item.total));
  const solutionCoverage =
    stats.totalProblems === 0
      ? 0
      : Math.round((stats.problemsWithSolutions / stats.totalProblems) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink">
            Impact Overview
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {scope === 'sample'
              ? 'Calculated strictly from clearly labeled sample demonstration records.'
              : 'Calculated live from real submissions stored in Cloudflare D1.'}
          </p>
        </div>
        <span
          className={`inline-flex w-fit items-center rounded-full border px-3 py-1 text-xs font-medium ${
            scope === 'sample'
              ? 'border-demo-border bg-demo-bg text-demo'
              : 'border-forest-border bg-forest-soft text-forest'
          }`}
        >
          {scope === 'sample' ? 'Sample Demo Data' : 'Live Database Data'}
        </span>
      </div>

      {/* Primary KPI cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-stone-line bg-surface p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between text-ink-subtle">
            <span className="text-xs font-medium">Problems Reported</span>
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="font-serif text-3xl font-semibold text-ink">{stats.totalProblems}</p>
          <p className="mt-1 text-xs text-ink-subtle">{stats.newCount} currently new</p>
        </div>

        <div className="rounded-xl border border-stone-line bg-surface p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between text-status-progress">
            <span className="text-xs font-medium text-ink-subtle">In Progress</span>
            <Clock className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="font-serif text-3xl font-semibold text-ink">{stats.inProgressCount}</p>
          <p className="mt-1 text-xs text-ink-subtle">Actively being addressed</p>
        </div>

        <div className="rounded-xl border border-stone-line bg-surface p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between text-forest">
            <span className="text-xs font-medium text-ink-subtle">Resolved</span>
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="font-serif text-3xl font-semibold text-ink">{stats.resolvedCount}</p>
          <p className="mt-1 text-xs text-ink-subtle">{stats.resolutionRate}% resolution rate</p>
        </div>

        <div className="rounded-xl border border-stone-line bg-surface p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between text-forest">
            <span className="text-xs font-medium text-ink-subtle">Solutions Suggested</span>
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="font-serif text-3xl font-semibold text-ink">{stats.totalSolutions}</p>
          <p className="mt-1 text-xs text-ink-subtle">
            {solutionCoverage}% of issues have ideas
          </p>
        </div>
      </div>

      {stats.totalProblems === 0 ? (
        <section className="rounded-2xl border border-dashed border-stone-line bg-surface px-6 py-12 text-center">
          <h2 className="font-serif text-xl font-semibold text-ink">No impact data recorded yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
            CommonGround never fabricates statistics. Submit the first real problem to start tracking
            progress and resolution rates, or inspect the Explore view to try the optional demo mode.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-hover"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Report First Problem</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToExplore}
              className="rounded-lg border border-stone-line bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-stone-soft"
            >
              Go to Explore
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Status distribution */}
          <section className="rounded-xl border border-stone-line bg-surface p-5">
            <h2 className="text-sm font-semibold text-ink">Status Breakdown</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Current stage of all {stats.totalProblems} tracked{' '}
              {stats.totalProblems === 1 ? 'problem' : 'problems'}.
            </p>

            <div className="mt-5 space-y-4">
              {STATUSES.map((status) => {
                const count = stats.byStatus[status] ?? 0;
                const percent =
                  stats.totalProblems === 0 ? 0 : Math.round((count / stats.totalProblems) * 100);
                return (
                  <div key={status}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{status}</span>
                      <span className="text-ink-muted">
                        {count} ({percent}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-soft">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${STATUS_BAR_COLORS[status]}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Category breakdown */}
          <section className="rounded-xl border border-stone-line bg-surface p-5">
            <h2 className="text-sm font-semibold text-ink">Reports by Category</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Total reported and resolved within each category.
            </p>

            <div className="mt-5 space-y-3.5">
              {stats.byCategory.map((item) => {
                const width = item.total === 0 ? 0 : Math.round((item.total / maxCategoryTotal) * 100);
                return (
                  <div key={item.category}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{item.category}</span>
                      <span className="text-ink-muted">
                        {item.total} total · {item.resolved} resolved
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-stone-soft">
                      <div
                        className="h-full rounded-full bg-forest/80 transition-all duration-300"
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
