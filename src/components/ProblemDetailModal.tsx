import { AlertCircle, ArrowRight, History, Lightbulb, MapPin, User, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ApiError, getProblem, submitSolution, updateStatus } from '../lib/api';
import { formatDateTime, formatRelativeTime } from '../lib/format';
import {
  LIMITS,
  STATUSES,
  type FieldErrors,
  type ProblemDetail,
  type ProblemStatus,
} from '../lib/types';
import { validateSolutionForm, validateStatusForm } from '../lib/validation';
import { StatusBadge } from './StatusBadge';

interface ProblemDetailModalProps {
  problemId: string | null;
  onClose: () => void;
  onUpdated: (problem: ProblemDetail, message: string) => void;
}

export function ProblemDetailModal({ problemId, onClose, onUpdated }: ProblemDetailModalProps) {
  const [problem, setProblem] = useState<ProblemDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  // Status update form state
  const [nextStatus, setNextStatus] = useState<ProblemStatus>('New');
  const [statusNote, setStatusNote] = useState('');
  const [statusAuthor, setStatusAuthor] = useState('');
  const [statusErrors, setStatusErrors] = useState<FieldErrors>({});
  const [statusFormError, setStatusFormError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Solution form state
  const [solTitle, setSolTitle] = useState('');
  const [solDetails, setSolDetails] = useState('');
  const [solAuthor, setSolAuthor] = useState('');
  const [solErrors, setSolErrors] = useState<FieldErrors>({});
  const [solFormError, setSolFormError] = useState('');
  const [submittingSol, setSubmittingSol] = useState(false);

  useEffect(() => {
    if (!problemId) {
      setProblem(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError('');
    setStatusErrors({});
    setStatusFormError('');
    setSolErrors({});
    setSolFormError('');
    setStatusNote('');
    setSolTitle('');
    setSolDetails('');

    getProblem(problemId)
      .then((data) => {
        if (cancelled) return;
        setProblem(data);
        setNextStatus(data.status);
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error.message : 'Unable to load problem details.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [problemId]);

  useEffect(() => {
    if (!problemId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !updatingStatus && !submittingSol) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [problemId, onClose, updatingStatus, submittingSol]);

  if (!problemId) return null;

  async function handleStatusSubmit(event: FormEvent) {
    event.preventDefault();
    if (!problem) return;

    setStatusFormError('');
    const payload = { status: nextStatus, note: statusNote, changedBy: statusAuthor };
    const errors = validateStatusForm(payload, problem.status);
    if (Object.keys(errors).length > 0) {
      setStatusErrors(errors);
      return;
    }

    setStatusErrors({});
    setUpdatingStatus(true);
    try {
      const updated = await updateStatus(problem.id, payload);
      setProblem(updated);
      setNextStatus(updated.status);
      setStatusNote('');
      onUpdated(updated, `Status updated to "${updated.status}".`);
    } catch (error) {
      if (error instanceof ApiError) {
        setStatusErrors(error.fieldErrors);
        setStatusFormError(error.message);
      } else {
        setStatusFormError('Unable to update status right now.');
      }
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleSolutionSubmit(event: FormEvent) {
    event.preventDefault();
    if (!problem) return;

    setSolFormError('');
    const payload = { title: solTitle, details: solDetails, authorName: solAuthor };
    const errors = validateSolutionForm(payload);
    if (Object.keys(errors).length > 0) {
      setSolErrors(errors);
      return;
    }

    setSolErrors({});
    setSubmittingSol(true);
    try {
      const updated = await submitSolution(problem.id, payload);
      setProblem(updated);
      setSolTitle('');
      setSolDetails('');
      setSolAuthor('');
      onUpdated(updated, 'Solution added.');
    } catch (error) {
      if (error instanceof ApiError) {
        setSolErrors(error.fieldErrors);
        setSolFormError(error.message);
      } else {
        setSolFormError('Unable to submit solution right now.');
      }
    } finally {
      setSubmittingSol(false);
    }
  }

  const currentStageIndex = problem ? STATUSES.indexOf(problem.status) : 0;

  return (
    <div
      className="dialog-backdrop fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !updatingStatus && !submittingSol) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-2xl flex-col bg-paper shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-stone-line bg-surface px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              {problem && (
                <>
                  <span className="rounded-md bg-stone-soft px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                    {problem.category}
                  </span>
                  <StatusBadge status={problem.status} compact />
                  {problem.isSample && (
                    <span className="rounded-md border border-demo-border bg-demo-bg px-2 py-0.5 text-[10px] font-semibold tracking-wide text-demo uppercase">
                      Sample Demo Entry
                    </span>
                  )}
                </>
              )}
            </div>
            <h2 id="detail-modal-title" className="font-serif text-xl font-semibold leading-snug text-ink">
              {problem ? problem.title : loading ? 'Loading problem...' : 'Problem details'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close problem details"
            className="shrink-0 rounded-lg p-1.5 text-ink-subtle transition-colors hover:bg-stone-soft hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {loading && (
            <div className="space-y-3 py-8 text-center text-sm text-ink-muted">
              Loading report details...
            </div>
          )}

          {loadError && !loading && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{loadError}</span>
            </div>
          )}

          {problem && !loading && (
            <div className="space-y-6">
              {/* Overview */}
              <section className="rounded-xl border border-stone-line bg-surface p-5">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
                  {problem.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-stone-line/80 pt-3 text-xs text-ink-subtle">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="font-medium text-ink-muted">{problem.location}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reported by {problem.reporterName}</span>
                  </span>
                  <span title={problem.createdAt}>
                    Posted {formatRelativeTime(problem.createdAt)}
                  </span>
                </div>
              </section>

              {/* Status tracker */}
              <section className="rounded-xl border border-stone-line bg-surface p-5">
                <h3 className="mb-3 text-sm font-semibold text-ink">Progress tracking</h3>

                <ol className="mb-5 grid grid-cols-3 gap-2" aria-label="Status steps">
                  {STATUSES.map((stage, index) => {
                    const reached = index <= currentStageIndex;
                    const active = stage === problem.status;
                    return (
                      <li
                        key={stage}
                        className={`rounded-lg border px-2.5 py-2 text-center text-xs font-medium ${
                          active
                            ? 'border-forest bg-forest-soft text-forest'
                            : reached
                              ? 'border-stone-line bg-stone-soft text-ink'
                              : 'border-stone-line/70 bg-paper text-ink-subtle'
                        }`}
                      >
                        <span className="block text-[10px] opacity-70">Step {index + 1}</span>
                        <span>{stage}</span>
                      </li>
                    );
                  })}
                </ol>

                <form onSubmit={handleStatusSubmit} noValidate className="space-y-3 border-t border-stone-line/80 pt-4">
                  <p className="text-xs font-medium text-ink-muted">Update status or log a progress note</p>

                  {statusFormError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3 py-2 text-xs text-danger"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{statusFormError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="detail-status" className="mb-1 block text-xs font-medium text-ink">
                        Status
                      </label>
                      <select
                        id="detail-status"
                        value={nextStatus}
                        onChange={(e) => {
                          setNextStatus(e.target.value as ProblemStatus);
                          if (statusErrors.note) setStatusErrors((prev) => ({ ...prev, note: '' }));
                        }}
                        className="w-full rounded-lg border border-stone-line bg-paper px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
                      >
                        {STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="detail-status-author" className="mb-1 block text-xs font-medium text-ink">
                        Updated by <span className="font-normal text-ink-subtle">(optional)</span>
                      </label>
                      <input
                        id="detail-status-author"
                        type="text"
                        maxLength={LIMITS.nameMax}
                        value={statusAuthor}
                        onChange={(e) => setStatusAuthor(e.target.value)}
                        placeholder="Community member"
                        className="w-full rounded-lg border border-stone-line bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label htmlFor="detail-status-note" className="text-xs font-medium text-ink">
                        Progress note
                      </label>
                      <span className="text-[11px] text-ink-subtle">
                        {statusNote.trim().length}/{LIMITS.noteMax}
                      </span>
                    </div>
                    <input
                      id="detail-status-note"
                      type="text"
                      maxLength={LIMITS.noteMax}
                      value={statusNote}
                      onChange={(e) => {
                        setStatusNote(e.target.value);
                        if (statusErrors.note) setStatusErrors((prev) => ({ ...prev, note: '' }));
                      }}
                      placeholder="What changed? e.g., Reported to facilities, part ordered..."
                      aria-invalid={Boolean(statusErrors.note)}
                      className={`w-full rounded-lg border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:outline-none ${
                        statusErrors.note
                          ? 'border-danger focus:border-danger'
                          : 'border-stone-line focus:border-forest'
                      }`}
                    />
                    {statusErrors.note && (
                      <p className="mt-1 text-xs text-danger">{statusErrors.note}</p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={updatingStatus}
                      className="rounded-lg border border-forest bg-forest-soft px-3.5 py-1.5 text-xs font-semibold text-forest transition-colors hover:bg-forest hover:text-white disabled:opacity-60"
                    >
                      {updatingStatus ? 'Saving...' : 'Save Status Update'}
                    </button>
                  </div>
                </form>

                {/* Status history */}
                <div className="mt-5 border-t border-stone-line/80 pt-4">
                  <h4 className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                    <History className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Activity history ({problem.statusHistory.length})</span>
                  </h4>
                  <ol className="space-y-2.5">
                    {problem.statusHistory.map((entry) => (
                      <li key={entry.id} className="rounded-lg bg-paper px-3 py-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                            {entry.fromStatus ? (
                              <>
                                <span className="text-ink-muted">{entry.fromStatus}</span>
                                <ArrowRight className="h-3 w-3 text-ink-subtle" aria-hidden="true" />
                                <span>{entry.toStatus}</span>
                              </>
                            ) : (
                              <span>Created as {entry.toStatus}</span>
                            )}
                          </span>
                          <span className="text-[11px] text-ink-subtle">
                            {entry.changedBy} · {formatDateTime(entry.createdAt)}
                          </span>
                        </div>
                        {entry.note && <p className="mt-1 text-ink-muted">{entry.note}</p>}
                      </li>
                    ))}
                  </ol>
                </div>
              </section>

              {/* Solutions section */}
              <section className="rounded-xl border border-stone-line bg-surface p-5">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <Lightbulb className="h-4 w-4 text-forest" aria-hidden="true" />
                    <span>
                      Suggested solutions ({problem.solutions.length})
                    </span>
                  </h3>
                </div>

                {problem.solutions.length === 0 ? (
                  <p className="mb-5 rounded-lg border border-dashed border-stone-line bg-paper px-4 py-4 text-center text-xs text-ink-muted">
                    No solutions suggested yet. Share a practical idea below to help move this forward.
                  </p>
                ) : (
                  <ul className="mb-5 space-y-3">
                    {problem.solutions.map((solution) => (
                      <li key={solution.id} className="rounded-lg border border-stone-line bg-paper p-3.5">
                        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="text-sm font-semibold text-ink">{solution.title}</h4>
                          <span className="text-[11px] text-ink-subtle">
                            {formatRelativeTime(solution.createdAt)}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">
                          {solution.details}
                        </p>
                        <p className="mt-2 text-[11px] text-ink-subtle">Suggested by {solution.authorName}</p>
                      </li>
                    ))}
                  </ul>
                )}

                <form
                  onSubmit={handleSolutionSubmit}
                  noValidate
                  className="space-y-3 border-t border-stone-line/80 pt-4"
                >
                  <p className="text-xs font-semibold text-ink">Suggest a solution</p>

                  {solFormError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3 py-2 text-xs text-danger"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{solFormError}</span>
                    </div>
                  )}

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label htmlFor="solution-title" className="text-xs font-medium text-ink">
                        Short summary <span className="text-danger">*</span>
                      </label>
                      <span className="text-[11px] text-ink-subtle">
                        {solTitle.trim().length}/{LIMITS.solutionTitleMax}
                      </span>
                    </div>
                    <input
                      id="solution-title"
                      type="text"
                      required
                      maxLength={LIMITS.solutionTitleMax}
                      value={solTitle}
                      onChange={(e) => {
                        setSolTitle(e.target.value);
                        if (solErrors.title) setSolErrors((prev) => ({ ...prev, title: '' }));
                      }}
                      placeholder="e.g., Add motion-sensor LED strip above the rack"
                      aria-invalid={Boolean(solErrors.title)}
                      className={`w-full rounded-lg border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:outline-none ${
                        solErrors.title
                          ? 'border-danger focus:border-danger'
                          : 'border-stone-line focus:border-forest'
                      }`}
                    />
                    {solErrors.title && (
                      <p className="mt-1 text-xs text-danger">{solErrors.title}</p>
                    )}
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label htmlFor="solution-details" className="text-xs font-medium text-ink">
                        How it helps <span className="text-danger">*</span>
                      </label>
                      <span className="text-[11px] text-ink-subtle">
                        {solDetails.trim().length}/{LIMITS.solutionDetailsMax}
                      </span>
                    </div>
                    <textarea
                      id="solution-details"
                      required
                      rows={3}
                      maxLength={LIMITS.solutionDetailsMax}
                      value={solDetails}
                      onChange={(e) => {
                        setSolDetails(e.target.value);
                        if (solErrors.details) setSolErrors((prev) => ({ ...prev, details: '' }));
                      }}
                      placeholder="Describe the steps, cost estimate if known, or who could help."
                      aria-invalid={Boolean(solErrors.details)}
                      className={`w-full rounded-lg border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:outline-none ${
                        solErrors.details
                          ? 'border-danger focus:border-danger'
                          : 'border-stone-line focus:border-forest'
                      }`}
                    />
                    {solErrors.details && (
                      <p className="mt-1 text-xs text-danger">{solErrors.details}</p>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div className="flex-1">
                      <label htmlFor="solution-author" className="mb-1 block text-xs font-medium text-ink">
                        Your name <span className="font-normal text-ink-subtle">(optional)</span>
                      </label>
                      <input
                        id="solution-author"
                        type="text"
                        maxLength={LIMITS.nameMax}
                        value={solAuthor}
                        onChange={(e) => setSolAuthor(e.target.value)}
                        placeholder="Anonymous student"
                        className="w-full rounded-lg border border-stone-line bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submittingSol}
                      className="shrink-0 rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-hover disabled:opacity-60"
                    >
                      {submittingSol ? 'Posting...' : 'Post Solution'}
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
