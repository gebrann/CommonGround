import { AlertCircle, CheckCircle2, FlaskConical, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { FilterBar } from './components/FilterBar';
import { Header } from './components/Header';
import { ImpactView } from './components/ImpactView';
import { ProblemCard } from './components/ProblemCard';
import { ProblemDetailModal } from './components/ProblemDetailModal';
import { ReportModal } from './components/ReportModal';
import { SampleBanner } from './components/SampleBanner';
import {
  clearSampleData,
  getImpactStats,
  getSampleStatus,
  listProblems,
  loadSampleData,
} from './lib/api';
import type {
  AppView,
  Category,
  DataScope,
  ImpactStats,
  ProblemDetail,
  ProblemStatus,
  ProblemSummary,
  SampleDataStatus,
  SortOption,
} from './lib/types';

const EMPTY_SAMPLE_STATUS: SampleDataStatus = {
  loaded: false,
  sampleProblemCount: 0,
  sampleSolutionCount: 0,
  realProblemCount: 0,
};

const EMPTY_COUNTS: Record<ProblemStatus, number> = {
  New: 0,
  'In Progress': 0,
  Resolved: 0,
};

export function App() {
  const [activeView, setActiveView] = useState<AppView>('explore');
  const [scope, setScope] = useState<DataScope>('real');

  // Filters
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState<Category | 'All'>('All');
  const [status, setStatus] = useState<ProblemStatus | 'All'>('All');
  const [sort, setSort] = useState<SortOption>('newest');

  // Server data
  const [problems, setProblems] = useState<ProblemSummary[]>([]);
  const [stats, setStats] = useState<ImpactStats | null>(null);
  const [sampleStatus, setSampleStatus] = useState<SampleDataStatus>(EMPTY_SAMPLE_STATUS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [sampleBusy, setSampleBusy] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  // Modals & toast
  const [reportOpen, setReportOpen] = useState(false);
  const [selectedProblemId, setSelectedProblemId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Debounce search so rapid typing stays smooth
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 180);
    return () => window.clearTimeout(timer);
  }, [search]);

  const refreshData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [fetchedProblems, fetchedStats, fetchedSampleStatus] = await Promise.all([
        listProblems({
          scope,
          search: debouncedSearch,
          category,
          status,
          sort,
        }),
        getImpactStats(scope),
        getSampleStatus(),
      ]);
      setProblems(fetchedProblems);
      setStats(fetchedStats);
      setSampleStatus(fetchedSampleStatus);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Could not reach the CommonGround server. Make sure the backend is running.'
      );
    } finally {
      setLoading(false);
    }
  }, [scope, debouncedSearch, category, status, sort]);

  useEffect(() => {
    refreshData();
  }, [refreshData, refreshTick]);

  function resetFilters() {
    setSearch('');
    setDebouncedSearch('');
    setCategory('All');
    setStatus('All');
    setSort('newest');
  }

  function handleSwitchScope(nextScope: DataScope) {
    setScope(nextScope);
    setSelectedProblemId(null);
    resetFilters();
  }

  async function handleLoadSample() {
    setSampleBusy(true);
    setLoadError('');
    try {
      const result = await loadSampleData();
      setSampleStatus({
        loaded: result.loaded || result.sampleProblemCount > 0,
        sampleProblemCount: result.sampleProblemCount,
        sampleSolutionCount: result.sampleSolutionCount,
        realProblemCount: result.realProblemCount,
      });
      setScope('sample');
      resetFilters();
      showToast('Sample demo data loaded in separate Demo Mode.');
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to load sample data.');
    } finally {
      setSampleBusy(false);
    }
  }

  async function handleClearSample() {
    setSampleBusy(true);
    setLoadError('');
    try {
      const result = await clearSampleData();
      setSampleStatus({
        loaded: false,
        sampleProblemCount: result.sampleProblemCount,
        sampleSolutionCount: result.sampleSolutionCount,
        realProblemCount: result.realProblemCount,
      });
      setSelectedProblemId(null);
      if (scope === 'sample') {
        setScope('real');
        resetFilters();
      } else {
        await refreshData();
      }
      showToast('Sample demo data cleared. Live submissions untouched.');
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to clear sample data.');
    } finally {
      setSampleBusy(false);
    }
  }

  function handleProblemCreated(created: ProblemDetail) {
    setReportOpen(false);
    setScope('real');
    setActiveView('explore');
    resetFilters();
    setSelectedProblemId(created.id);
    showToast('Problem reported and saved to database.');
    setRefreshTick((tick) => tick + 1);
  }

  function handleProblemUpdated(_updated: ProblemDetail, message: string) {
    showToast(message);
    setRefreshTick((tick) => tick + 1);
  }

  const hasFilters =
    Boolean(search.trim()) || category !== 'All' || status !== 'All' || sort !== 'newest';

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <Header
        activeView={activeView}
        scope={scope}
        onChangeView={setActiveView}
        onOpenReport={() => setReportOpen(true)}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <SampleBanner
          scope={scope}
          sampleStatus={sampleStatus}
          busy={sampleBusy}
          onSwitchScope={handleSwitchScope}
          onLoadSample={handleLoadSample}
          onClearSample={handleClearSample}
        />

        {loadError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={refreshData}
              className="shrink-0 rounded-md border border-danger-border bg-white px-2.5 py-1 text-xs font-medium text-danger hover:bg-danger-bg"
            >
              Retry
            </button>
          </div>
        )}

        {activeView === 'impact' ? (
          <ImpactView
            stats={stats}
            scope={scope}
            loading={loading}
            onOpenReport={() => setReportOpen(true)}
            onSwitchToExplore={() => setActiveView('explore')}
          />
        ) : (
          <>
            {/* Calm editorial intro + real live counters */}
            <section className="flex flex-col gap-5 border-b border-stone-line pb-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="mb-1 text-xs font-semibold tracking-wider text-forest uppercase">
                  Student &amp; Community Action Board
                </p>
                <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                  Spot everyday issues. Share practical fixes. Track real progress.
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
                  Small Ideas, Meaningful Impact — a shared space to report problems across campus
                  or your neighborhood, propose solutions, and follow work from New to Resolved.
                </p>
              </div>

              <dl className="grid shrink-0 grid-cols-3 gap-3 rounded-xl border border-stone-line bg-surface px-4 py-3 text-center sm:gap-5 sm:px-5">
                <div>
                  <dt className="text-[11px] font-medium text-ink-subtle">Reported</dt>
                  <dd className="font-serif text-2xl font-semibold text-ink">
                    {stats?.totalProblems ?? 0}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-ink-subtle">Resolved</dt>
                  <dd className="font-serif text-2xl font-semibold text-forest">
                    {stats?.resolvedCount ?? 0}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-ink-subtle">Solutions</dt>
                  <dd className="font-serif text-2xl font-semibold text-ink">
                    {stats?.totalSolutions ?? 0}
                  </dd>
                </div>
              </dl>
            </section>

            <FilterBar
              search={search}
              category={category}
              status={status}
              sort={sort}
              countsByStatus={stats?.byStatus ?? EMPTY_COUNTS}
              totalCount={stats?.totalProblems ?? 0}
              onSearchChange={setSearch}
              onCategoryChange={setCategory}
              onStatusChange={setStatus}
              onSortChange={setSort}
              onReset={resetFilters}
            />

            {/* Results area */}
            <section aria-label="Reported problems list">
              {loading && problems.length === 0 ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {[0, 1, 2].map((index) => (
                    <div
                      key={index}
                      className="h-44 animate-pulse rounded-xl border border-stone-line bg-surface"
                    />
                  ))}
                </div>
              ) : problems.length === 0 ? (
                hasFilters && (stats?.totalProblems ?? 0) > 0 ? (
                  <div className="rounded-2xl border border-dashed border-stone-line bg-surface px-6 py-12 text-center">
                    <h2 className="font-serif text-xl font-semibold text-ink">
                      No matching problems found
                    </h2>
                    <p className="mt-1.5 text-sm text-ink-muted">
                      Try adjusting your search keywords, category, or status filter.
                    </p>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-4 rounded-lg border border-stone-line bg-paper px-4 py-2 text-sm font-medium text-ink hover:bg-stone-soft"
                    >
                      Clear all filters
                    </button>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-stone-line bg-surface px-6 py-14 text-center">
                    <h2 className="font-serif text-2xl font-semibold text-ink">
                      No problems reported yet
                    </h2>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                      This database starts completely empty. Report the first everyday issue in your
                      school or community, or load clearly labeled sample entries to explore the
                      workflow without affecting real data.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setReportOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-forest px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-forest-hover"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Report First Problem</span>
                      </button>
                      {!sampleStatus.loaded && (
                        <button
                          type="button"
                          disabled={sampleBusy}
                          onClick={handleLoadSample}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-line bg-paper px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-stone-soft disabled:opacity-60"
                        >
                          <FlaskConical className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
                          <span>Load Sample Data (Demo)</span>
                        </button>
                      )}
                    </div>
                  </div>
                )
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {problems.map((problem) => (
                    <ProblemCard
                      key={problem.id}
                      problem={problem}
                      onSelect={setSelectedProblemId}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="mt-10 border-t border-stone-line bg-surface/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>
            <strong className="font-medium text-ink">CommonGround</strong> — Small Ideas, Meaningful
            Impact.
          </span>
          <span>Built for Cosmo Hacks 2026 · All statistics reflect real stored records.</span>
        </div>
      </footer>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        onCreated={handleProblemCreated}
      />

      <ProblemDetailModal
        problemId={selectedProblemId}
        onClose={() => setSelectedProblemId(null)}
        onUpdated={handleProblemUpdated}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-forest-border bg-surface px-4 py-2.5 text-sm font-medium text-ink shadow-md"
        >
          <CheckCircle2 className="h-4 w-4 text-forest" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
