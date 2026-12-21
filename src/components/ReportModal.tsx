import { AlertCircle, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError, createProblem } from '../lib/api';
import { CATEGORIES, LIMITS, type Category, type FieldErrors, type ProblemDetail } from '../lib/types';
import { validateProblemForm } from '../lib/validation';

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (problem: ProblemDetail) => void;
}

export function ReportModal({ open, onClose, onCreated }: ReportModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('Facilities');
  const [location, setLocation] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    titleInputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, submitting]);

  if (!open) return null;

  function resetForm() {
    setTitle('');
    setDescription('');
    setCategory('Facilities');
    setLocation('');
    setReporterName('');
    setFieldErrors({});
    setFormError('');
  }

  function handleClose() {
    if (submitting) return;
    setFormError('');
    onClose();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');

    const payload = { title, description, category, location, reporterName };
    const clientErrors = validateProblemForm(payload);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const created = await createProblem(payload);
      resetForm();
      onCreated(created);
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors);
        setFormError(error.message);
      } else {
        setFormError('Unable to submit your report right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="dialog-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-stone-line bg-surface shadow-lg">
        <div className="flex items-start justify-between gap-4 border-b border-stone-line px-6 py-4">
          <div>
            <h2 id="report-modal-title" className="font-serif text-xl font-semibold text-ink">
              Report a problem
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Saved as a live submission starting with status <strong>New</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close report form"
            className="rounded-lg p-1.5 text-ink-subtle transition-colors hover:bg-stone-soft hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 px-6 py-5">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="report-title" className="text-sm font-medium text-ink">
                Problem title <span className="text-danger">*</span>
              </label>
              <span className="text-[11px] text-ink-subtle">
                {title.trim().length}/{LIMITS.titleMax}
              </span>
            </div>
            <input
              ref={titleInputRef}
              id="report-title"
              type="text"
              required
              maxLength={LIMITS.titleMax}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) setFieldErrors((prev) => ({ ...prev, title: '' }));
              }}
              placeholder="e.g., Flickering hallway light outside Room 204"
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? 'report-title-error' : undefined}
              className={`w-full rounded-lg border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:outline-none ${
                fieldErrors.title
                  ? 'border-danger focus:border-danger'
                  : 'border-stone-line focus:border-forest'
              }`}
            />
            {fieldErrors.title && (
              <p id="report-title-error" className="mt-1 text-xs text-danger">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="report-category" className="mb-1 block text-sm font-medium text-ink">
                Category <span className="text-danger">*</span>
              </label>
              <select
                id="report-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                aria-invalid={Boolean(fieldErrors.category)}
                className="w-full rounded-lg border border-stone-line bg-paper px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none"
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {fieldErrors.category && (
                <p className="mt-1 text-xs text-danger">{fieldErrors.category}</p>
              )}
            </div>

            <div>
              <label htmlFor="report-location" className="mb-1 block text-sm font-medium text-ink">
                Location <span className="text-danger">*</span>
              </label>
              <input
                id="report-location"
                type="text"
                required
                maxLength={LIMITS.locationMax}
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  if (fieldErrors.location) setFieldErrors((prev) => ({ ...prev, location: '' }));
                }}
                placeholder="e.g., Library 2nd Floor"
                aria-invalid={Boolean(fieldErrors.location)}
                aria-describedby={fieldErrors.location ? 'report-location-error' : undefined}
                className={`w-full rounded-lg border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:outline-none ${
                  fieldErrors.location
                    ? 'border-danger focus:border-danger'
                    : 'border-stone-line focus:border-forest'
                }`}
              />
              {fieldErrors.location && (
                <p id="report-location-error" className="mt-1 text-xs text-danger">
                  {fieldErrors.location}
                </p>
              )}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="report-description" className="text-sm font-medium text-ink">
                Description <span className="text-danger">*</span>
              </label>
              <span className="text-[11px] text-ink-subtle">
                {description.trim().length}/{LIMITS.descriptionMax}
              </span>
            </div>
            <textarea
              id="report-description"
              required
              rows={4}
              maxLength={LIMITS.descriptionMax}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (fieldErrors.description) setFieldErrors((prev) => ({ ...prev, description: '' }));
              }}
              placeholder="Explain what is happening, who it affects, and any helpful context."
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={fieldErrors.description ? 'report-description-error' : undefined}
              className={`w-full rounded-lg border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:outline-none ${
                fieldErrors.description
                  ? 'border-danger focus:border-danger'
                  : 'border-stone-line focus:border-forest'
              }`}
            />
            {fieldErrors.description && (
              <p id="report-description-error" className="mt-1 text-xs text-danger">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="report-name" className="mb-1 block text-sm font-medium text-ink">
              Your name <span className="text-xs font-normal text-ink-subtle">(optional)</span>
            </label>
            <input
              id="report-name"
              type="text"
              maxLength={LIMITS.nameMax}
              value={reporterName}
              onChange={(e) => {
                setReporterName(e.target.value);
                if (fieldErrors.reporterName) setFieldErrors((prev) => ({ ...prev, reporterName: '' }));
              }}
              placeholder="Leave blank to post as Anonymous student"
              aria-invalid={Boolean(fieldErrors.reporterName)}
              className={`w-full rounded-lg border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:outline-none ${
                fieldErrors.reporterName
                  ? 'border-danger focus:border-danger'
                  : 'border-stone-line focus:border-forest'
              }`}
            />
            {fieldErrors.reporterName && (
              <p className="mt-1 text-xs text-danger">{fieldErrors.reporterName}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-stone-line pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-lg border border-stone-line bg-surface px-4 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-stone-soft hover:text-ink disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-forest px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-hover disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
