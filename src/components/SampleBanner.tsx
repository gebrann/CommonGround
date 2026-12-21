import { ArrowLeft, FlaskConical, Trash2 } from 'lucide-react';
import type { DataScope, SampleDataStatus } from '../lib/types';

interface SampleBannerProps {
  scope: DataScope;
  sampleStatus: SampleDataStatus;
  busy: boolean;
  onSwitchScope: (scope: DataScope) => void;
  onLoadSample: () => void;
  onClearSample: () => void;
}

export function SampleBanner({
  scope,
  sampleStatus,
  busy,
  onSwitchScope,
  onLoadSample,
  onClearSample,
}: SampleBannerProps) {
  if (scope === 'sample') {
    return (
      <section
        aria-label="Sample data controls"
        className="flex flex-col gap-3 rounded-xl border border-demo-border bg-demo-bg px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-2.5">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-demo" aria-hidden="true" />
          <div className="text-sm text-demo">
            <p className="font-semibold">
              Sample Demo Mode ({sampleStatus.sampleProblemCount} sample{' '}
              {sampleStatus.sampleProblemCount === 1 ? 'problem' : 'problems'})
            </p>
            <p className="text-xs opacity-90">
              These entries are solely for demonstration and are never mixed with your real submissions (
              {sampleStatus.realProblemCount} live).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => onSwitchScope('real')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-demo-border bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-stone-soft disabled:opacity-60"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Live Data</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onClearSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-danger-border bg-danger-bg px-3 py-1.5 text-xs font-medium text-danger transition-colors hover:opacity-90 disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear Sample Data</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-line bg-surface px-3.5 py-2.5 text-xs text-ink-muted">
      <div className="flex items-center gap-2">
        <span className="inline-block h-2 w-2 rounded-full bg-forest" aria-hidden="true" />
        <span>
          Viewing <strong className="font-medium text-ink">Live Submissions</strong> (
          {sampleStatus.realProblemCount} total). Sample data is kept strictly separate.
        </span>
      </div>
      <div className="flex items-center gap-2">
        {sampleStatus.loaded ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => onSwitchScope('sample')}
              className="inline-flex items-center gap-1.5 rounded-md border border-demo-border bg-demo-bg px-2.5 py-1 font-medium text-demo transition-colors hover:opacity-90 disabled:opacity-60"
            >
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View Sample Demo ({sampleStatus.sampleProblemCount})</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onClearSample}
              className="rounded-md px-2 py-1 font-medium text-ink-subtle transition-colors hover:bg-stone-soft hover:text-ink disabled:opacity-60"
            >
              Clear Demo
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-md border border-stone-line bg-paper px-2.5 py-1 font-medium text-ink transition-colors hover:bg-stone-soft disabled:opacity-60"
          >
            <FlaskConical className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
            <span>Load Sample Data (Demo)</span>
          </button>
        )}
      </div>
    </div>
  );
}
